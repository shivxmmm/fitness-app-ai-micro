# AI-Powered Fitness Tracking Application

A microservices application for logging workouts and getting AI feedback on them. Built with Spring Boot, React and Google Gemini.

## Features

- Sign up and log in through Keycloak (OAuth 2.0 with PKCE)
- Log workouts with type, duration and calories burned
- Asynchronous AI analysis of each workout through RabbitMQ
- Improvements, next-workout suggestions and safety guidance
- Service discovery, centralized configuration and a single API gateway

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

All services register with Eureka and load their settings from the Config Server.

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
docker-compose.yml     PostgreSQL, RabbitMQ, Keycloak
start-all.ps1          Windows startup script
```

## Getting Started

### Prerequisites

- JDK 21
- Node.js 20 or later
- Docker with Docker Compose
- MongoDB running locally on port `27017` (not included in Docker Compose)
- A [Google Gemini API key](https://aistudio.google.com/apikey)

### 1. Clone the repository

```bash
git clone https://github.com/shivxmmm/fitness-app-ai-micro.git
cd fitness-app-ai-micro
```

### 2. Configure Gemini

Create a `.env` file in the project root. Do not commit it.

```env
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/<model-name>:generateContent?key=
GEMINI_API_KEY=your_api_key
```

Replace `<model-name>` with a Gemini model available to your key. The URL must end with `?key=`.

### 3. Start the infrastructure

Make sure MongoDB is running, then:

```bash
docker compose up -d
```

This starts PostgreSQL, RabbitMQ and Keycloak, and imports the `fitness-oauth2` realm.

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

**Windows:** the script loads `.env`, starts all services and the frontend.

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

All requests go through the gateway and need a valid token.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/users/register` | Register a user |
| GET | `/api/users/{userId}` | Get a user profile |
| GET | `/api/users/{userId}/validate` | Check that a user exists |
| POST | `/api/activities` | Log an activity |
| GET | `/api/activities` | List your activities |
| GET | `/api/activities/{activityId}` | Get one activity |
| GET | `/api/recommendations/user/{userId}` | Recommendations for a user |
| GET | `/api/recommendations/activity/{activityId}` | Recommendation for an activity |

## Troubleshooting

- **No AI recommendation:** check `.env`, the model name and the AI service logs.
- **Script waits on MongoDB:** start your local MongoDB first.
- **Port already in use:** stop any local PostgreSQL, RabbitMQ or other app using the ports above.
- **Changed the database password:** update it in the User Service configuration too (`configserver/src/main/resources/config/`).

## Future Improvements

- Stronger authorization and ownership checks
- Remove password storage from the User Service
- Dead-letter queue and retries for failed messages
- Input validation and consistent error responses
- Unit and integration tests
- Dockerize all services

## Author

**Shivam Kakade** ([GitHub](https://github.com/shivxmmm))
