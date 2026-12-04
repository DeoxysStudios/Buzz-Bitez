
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

