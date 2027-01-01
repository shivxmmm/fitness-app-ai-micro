# AI-Powered Fitness Tracking Application

A microservices application that logs your workouts and uses Google Gemini to suggest how to improve them.

![Java](https://img.shields.io/badge/Java-21-orange) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-microservices-6DB33F) ![React](https://img.shields.io/badge/React-19-61DAFB) ![RabbitMQ](https://img.shields.io/badge/RabbitMQ-messaging-FF6600)

**Contents:** [Features](#features) · [Architecture](#architecture) · [Tech Stack](#tech-stack) · [Getting Started](#getting-started) · [API](#api-endpoints) · [Troubleshooting](#troubleshooting)

## Features

- Sign up and log in through Keycloak (OAuth 2.0 with PKCE)
- Log workouts with type, duration and calories burned
- Asynchronous AI analysis of each workout through RabbitMQ
- Outbox-based publish retries and a dead-letter queue for failed messages
- Improvements, next-workout suggestions and safety guidance
- Service discovery, centralized configuration and a single API gateway
- Per-user access checks, input validation and rate limiting at the gateway

## Architecture

```mermaid
flowchart LR
    UI[React App] --> KC[Keycloak]
    UI --> GW[API Gateway]
    GW --> US[User Service]
    GW --> AS[Activity Service]
    GW --> AI[AI Service]
    US --> PG[(PostgreSQL)]
    AS --> M1[(MongoDB)]
    AS --> MQ[RabbitMQ]
    MQ --> AI
    AI --> M2[(MongoDB)]
    AI --> G[Gemini API]
```

The backend services register with Eureka and load their settings from the Config Server.

### How a workout is processed

1. The gateway verifies your token and forwards the request with your user ID.
2. The Activity Service saves the workout and publishes an event to RabbitMQ.
3. The AI Service consumes the event and asks Gemini for an analysis.
4. The recommendation is saved and shown in the app.

| Service | Port |
|---|---|
| Gateway | 8080 |
| User Service | 8081 |
| Activity Service | 8082 |
| AI Service | 8083 |
| Eureka | 8761 |
| Config Server | 8888 |

## Tech Stack

| Area | Technologies |
|---|---|
| Backend | Java 21, Spring Boot, Spring Cloud (Gateway, Eureka, Config), Spring WebFlux |
| Frontend | React 19, Vite, Material UI, Redux Toolkit, React Router, Axios |
| Data | PostgreSQL, MongoDB |
| Messaging | RabbitMQ |
| Security | Keycloak, OAuth 2.0 (PKCE), JWT, Spring Security |
| AI | Google Gemini API |
| Tools | Maven, Docker Compose |

## Project Structure

```
configserver/          Central configuration
eureka/                Service registry
gateway/               Routing, authentication, user sync
userservice/           User registration and profiles
activityservice/       Workout logging and event publishing
aiservice/             AI recommendations
fitness-app-frontend/  React client
keycloak/              Realm import file
docker-compose.yml     PostgreSQL, MongoDB, RabbitMQ, Keycloak
scripts/               Database migrations
start-all.ps1          Windows startup script
```

## Getting Started

### Prerequisites

- JDK 21
- Node.js 20 or later
- Docker with Docker Compose
- A [Google Gemini API key](https://aistudio.google.com/apikey)

### 1. Clone the repository

```bash
git clone https://github.com/shivxmmm/fitness-app-ai-micro.git
cd fitness-app-ai-micro
```

### 2. Configure Gemini

Create a `.env` file in the project root. Never commit it.

```env
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent
GEMINI_API_KEY=your_api_key
```

### 3. Start the infrastructure

From the project root:

```bash
docker compose up -d
```

This starts PostgreSQL, MongoDB, RabbitMQ and Keycloak, and imports the `fitness-oauth2` realm.

### 4. Build the services

Windows (PowerShell):

```powershell
foreach ($s in "configserver","eureka","userservice","activityservice","aiservice","gateway") {
    Push-Location $s
    .\mvnw.cmd clean package -DskipTests
    Pop-Location
}
```

macOS / Linux:

```bash
for s in configserver eureka userservice activityservice aiservice gateway; do
  (cd "$s" && sh mvnw clean package -DskipTests)
done
```

### 5. Install frontend dependencies

```bash
cd fitness-app-frontend
npm install
cd ..
```

### 6. Run the application

**Windows:** the script loads `.env`, starts the infrastructure, services and frontend. Then open http://localhost:5173.

```powershell
.\start-all.ps1
# If your JDK is elsewhere:
.\start-all.ps1 -JavaHome "C:\path\to\jdk-21"
```

Logs are written to the `logs/` folder.

**macOS / Linux:** run each service in its own terminal, in this order:

1. `configserver`
2. `eureka`
3. `userservice`
4. `activityservice`
5. `aiservice`
6. `gateway`

```bash
cd <service-folder>
sh mvnw spring-boot:run
```

In the `aiservice` terminal, load the Gemini variables first (from the service folder):

```bash
set -a; source ../.env; set +a
```

Quote the values in `.env` if your shell reports an error. Then start the frontend:

```bash
cd fitness-app-frontend
npm run dev
```

## Access

| Service | URL | Local login |
|---|---|---|
| Application | http://localhost:5173 | `testuser` / `password123` |
| API Gateway | http://localhost:8080 | Bearer token |
| Eureka Dashboard | http://localhost:8761 | |
| Config Server | http://localhost:8888 | |
| Keycloak Admin | http://localhost:8181 | `admin` / `admin` |
| RabbitMQ Management | http://localhost:15672 | `guest` / `guest` |

These credentials are for local development only.

## API Endpoints

All requests go through the gateway and need a valid token. Users can only access their own data.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/{userId}` | Get a user profile |
| POST | `/api/activities` | Log an activity |
| GET | `/api/activities` | List your activities |
| GET | `/api/activities/{activityId}` | Get one activity |
| GET | `/api/recommendations/user/{userId}` | Recommendations for a user |
| GET | `/api/recommendations/activity/{activityId}` | Recommendation for an activity |

## Troubleshooting

- **No AI recommendation:** check your Gemini key, the model URL and `logs/aiservice.out.log`.
- **MongoDB container fails to start:** stop any local MongoDB using port `27017`.
- **Port already in use:** stop any local PostgreSQL, MongoDB, RabbitMQ or other app using the ports above.
- **User Service fails on an old database:** run `scripts/migrations/drop-password-column.sql`.
- **RabbitMQ `PRECONDITION_FAILED`:** delete the old `activity.queue` in the RabbitMQ UI and restart.
- **Changed the database password:** set `POSTGRES_PASSWORD` in `.env`. An existing database volume keeps its old password.

## Future Improvements

- Unit and integration tests
- Dockerfiles and a production deployment setup
- Authentication between internal services
- Database backups and monitoring

## Author

**Shivam Kakade** ([GitHub](https://github.com/shivxmmm))
