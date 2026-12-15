# Experiment 2 – Building REST APIs with Express.js & MongoDB
## Objective
Create REST endpoints for buses using Express and Mongoose.

## Setup
1. Install Node.js and MongoDB, or create a MongoDB Atlas database.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and update `MONGO_URI`.
4. Run `npm run dev`.

## Endpoints
- `GET /api/buses` – list buses
- `POST /api/buses` – add a bus
- `GET /api/buses/:id` – get one bus
- `PUT /api/buses/:id` – update a bus
- `DELETE /api/buses/:id` – delete a bus
- `GET /api/health` – API status

Test using Postman or Thunder Client.
