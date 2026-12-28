# Simple Node.js + React Fullstack App

## Structure

- `backend`: Express API
- `frontend`: React SPA UI (Vite)

## Runtime

- Node.js: latest (your updated Node 26 is supported)

## Setup

Create backend env file from template and set your values:

```bash
cd backend
copy .env.example .env
```

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

## Run

Backend:

```bash
cd backend
npm start
```

Frontend:

```bash
cd frontend
npm run dev
```

Open: `http://localhost:3000`

## Docker quick start (backend + postgres)

From project root (`node-react-fullstack`):

```bash
docker context use default
```

Use the Docker daemon context.

```bash
docker compose up --build -d
```

Build backend image and start `postgres` + `backend` in background.

```bash
docker compose ps
```

Show service status.

```bash
docker compose logs -f backend
```

Follow backend logs.

```bash
docker compose down
```

Stop and remove containers/network, keep data volumes.

```bash
docker compose down -v
```

Stop and remove containers/network/volumes (full DB/files reset).
