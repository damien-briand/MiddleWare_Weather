# Meteo App — Kafka Microservices Architecture

Weather application built with a parallel microservices architecture (Task 4 + Kafka refactoring).

## Architecture

```
Open-Meteo API
      ↕ HTTPS
   [Redis Cache · 10min TTL]
      ↕
API Consumer (:3001)
      ↓ publish → Kafka topic: weather.raw
      ├── Service Scoring        (:3002) → scoring-group
      ├── Service Alerts         (:3003) → alerts-group
      └── Service Recommendations(:3004) → recommendations-group
            ↓ aggregate (REST polling)
Public API (:3005)
      ↕ GET /api/v1/weather
Client / Frontend
```

## Quick Start

### With Docker Compose (recommended)

```bash
docker-compose up --build
```

### Local development

Prerequisites: Redis (6379) and Kafka (9092) running.

```bash
# Terminal 1 — API Consumer
cd src/api-consumer && npm install && npm start

# Terminal 2 — Scoring
cd src/business-logic/service-scoring && npm install && npm start

# Terminal 3 — Alerts
cd src/business-logic/service-alerts && npm install && npm start

# Terminal 4 — Recommendations
cd src/business-logic/service-recommendations && npm install && npm start

# Terminal 5 — Public API
cd src/public-api && npm install && npm start
```

## Endpoints

| Service | Port | Endpoint | Description |
|---------|------|----------|-------------|
| API Consumer | 3001 | `GET /weather?city=Paris` | Raw data + Kafka publish |
| Scoring | 3002 | `GET /score/:requestId` | Weather score |
| Alerts | 3003 | `GET /alerts/:requestId` | Alerts |
| Recommendations | 3004 | `GET /recommendations/:requestId` | Recommendations |
| Public API | 3005 | `GET /api/v1/weather?city=Paris` | Merged public API |
| Public API | 3005 | `GET /api/v1/history` | Search history |
| Public API | 3005 | `GET /api/v1/health` | Health check |

## Sample Response — Public API

```json
{
  "location": "Paris",
  "requestId": "a1b2c3d4-...",
  "score": {
    "requestId": "a1b2c3d4-...",
    "score": 85,
    "details": {
      "temperature": 22,
      "feels_like": 21,
      "humidity": 65,
      "wind_speed": 18,
      "wind_direction": "E",
      "condition": "Clear sky",
      "wmo_code": 0,
      "precipitation_mm": 0.0
    }
  },
  "alerts": [
    { "level": "low", "message": "Beautiful sunny day — perfect for going out!" }
  ],
  "recommendations": [
    "Light clothing recommended (T-shirt, shorts).",
    "Sunglasses and sunscreen recommended."
  ]
}
```

## Environment Variables

| Variable | Services | Local default |
|----------|----------|---------------|
| `KAFKA_BROKER` | API Consumer, scoring, alerts, recos | `localhost:9092` |
| `KAFKA_CLIENT_ID` | each Kafka service | service name |
| `REDIS_URL` | API Consumer | `redis://localhost:6379` |
| `API_CONSUMER_URL` | Public API | `http://localhost:3001` |
| `SCORING_URL` | Public API | `http://localhost:3002` |
| `ALERTS_URL` | Public API | `http://localhost:3003` |
| `RECOMMENDATIONS_URL` | Public API | `http://localhost:3004` |

## Technologies

- **Node.js** + **Express** — HTTP servers
- **KafkaJS** — event-driven messaging (parallel fan-out)
- **Axios** — HTTP calls between services
- **Redis** — API Consumer cache
- **Open-Meteo API** — free weather data source
- **Docker / Docker Compose** — containerization

## Tests

```bash
cd src/shared && npm install && npm test
```
# MiddleWare_Weather
