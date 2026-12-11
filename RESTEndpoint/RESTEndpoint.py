import uuid
from enum import Enum
from typing import Annotated
import os

from starlette.middleware.sessions import SessionMiddleware
from fastapi import Depends, FastAPI, HTTPException, Query, Response, Request
from pwdlib import PasswordHash
from pydantic import AwareDatetime, BaseModel, EmailStr, Field, field_validator, model_validator
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware

import crud
import tags as known_tags
from db import get_db

app = FastAPI()

app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ["SESSION_SECRET_KEY"],
    session_cookie="buzzbitez_session",
    max_age=60 * 60 * 24 * 7,
    same_site="lax",
    https_only=False,  # Local development only
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)

password_hash = PasswordHash.recommended()

# Every endpoint that declares `db: DB` gets its own database session,
# which get_db closes when the request finishes (even if it errors).
DB = Annotated[Session, Depends(get_db)]


class ErrorOut(BaseModel):
    detail: str


# Extra status codes for the docs page. FastAPI only lists 200/201 and 422 on
# its own; these make the 404/409 cases visible to whoever reads /docs.
NOT_FOUND = {404: {"model": ErrorOut, "description": "Not found"}}
CONFLICT = {409: {"model": ErrorOut, "description": "Conflict"}}


# ---------- request and response models ----------
# Max lengths match the column sizes in models.py, so oversized input gets a
# 422 from validation instead of a database error.

class UserIn(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8)
    allergens: list[str] = []

    model_config = {"json_schema_extra": {"examples": [
                {"username": "test_user", "email": "test_user@rpi.edu", "full_name": "Test User", "password": "password123", "allergens": ["Eggs", "Soy"]}
    ]}}


class UserOut(BaseModel):
    # No password field: response_model=UserOut strips anything not listed here.
    username: str
    email: str
    full_name: str
    banned_until: str | None = None
    allergens: list[str]
    tags: list[str] = []  # Settings preferences, see /me/tags

class UserUpdate(BaseModel):
    email: EmailStr | None = None
    full_name: str | None = None
    allergens: list[str] | None = None

    model_config = {"json_schema_extra": {"examples": [
                {"email": "test_user@rpi.edu", "full_name": "Test User", "allergens": ["Eggs", "Soy"]}
    ]}}

class UserPublic(BaseModel):
    # What anyone can see about any user. Email and full name stay private.
    username: str

TimeWindow = tuple[AwareDatetime, AwareDatetime]  # [start, end], timezone required


# Optional photo as a base64 data URL.
IMAGE_PATTERN = r"^(data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)?$"


class EventUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    location: str = Field(min_length=1, max_length=200)
    times: list[TimeWindow] = Field(min_length=1, max_length=10)
    description: str | None = Field(default=None, max_length=2000)
    tags: list[str] = Field(default=[], max_length=20)
    image: str | None = Field(default=None, max_length=7_000_000, pattern=IMAGE_PATTERN)
    enable_message_board: bool = False
    allow_direct_messages: bool = False
    food_type: str | None = Field(default=None, max_length=50)
    servings: int = Field(default=0, ge=0, le=10000)

    model_config = {"json_schema_extra": {"examples": [{
        "name": "APO pizza night (moved)",
        "location": "DCC 308",
        "times": [["2026-10-10T12:00:00-04:00", "2026-10-10T14:00:00-04:00"]],
        "description": "Moved upstairs.",
        "tags": ["pizza"],
        "image": "",
        "enable_message_board": False,
        "allow_direct_messages": True,
        "food_type": "meal",
        "servings": 3
    }]}}

    @field_validator("times")
    @classmethod
    def end_after_start(cls, times: list[TimeWindow]) -> list[TimeWindow]:
        for start, end in times:
            if end <= start:
                raise ValueError("each time window must end after it starts")
        return times

    @field_validator("tags")
    @classmethod
    def tag_length(cls, tags: list[str]) -> list[str]:
        tags = known_tags.normalize_event_tags(tags)
        if any(not 1 <= len(t) <= 50 for t in tags):
            raise ValueError("tags must be 1-50 characters")
        return tags

    @field_validator("food_type")
    @classmethod
    def known_food_type(cls, food_type: str | None) -> str | None:
        return known_tags.normalize_food_type(food_type)

    @model_validator(mode="after")
    def food_type_not_in_tags(self):
        # The food type lives in food_type only. Older clients also put it in
        # tags (e.g. "HOT FOOD"), so move it over instead of storing it twice.
        rest = []
        for tag in self.tags:
            found = known_tags.food_type_id(tag)
            if found is None:
                rest.append(tag)
            elif self.food_type is None:
                self.food_type = found
        self.tags = rest
        return self


class EventIn(EventUpdate):
    # TODO: once login exists, take reporter from the logged-in user instead
    # of the request body, so nobody can post as someone else.
    reporter: str = Field(min_length=1, max_length=50)

    model_config = {"json_schema_extra": {"examples": [{
        "name": "APO pizza night",
        "reporter": "test_user",
        "location": "Student Union",
        "times": [["2026-10-10T12:00:00-04:00", "2026-10-10T14:00:00-04:00"]],
        "description": "Free pizza in the lobby.",
        "tags": ["pizza", "diet:vegetarian", "allergen:gluten"],
        "image": "",
        "enable_message_board": False,
        "allow_direct_messages": True,
        "food_type": "meal",
        "servings": 3
    }]}}


class EventOut(BaseModel):
    event_id: str
    name: str
    reporter: str
    location: str
    times: list[tuple[str, str]]
    description: str | None
    tags: list[str]
    likes: list[str]
    image: str | None
    enable_message_board: bool
    allow_direct_messages: bool
    food_type: str | None
    servings: int

    model_config = {"json_schema_extra": {"examples": [{
        "event_id": "0bdda61a-edd9-49de-a4a4-96aaa5b31f09",
        "name": "APO pizza night",
        "reporter": "test_user",
        "location": "Student Union",
        "times": [["2026-10-10T12:00:00-04:00", "2026-10-10T14:00:00-04:00"]],
        "description": "Free pizza in the lobby.",
        "tags": ["pizza", "diet:vegetarian", "allergen:gluten"],
        "likes": [],
        "image": "",
        "enable_message_board": False,
        "allow_direct_messages": True,
        "food_type": "meal",
        "servings": 3
    }]}}


class LikeIn(BaseModel):
    # TODO: same as reporter, should come from the logged-in user.
    username: str

    model_config = {"json_schema_extra": {"examples": [{"username": "test_user"}]}}


# ---------- users ----------

@app.get("/users", response_model=list[UserPublic])
def list_users(db: DB):
    return crud.list_users(db)


@app.get("/users/{username}", response_model=UserPublic, responses=NOT_FOUND)
def get_user(username: str, db: DB):
    user = crud.get_user(db, username)
    if user is None:
        raise HTTPException(404, f"No user with username {username} found.")
    return user


@app.post("/users", response_model=UserOut, status_code=201, responses=CONFLICT)
def create_user(user: UserIn, db: DB):
    try:
        return crud.create_user(db, user.username, user.email, user.full_name, password_hash.hash(user.password), user.allergens)
    except crud.UsernameTaken:
        raise HTTPException(409, f"Username {user.username} already exists.")
    except crud.EmailTaken:
        raise HTTPException(409, f"Email {user.email} is already registered.")

@app.put("/users/{username}", response_model=UserOut, responses=NOT_FOUND)
def update_event(username: str, user: UserUpdate, db: DB):
    updated = crud.update_user(db, username, user.model_dump(mode="json"))
    if updated is None:
        raise HTTPException(404, f"No user with username {username} found.")
    return updated

@app.delete("/users/{username}/{password}", status_code=204, responses=NOT_FOUND | CONFLICT)
def delete_user(username: str, password: str, db: DB):
    stored_hash = crud.get_password_hash(db, username)
    if not password_hash.verify(password, stored_hash):
        raise HTTPException(401, "Invalid password.")
    try:
        deleted = crud.delete_user(db, username)
    except crud.UserHasEvents:
        raise HTTPException(409, f"User {username} has reported events; delete those first.")
    if not deleted:
        raise HTTPException(404, f"No user with username {username} found.")
    return Response(status_code=204)


# ---------- events ----------

class EventSort(str, Enum):
    newest = "newest"      # posted most recently
    soon = "soon"          # happening now, then starting soonest
    popular = "popular"    # most likes
    servings = "servings"  # most food


@app.get("/events", response_model=list[EventOut])
def list_events(
    db: DB,
    sort: EventSort = EventSort.newest,
    food_type: Annotated[str | None, Query(description="meal, snacks, dessert, or drinks")] = None,
    tag: Annotated[list[str], Query(description="Only events with every one of these tags. Repeat for more.")] = [],
    exclude_tag: Annotated[list[str], Query(description="Hide events with any of these tags. Repeat for more.")] = [],
    q: Annotated[str | None, Query(max_length=200, description="Search name, location, description, and tags")] = None,
    include_past: Annotated[bool, Query(description="Also list events that have ended")] = False,
):
    try:
        food_type = known_tags.normalize_food_type(food_type)
        tag = [known_tags.normalize_tag(t) for t in tag if t.strip()]
        exclude_tag = [known_tags.normalize_tag(t) for t in exclude_tag if t.strip()]
    except ValueError as e:
        raise HTTPException(422, str(e))
    return crud.list_events(
        db,
        sort=sort.value,
        food_type=food_type,
        tags=tag,
        exclude_tags=exclude_tag,
        q=q,
        include_past=include_past,
    )


@app.get("/events/{event_id}", response_model=EventOut, responses=NOT_FOUND)
def get_event(event_id: uuid.UUID, db: DB):
    event = crud.get_event(db, event_id)
    if event is None:
        raise HTTPException(404, f"No event with event_id {event_id} found.")
    return event


@app.post("/events", response_model=EventOut, status_code=201)
def create_event(event: EventIn, db: DB):
    # mode="json" turns the datetimes back into ISO strings with their offsets,
    # which is the format crud expects.
    data = event.model_dump(mode="json")
    try:
        return crud.create_event(db, data, reporter=event.reporter)
    except crud.UserNotFound:
        raise HTTPException(422, f"Reporter {event.reporter} is not a registered user.")


@app.put("/events/{event_id}", response_model=EventOut, responses=NOT_FOUND)
def update_event(event_id: uuid.UUID, event: EventUpdate, db: DB):
    updated = crud.update_event(db, event_id, event.model_dump(mode="json"))
    if updated is None:
        raise HTTPException(404, f"No event with event_id {event_id} found.")
    return updated


@app.delete("/events/{event_id}/{password}", status_code=204, responses=NOT_FOUND)
def delete_event(event_id: uuid.UUID, password: str, db: DB):
    event = crud.get_event(db, event_id)
    if event is None:
        raise HTTPException(404, f"No event with event_id {event_id} found.")
    reporter = event["reporter"]
    stored_hash = crud.get_password_hash(db, reporter)
    if not password_hash.verify(password, stored_hash):
        raise HTTPException(401, "Invalid password.")
    if not crud.delete_event(db, event_id):
        raise HTTPException(404, f"No event with event_id {event_id} found.")
    return Response(status_code=204)


# ---------- likes ----------
# Liking is idempotent: liking twice or un-liking something you never liked
# is not an error, so a double-click never shows the user a failure.

@app.post("/events/{event_id}/likes", status_code=204, responses=NOT_FOUND)
def add_like(event_id: uuid.UUID, like: LikeIn, db: DB):
    try:
        crud.add_like(db, event_id, like.username)
    except crud.EventNotFound:
        raise HTTPException(404, f"No event with event_id {event_id} found.")
    except crud.UserNotFound:
        raise HTTPException(422, f"User {like.username} is not a registered user.")
    return Response(status_code=204)


@app.delete("/events/{event_id}/likes/{username}", status_code=204)
def remove_like(event_id: uuid.UUID, username: str, db: DB):
    crud.remove_like(db, event_id, username)
    return Response(status_code=204)


# ---------- tags ----------
# GET /tags lists the known tags. A logged-in user's Settings preferences
# (food types and dietary restrictions) are at /me/tags, so a user can
# only read and change their own.

class TagOption(BaseModel):
    tag: str     # what to store or filter on, e.g. "diet:vegan"
    id: str      # the bare id, e.g. "vegan" (also the events.food_type value for food types)
    label: str   # for display, e.g. "Vegan"


class TagVocabulary(BaseModel):
    food_types: list[TagOption]
    dietary: list[TagOption]
    allergens: list[TagOption]


class UserTagsIn(BaseModel):
    tags: list[str] = Field(default=[], max_length=20)

    model_config = {"json_schema_extra": {"examples": [{"tags": ["food:meal", "food:dessert", "diet:vegetarian"]}]}}

    @field_validator("tags")
    @classmethod
    def known_preferences(cls, tags: list[str]) -> list[str]:
        return list(dict.fromkeys(known_tags.normalize_preference_tag(t) for t in tags))


class UserTagsOut(BaseModel):
    username: str
    tags: list[str]


UNAUTHORIZED = {401: {"model": ErrorOut, "description": "Not logged in"}}


def session_username(request: Request) -> str:
    username = request.session.get("username")
    if not username:
        raise HTTPException(401, "Not logged in.")
    return username


@app.get("/tags", response_model=TagVocabulary)
def list_tags():
    return known_tags.vocabulary()


@app.get("/me/tags", response_model=UserTagsOut, responses=UNAUTHORIZED)
def get_my_tags(request: Request, db: DB):
    username = session_username(request)
    tags = crud.get_user_tags(db, username)
    if tags is None:
        request.session.clear()
        raise HTTPException(401, "Session expired or invalid.")
    return {"username": username, "tags": tags}


@app.put("/me/tags", response_model=UserTagsOut, responses=UNAUTHORIZED)
def set_my_tags(body: UserTagsIn, request: Request, db: DB):
    username = session_username(request)
    tags = crud.set_user_tags(db, username, body.tags)
    if tags is None:
        request.session.clear()
        raise HTTPException(401, "Session expired or invalid.")
    return {"username": username, "tags": tags}


# ---------- login / sessions ----------

class LoginIn(BaseModel):
    username: str
    password: str


@app.post("/login", response_model=UserOut)
def login(credentials: LoginIn, request: Request, db: DB):
    user = crud.get_user(db, credentials.username)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password."
        )

    stored_hash = crud.get_password_hash(
        db, credentials.username
    )

    if not password_hash.verify(
        credentials.password, stored_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password."
        )

    request.session.clear()
    request.session["username"] = credentials.username

    return user


@app.get("/me", response_model=UserOut)
def get_current_user(request: Request, db: DB):
    username = request.session.get("username")

    if not username:
        raise HTTPException(
            status_code=401,
            detail="Not logged in."
        )

    user = crud.get_user(db, username)

    if user is None:
        request.session.clear()
        raise HTTPException(
            status_code=401,
            detail="Session expired or invalid."
        )

    return user


@app.post("/logout", status_code=204)
def logout(request: Request):
    request.session.clear()
    return Response(status_code=204)