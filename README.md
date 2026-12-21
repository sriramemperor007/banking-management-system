# Banking Management System

A full-stack banking app built with FastAPI, React, and PostgreSQL.

## Live Demo

[Open the app](https://banking-management-system-rm79.vercel.app)

## Features

- Staff login with admin and teller roles
- Customer and account management
- Deposits, withdrawals, and transfers
- Transaction history and account statements
- Audit log for administrative actions

## Tech Stack

- Frontend: React and Vite
- Backend: FastAPI and SQLAlchemy
- Database: PostgreSQL on Neon
- Deployment: Vercel

## Run Locally

### Backend

1. Open a terminal in the `Backend` folder.
2. Install dependencies with `uv sync`.
3. Create a `.env` file with your local `DATABASE_URL` and `SECRET_KEY`.
4. Run migrations with `uv run alembic upgrade head`.
5. Start the API with `uv run uvicorn backend.main:app --reload --app-dir src`.

### Frontend

1. Open another terminal in the `Frontend` folder.
2. Install dependencies with `npm install`.
3. Set `VITE_API_BASE_URL` to your local backend URL.
4. Start the app with `npm run dev`.