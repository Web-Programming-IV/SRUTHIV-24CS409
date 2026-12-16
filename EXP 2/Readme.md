# Experiment 2: Building REST APIs with Express.js and MongoDB

## Title
Building REST APIs with Express.js and MongoDB — Smart College Bus Fleet, Route, Trip & Attendance APIs

## Aim
To design, implement, and test modular RESTful APIs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) using Express.js and Mongoose ODM connected to MongoDB for managing Students, Drivers, Buses, Routes, Trips, QR Attendance, GPS Telemetry, and Fleet Safety.

## Source Code Structure (`Source Code/`)
- `server.js` & `app.js` — Express server bootstrap, Helmet, CORS, Morgan, route mounts, and Socket.IO setup
- `config/db.js`, `config/env.js` — MongoDB connection manager (external `MONGO_URI` with `mongodb-memory-server` development fallback)
- `models/` — 16 Mongoose schemas:
  - `User.js`, `Student.js`, `Driver.js`, `Bus.js`, `Route.js`, `Trip.js`, `Attendance.js`, `JourneyRecord.js`, `GPSLocation.js`, `BreakdownReport.js`, `EmergencyAlert.js`, `VehicleInspection.js`, `DriverHandover.js`, `DutyHour.js`, `Complaint.js`, `Notification.js`
- `controllers/` — Domain controllers (`authController.js`, `studentController.js`, `driverController.js`, `busController.js`, `routeController.js`, `tripController.js`, `attendanceController.js`, `gpsController.js`, `safetyController.js`, `complaintController.js`, `notificationController.js`, `adminController.js`)
- `routes/` — Modular Express routers mapped under `/api/*`
- `middleware/` — JWT auth (`authMiddleware.js`), input validation (`validateMiddleware.js`), and error handling (`errorMiddleware.js`)
- `services/` — `qrService.js`, `gpsService.js`, `assignmentAuditService.js`, `notificationService.js`, `socketService.js`
- `tests/e2eWorkflowTest.js` — Automated 21-workflow API integration verification suite
- `postman_collection.json` — Importable Postman collection for API testing

## Key REST API Endpoints
| Resource | Base Path | Supported Operations |
| :--- | :--- | :--- |
| Health | `/api/health` | `GET` |
| Auth | `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `POST /logout` |
| Students | `/api/students` | `GET`, `POST`, `PUT /:id`, `PATCH /:id/assign`, `DELETE /:id`, `GET /me/qr` |
| Drivers | `/api/drivers` | `GET`, `POST`, `PUT /:id`, `DELETE /:id`, `GET /me/dashboard` |
| Buses | `/api/buses` | `GET`, `POST`, `PUT /:id`, `PATCH /:id/assign-driver`, `PATCH /:id/assign-route`, `DELETE /:id` |
| Routes | `/api/routes` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` |
| Trips | `/api/trips` | `GET`, `POST`, `POST /:id/start`, `POST /:id/end` |
| Attendance & Journey | `/api/attendance` | `POST /scan`, `PATCH /journey/:journeyId/onboard`, `GET /`, `GET /journeys`, `GET /occupancy` |
| GPS & Deviations | `/api/gps` | `POST /update`, `GET /live`, `GET /deviations`, `POST /deviations/report` |
| Safety & Fleet | `/api/safety` | Breakdowns, SOS alerts, Vehicle Inspections, Driver Handovers, Duty Hours |

## Setup & API Verification
```bash
cd "Source Code"
npm install
cp .env.example .env
npm start
# In a second terminal:
npm run test:e2e
```
Import `Source Code/postman_collection.json` into Postman or execute live HTTP requests against `http://localhost:5000/api`.

## Output Screenshots
- `Output/output1.png` — Express Backend Server Running & `/api/health` Response
- `Output/output2.png` — MongoDB Connection Successful & Seeded Database Overview
- `Output/output3.png` — Live REST API Requests & JSON Responses (Postman Collection Endpoints)
