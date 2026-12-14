# PulsePoll — Real-Time Polling Application

PulsePoll is a full-stack real-time polling platform that enables users to create interactive polls, share unique poll links, cast votes, and view live results without refreshing the page.

Developed as part of the HCL GUVI Developer Internship Assignment.

## Live Demo

- Live Application: https://live-polling-app-1-gqo9.onrender.com
- Backend API: https://live-polling-app-ee06.onrender.com
- GitHub Repository: https://github.com/NANDHANACHANDRAMOHAN/live-polling-app

## Key Features

- Modern and responsive polling dashboard
- User registration and login
- JWT-based authentication
- Secure password hashing using bcrypt
- Interactive poll creation
- Unique and shareable poll URLs
- Real-time voting and result visualization
- Automatic vote count and percentage updates
- Duplicate vote prevention
- Persistent data storage using MongoDB
- Redis Pub/Sub for real-time event distribution
- Server-Sent Events (SSE) for live browser updates
- Cloud deployment using Render

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, JavaScript, HTML, CSS |
| Backend | Go, Gin Framework |
| Database | MongoDB Atlas |
| Real-Time Messaging | Redis Cloud, Pub/Sub |
| Live Communication | Server-Sent Events (SSE) |
| Authentication | JWT, bcrypt |
| API | REST API |
| Deployment | Render |
| Version Control | Git and GitHub |

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] -->|REST API Requests| B[Go Gin Backend]
    B -->|Store and Retrieve Data| C[MongoDB Atlas]
    B -->|Publish Poll Events| D[Redis Cloud]
    D -->|Pub/Sub Messages| E[SSE Handler]
    E -->|Live Updates| A
```

## Redis Real-Time Implementation

Redis is used as the real-time messaging layer of PulsePoll.

The application uses Redis Pub/Sub to distribute poll creation and voting events across connected clients.

### Real-Time Workflow

1. An authenticated user creates a poll or submits a vote.
2. The Go backend validates the request.
3. MongoDB stores the poll or updates the vote count.
4. The backend publishes the updated poll data to Redis.
5. Redis subscribers receive the published event.
6. The SSE handler streams the event to connected browsers.
7. React updates the vote counts, percentages, and result bars automatically.

MongoDB serves as the persistent source of truth, while Redis handles real-time event distribution.

### Redis Channels

- `polls` — Broadcasts newly created polls.
- `poll:<pollID>` — Broadcasts voting updates for a specific poll.

This channel-based architecture separates individual poll updates and enables real-time communication without continuous HTTP polling.

## Authentication and Security

- Passwords are hashed using bcrypt.
- JWT tokens are generated after successful login.
- Protected API endpoints require a valid authentication token.
- JWT signing secrets are managed through environment variables.
- Duplicate votes are prevented using authenticated user IDs and atomic MongoDB updates.
- Database credentials are stored outside the source code.
- Redis credentials are configured on the backend.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/signup | Register a user |
| POST | /api/login | Authenticate a user |
| GET | /api/polls | Retrieve the latest poll |
| GET | /api/polls/:id | Retrieve a specific poll |
| POST | /api/polls | Create a poll |
| POST | /api/polls/:id/vote | Submit a vote |
| GET | /api/polls/stream | Stream new poll events |
| GET | /api/polls/:id/stream | Stream live voting updates |

Poll creation and voting require JWT authentication.

## Project Structure

```text
live-polling-app/
├── backend/
│   ├── config/
│   │   ├── database.go
│   │   └── redis.go
│   ├── handlers/
│   │   ├── auth_handler.go
│   │   └── poll_handler.go
│   ├── middleware/
│   │   └── jwt_middleware.go
│   ├── models/
│   ├── main.go
│   ├── go.mod
│   └── go.sum
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Local Installation

### Prerequisites

- Go
- Node.js and npm
- MongoDB database
- Redis database
- Git

### Clone the Repository

```bash
git clone https://github.com/NANDHANACHANDRAMOHAN/live-polling-app.git
cd live-polling-app
```

### Backend Setup

Create a `.env` file inside the backend directory.

```env
MONGO_URI=your_mongodb_connection_string
REDIS_URL=your_redis_connection_url
JWT_SECRET=your_secure_random_secret
```

Use a securely generated JWT secret of at least 32 characters.

Start the backend:

```bash
cd backend
go mod download
go run main.go
```

Backend URL:

http://localhost:8080

### Frontend Setup

Open a separate terminal.

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

The frontend uses the `VITE_API_URL` environment variable to configure the backend API URL.

Never commit actual credentials or secret keys to GitHub.

## Deployment

The application is deployed using:

- Render Static Site for the React frontend
- Render Web Service for the Go backend
- MongoDB Atlas for persistent storage
- Redis Cloud for real-time messaging

Frontend rewrite rules support direct access to shared poll URLs.

## Testing and Validation

The following scenarios were tested during development and deployment:

| Test Scenario | Status |
|---|---|
| User registration | Passed |
| User login | Passed |
| Poll creation | Passed |
| Vote submission | Passed |
| Multiple user voting | Passed |
| Duplicate vote prevention (local) | Passed |
| Redis real-time event distribution | Passed |
| Live results without page refresh | Passed |
| Direct shared poll link access | Passed |
| Backend deployment | Passed |
| Frontend deployment | Passed |

## Challenges and Solutions

### Real-Time Synchronization

Implemented Redis Pub/Sub with Server-Sent Events to synchronize poll results across multiple browser sessions without manual refresh.

### Duplicate Voting

Implemented authenticated user tracking and atomic MongoDB updates to prevent repeated votes from the same user on a poll.

### Secure Authentication

Moved JWT signing secrets to environment variables and implemented password hashing and token validation.

### Deployment and Shared URLs

Configured cloud environment variables, frontend API connectivity, and rewrite rules to support direct poll links in production.

## Future Enhancements

- Poll history and analytics
- Poll expiration and scheduling
- Additional poll customization
- Improved connection recovery
- Automated integration testing
- Advanced administrative controls

## Developer

**Nandhana Chandramohan**

B.E. Computer Science and Engineering — 2026

GitHub: https://github.com/NANDHANACHANDRAMOHAN

---

**PulsePoll — Every voice. Every vote. In real time.**
