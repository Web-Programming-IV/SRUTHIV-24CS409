# Experiment 4 – User Authentication with JWT
## Objective
Implement registration and login using password hashing and JSON Web Tokens.

## Setup
1. Run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set a MongoDB connection string and a long random `JWT_SECRET`.
4. Run `npm run dev`.

## Endpoints
- `POST /api/auth/register` – create account
- `POST /api/auth/login` – verify credentials and return JWT
- `GET /api/auth/profile` – protected example route; send header `Authorization: Bearer <token>`

For a classroom demo only. Do not expose public administrator registration in a production system.
