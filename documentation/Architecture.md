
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
