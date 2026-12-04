
# Buzz Bitez — Notification Research (Updated for Current Code)

## What I looked into

I researched how Buzz Bitez could notify students when new free food is posted, without requiring them to keep checking the website. The two proposed channels are **email notifications** and **iPhone Web Push notifications**. This document describes the current code and outlines features we have **not yet implemented**.

## What is working or partly connected right now

| Area | Current project status |
| --- | --- |
| User signup and login | `JavaScript/signup.js` creates accounts through `POST /users`, then logs in through `POST /login` with `credentials: "include"`. FastAPI uses signed, HTTP-only session cookies. |
| Current user and logout | FastAPI provides `GET /me` and `POST /logout`. `JavaScript/settings.js` uses these endpoints to display the authenticated profile and log out. `signup.js` also calls `/logout`. |
| Other frontend account state | `JavaScript/navigation.js`, `broadcast.js`, and parts of `signup.js` still read or save `bb-user` in `localStorage`/`sessionStorage`. Those are not authoritative proof of login. |
| Email addresses | `RESTEndpoint/models.py` stores a unique email for each `User`; a separate email-address table is not needed for basic alerts. |
| Food event API | `POST /events`, `GET /events`, and other event routes are available, backed by PostgreSQL. |
| Broadcasting food | `JavaScript/broadcast.js` posts events to `/events` using `food_type`, `enable_message_board`, and `allow_direct_messages`, and checks `response.ok`. It no longer creates a separate local event copy. However, it still takes the reporter from locally stored user data. |
| Displaying food events | `JavaScript/alerts.js` calls `GET /events` and renders the returned backend events on Alerts and Discover. |
| Notification settings | `JavaScript/settings.js` still stores email and **Text** toggle values in `localStorage`. There are no database-backed opt-in preferences or authenticated preference endpoints. |
| Email and push delivery | Neither automatic email nor Web Push delivery is implemented yet. |

## Issues to address before sending notifications

1. **Secure event creation.** The current `POST /events` accepts a `reporter` username in the request body. The server should require a valid session and set the reporter from that session rather than trusting a client-supplied username. `broadcast.js` should send `credentials: "include"` and use the same `localhost` hostname as the other authenticated frontend calls during development.
2. **Finish moving frontend identity to `/me`.** Settings already reads the authenticated user from `/me`, but navigation, broadcasting, and some signup/welcome logic still use the local `bb-user` cache. Frontend presentation should use `/me`, and server-side authorization must always use the validated session.
3. **Persist notification consent.** The current settings toggles are local browser preferences, not account-level consent. Add PostgreSQL-backed settings that default to **off** and can only be read or changed by the logged-in user.
4. **Protect authenticated state changes.** The app has signed sessions and development CORS configuration, but cookie authentication also needs CSRF protection or an equivalent request-origin defense for routes that change data. Review event edits/deletes and other sensitive routes as part of this work; the current event deletion route also includes a password in its URL.
5. **Verify delivery and deployment assumptions.** Notifications must be triggered only after event creation is committed successfully, and delivery errors must not falsely report that an event failed to save. Configure HTTPS and secure cookies before production use.

The earlier issues with incorrect broadcast field names, unchecked event POST responses, local-only event rendering, and missing CORS configuration have already been addressed in the reviewed code. They should not be presented as outstanding tasks.

## Option 1 — Email notifications

Email is the simpler first channel because Buzz Bitez already stores registered users' email addresses and we can test the flow without a phone.

**Proposed flow:** A logged-in student enables email alerts in Settings. The preference is saved in PostgreSQL. After a new event is successfully created, FastAPI schedules delivery to users who explicitly opted in. An email provider such as [Resend](https://resend.com/fastapi) could handle delivery; SendGrid and Amazon SES are alternatives. Provider limits, sender verification, and any applicable consent/unsubscribe requirements need to be checked before launch.

Example notification:

> **Subject:** Buzz Bitez — Free pizza at the Union
>
> New food was posted at the Union. Open Buzz Bitez for the time and details. You can turn off these alerts in Settings.

### What we still need to add

- A `notification_preferences` table tied to `users.username` containing `email_enabled` and `push_enabled` flags (both default **false**) and an update timestamp.
- An Alembic migration and server-side queries to create or load a user's default preferences.
- Authenticated `GET` and `PATCH` routes to read/update **only the logged-in user's** preferences.
- Settings UI requests using `credentials: "include"`, replacing `localStorage` as the source of truth for these flags.
- A backend helper such as `RESTEndpoint/notifications.py` to format and send emails using a provider API key stored in backend environment configuration, never in browser code.
- Unsubscribe controls, error logs, and duplicate prevention. FastAPI background tasks are a reasonable prototype, but a durable queue/outbox with retries is better for reliable delivery.

Users must explicitly opt in; no registered user should receive alert emails by default.

## Option 2 — iPhone Web Push notifications

A native iOS app is not required. On supported iPhones (iOS 16.4+), an installed **Home Screen web app** can request permission for Web Push after a user gesture. For real-device testing, Buzz Bitez must be deployed over HTTPS. Localhost is for local development only.

The current `manifest.json` has `display: "standalone"`, but its icon points to `Assets/` while the reviewed project directory is `assets/`. Its `/Buzz-Bitez` `start_url` and `scope` must also be checked against the actual deployment path.

### Proposed flow

1. A signed-in user taps **Enable push notifications** in Settings.
2. Frontend JavaScript registers a service worker and requests notification permission from that user interaction.
3. The app creates a Web Push subscription and saves its endpoint and keys in PostgreSQL, associated with the authenticated user and device.
4. After a new event is successfully saved, the backend delivers Web Push messages to opted-in, active subscriptions (for example, using Python `pywebpush`).
5. The service worker displays the alert; tapping it opens the relevant Buzz Bitez event.

### What we still need to add

- A service worker (for example, `service-worker.js`) with `push` and `notificationclick` handlers.
- A real **Push notifications** control in `settings.html` and `settings.js` for permission/subscription management.
- VAPID public/private keys, with only the public key exposed to the browser.
- A `push_subscriptions` table supporting multiple devices per user.
- Authenticated subscription creation/deletion routes and a public VAPID key route.
- Handling for denied permissions, expired endpoints, unsubscribes, repeated events, and delivery failures.

The current **Text notifications** switch is not SMS or Web Push. If SMS is not in scope, rename or replace it with a **Push notifications** setting when the push feature is implemented.

## Where the notification trigger should go

The trigger belongs on the backend **after** a successful new-event database commit, not in the user's browser:

```text
Student submits a new food event
                |
                v
Frontend POST /events (authenticated)
                |
                v
FastAPI validates session and event data
                |
                v
PostgreSQL successfully commits the event
                |
                v
Notification delivery task / queue
       |                       |
       v                       v
email_enabled?            push_enabled?
       |                       |
       v                       v
Email provider            Stored subscriptions
                               |
                               v
                             Web Push
```

Only initial event creation should trigger the first alert; edits should not notify everyone again unless we design an update-alert feature. Failed database writes must not trigger notifications. Posting an event should not be mistaken for successful notification delivery.

## Files we'll likely touch

| File / area | Planned work |
| --- | --- |
| `JavaScript/broadcast.js` | Read account state from `/me` if needed for display, include session credentials, and stop treating a client-supplied reporter as authoritative. Existing payload mapping and basic response check are already present. |
| `JavaScript/alerts.js` | Backend event loading already exists. Later, add event deep links if alerts need to open a specific event. |
| `JavaScript/navigation.js` and `JavaScript/signup.js` | Replace remaining local-storage-based identity with authenticated `/me` information; preserve working login/logout flows. |
| `JavaScript/settings.js` and `settings.html` | Load/save database-backed preferences and add Web Push permission/subscription UI. |
| `RESTEndpoint/RESTEndpoint.py` | Secure event creation, add authenticated preference/subscription endpoints, and schedule notifications only after successful event creation. |
| `RESTEndpoint/models.py` | Add preference and push subscription models. |
| `RESTEndpoint/crud.py` | Add preference and subscription queries and recipient filtering. |
| `RESTEndpoint/migrations/` | Add Alembic migrations for new tables. |
| `RESTEndpoint/notifications.py` *(new)* | Email and push delivery helpers. |
| `service-worker.js` *(new)* | Handle incoming push events and notification clicks. |
| `manifest.json` | Correct icon path and verify deployment URLs/scope. |

### Proposed new endpoints (not implemented)

```text
GET    /me/notification-preferences
PATCH  /me/notification-preferences
GET    /push/vapid-public-key
POST   /me/push-subscriptions
DELETE /me/push-subscriptions/{subscription_id}
```

Each `/me` route must derive identity from the authenticated session, not from a username supplied by the caller. Sensitive updates must be protected against CSRF and unauthorized access.

## Suggested implementation order

1. Secure `POST /events` and finish switching frontend identity uses from local storage to `GET /me`; retain the already-working event payload and backend event loading.
2. Add the `notification_preferences` model, Alembic migration, authenticated read/update endpoints, and Settings integration. Test that preferences survive refreshes and logins on different devices.
3. Prototype an email send to a consenting test user; then trigger opted-in email delivery after successful new-event creation.
4. Fix manifest deployment paths, add a service worker, VAPID keys, subscription persistence/endpoints, and Web Push delivery.
5. Deploy over HTTPS and test install, permission prompts, notification display, clicks, and unsubscribes on a real iPhone.
6. Add robust logging, retries, stale-subscription cleanup, rate limits, and duplicate prevention before broader rollout.

## References

- [Apple Developer — Sending Web Push Notifications](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)
- [WebKit — Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [Resend — Send emails with FastAPI](https://resend.com/fastapi)
- [Resend — Python SDK async support](https://resend.com/changelog/python-sdk-async-support)
- [MDN — Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [pywebpush](https://github.com/web-push-libs/pywebpush)
