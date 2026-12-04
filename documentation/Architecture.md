
# Buzz Bitez — Architecture

This document explains how the current Buzz Bitez web application is organized, how data moves through it, and where new contributors should start. It reflects the code reviewed in December 2026. Planned features are labeled separately from implemented features.

## 1. Purpose and Technology

Buzz Bitez helps students discover and share campus events offering free food. Students can browse food alerts and see details such as location, time, description, food type, and estimated servings. Users can also create accounts and post food events.

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | HTML, CSS, JavaScript | Pages, forms, navigation, and displaying events |
| REST API | Python, FastAPI, Pydantic | Request validation, API endpoints, and authentication |
| Data Access | SQLAlchemy, `crud.py` | Database queries and operations |
| Database | PostgreSQL 17 | Stores users, events, schedules, tags, and likes |
| Migrations | Alembic | Manages database schema changes |
| Local Infrastructure | Docker Compose | Runs PostgreSQL locally |
| Authentication | Starlette SessionMiddleware, Argon2 | Session cookies and password verification |

The project currently consists of a web application. Mobile app functionality and automatic notifications are planned features.

## 2. System Overview

```text
Browser — Buzz Bitez Website (localhost:5500)
                |
                | HTML, CSS, JavaScript
                | HTTP requests and JSON
                v
FastAPI Backend (localhost:8000)
                |
                | RESTEndpoint.py — API routes
                | crud.py — Database operations
                | db.py — Database connection
                v
PostgreSQL Database (localhost:5432)
                |
                v
Persistent Docker Volume
```

The frontend communicates with FastAPI using HTTP requests. FastAPI processes requests, validates information, and interacts with PostgreSQL through SQLAlchemy.

The frontend never accesses the database directly.

## 3. Project Structure

```text
Buzz-Bitez/
├── home.html
├── signup.html
├── alerts.html
├── broadcast.html
├── settings.html
├── JavaScript/
│   ├── signup.js        # Signup, login, and logout
│   ├── navigation.js    # Navigation and profile initials
│   ├── alerts.js        # Displays food events
│   ├── broadcast.js     # Submits food events
│   ├── settings.js      # Profile and notification preferences
│   └── allergens.js     # Allergen preferences
├── css/
├── assets/
├── manifest.json
├── RESTEndpoint/
│   ├── RESTEndpoint.py   # FastAPI endpoints
│   ├── crud.py           # Database operations
│   ├── models.py         # Database models
│   ├── db.py             # Database connection
│   ├── migrations/       # Alembic migrations
│   ├── compose.yaml      # Docker configuration
│   ├── requirements.txt  # Python dependencies
│   ├── .env.example      # Environment variable template
│   ├── Testing/          # API testing resources
│   └── README.md         # Backend documentation
└── documentation/
    └── notificationResearch_Updated.md
```

## 4. Main Application Workflows

### Browsing Food Events

1. A student opens the Alerts page.
2. `JavaScript/alerts.js` sends a `GET /events` request.
3. FastAPI retrieves food events from PostgreSQL.
4. The backend returns event information in JSON format.
5. JavaScript displays the events on the website.

### Broadcasting Food Events

1. A user fills out the form in `broadcast.html`.
2. `JavaScript/broadcast.js` collects the event information.
3. The frontend sends a `POST /events` request.
4. FastAPI validates the data and saves the event to PostgreSQL.
5. The event becomes available to students browsing food alerts.

Events can include the name, location, availability times, description, food type, estimated servings, image, and other options.

**Current limitation:** The backend currently accepts the event reporter's username from the frontend. Future improvements should require authentication and determine the reporter from the verified user session.

### User Authentication

Buzz Bitez uses session-based authentication with FastAPI.

1. A user creates an account through `POST /users`.
2. The user logs in through `POST /login`.
3. FastAPI verifies the password using its stored Argon2 hash.
4. The backend creates a signed, HTTP-only session cookie.
5. The frontend uses `GET /me` to retrieve the authenticated user's information.
6. When the user logs out, `POST /logout` clears the session.

Authenticated requests include:

```javascript
credentials: "include"
```

This allows the browser to send the session cookie.

The Settings page already retrieves account information using `GET /me`. However, some other frontend files still use `localStorage` for account information and should eventually be updated.

## 5. Database Architecture

The PostgreSQL database stores the application's persistent data.

| Table | Purpose |
| --- | --- |
| `users` | Usernames, email addresses, full names, password hashes, and account information |
| `events` | Food event details and the user who reported the event |
| `event_times` | Event availability start and end times |
| `event_tags` | Event tags, including food allergens |
| `likes` | Records of users liking food events |

SQLAlchemy models are defined in `RESTEndpoint/models.py`.

Database operations are implemented in `RESTEndpoint/crud.py`.

Alembic migrations track changes to the database schema.

When adding or modifying database tables, developers should update the SQLAlchemy models and generate a migration rather than manually modifying the database.


## 6. API Endpoints

FastAPI provides REST endpoints that allow the frontend to communicate with the backend. These endpoints handle user accounts, authentication, food events, and interactions with events.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/users` | Create a new user account |
| POST | `/login` | Authenticate a user and create a session |
| GET | `/me` | Retrieve the currently authenticated user |
| POST | `/logout` | End the current session |
| GET | `/events` | Retrieve available food events |
| GET | `/events/{event_id}` | Retrieve details for a specific event |
| POST | `/events` | Create a new food event |
| PUT | `/events/{event_id}` | Update an existing event |

The frontend sends HTTP requests to these endpoints, and FastAPI processes the requests and returns the appropriate responses. Most API communication uses JSON.

For the complete list of endpoints, request and response formats, and error codes, see `RESTEndpoint/README.md`.
