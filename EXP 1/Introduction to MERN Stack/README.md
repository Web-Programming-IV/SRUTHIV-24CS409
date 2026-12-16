# QR-Integrated Attendance and Smart College Bus Management System

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) campus transportation management platform with cryptographic QR attendance verification, state-based student journey tracking, real-time Socket.IO occupancy & GPS telemetry, Leaflet/OpenStreetMap live maps, and fleet safety governance.

---

## 1. Architecture Overview

```
React 18 + Vite (Client :5173)
  ├── Axios REST Client (JWT Bearer Interceptor)
  ├── Socket.IO Client (Live GPS, Occupancy, SOS, Journey Alerts)
  ├── Leaflet + OpenStreetMap (Fleet & Student Live Maps)
  ├── html5-qrcode + qrcode.react (Dynamic QR Generation & Scanning)
  └── Recharts (Occupancy & Attendance Analytics)
         │
         ▼  HTTP / WebSocket
Express.js + Node.js (Server :5000)
  ├── JWT Auth & RBAC Middleware (admin | driver | student)
  ├── express-validator Input Validation
  ├── HMAC-SHA256 Signed QR Service (No PII in QR)
  ├── State-Based Journey Verification Engine
  ├── Haversine Route Deviation GPS Engine
  └── Socket.IO Event Broadcaster
         │
         ▼  Mongoose ODM
MongoDB (16 Collections)
```

---

## 2. Database Collections (16 Mongoose Models)

1. `Users` (`server/models/User.js`)
2. `Students` (`server/models/Student.js`)
3. `Drivers` (`server/models/Driver.js`)
4. `Buses` (`server/models/Bus.js`)
5. `Routes` (`server/models/Route.js`)
6. `Trips` (`server/models/Trip.js`)
7. `Attendance` (`server/models/Attendance.js`)
8. `JourneyRecords` (`server/models/JourneyRecord.js`)
9. `GPSLocations` (`server/models/GPSLocation.js`)
10. `BreakdownReports` (`server/models/BreakdownReport.js`)
11. `EmergencyAlerts` (`server/models/EmergencyAlert.js`)
12. `VehicleInspections` (`server/models/VehicleInspection.js`)
13. `DriverHandovers` (`server/models/DriverHandover.js`)
14. `DutyHours` (`server/models/DutyHour.js`)
15. `Complaints` (`server/models/Complaint.js`)
16. `Notifications` (`server/models/Notification.js`)

---

## 3. REST API Endpoints

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `GET /me`, `POST /forgot-password`, `POST /reset-password`, `POST /logout`
- **Students (`/api/students`)**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/assign`, `DELETE /:id`, `GET /me/dashboard`, `GET /me/qr`, `POST /me/qr/rotate`
- **Drivers (`/api/drivers`)**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `GET /me/dashboard`
- **Buses (`/api/buses`)**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/assign-driver`, `PATCH /:id/assign-route`, `DELETE /:id`
- **Routes (`/api/routes`)**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Trips (`/api/trips`)**: `GET /`, `POST /`, `POST /:id/start`, `POST /:id/end`
- **Attendance & Journey (`/api/attendance`)**: `POST /scan`, `PATCH /journey/:journeyId/onboard`, `GET /`, `GET /journeys`, `GET /occupancy`
- **GPS Tracking (`/api/gps`)**: `POST /update`, `GET /live`, `GET /deviations`, `POST /deviations/report`
- **Safety (`/api/safety`)**: `POST/GET/PATCH /breakdowns`, `POST/GET/PATCH /sos`, `POST/GET /inspections`, `POST/GET/PATCH /handovers`, `GET /duty-hours`
- **Complaints (`/api/complaints`)**: `POST /`, `GET /`, `PATCH /:id`
- **Notifications (`/api/notifications`)**: `GET /`, `POST /broadcast`, `PATCH /:id/read`
- **Admin (`/api/admin`)**: `GET /overview`, `GET /audit-assignments`, `GET /reports`

---

## 4. Setup & Execution Instructions

### Prerequisites
- Node.js v18+ and npm
- MongoDB (local `mongod` on port `27017` or MongoDB Atlas URI in `server/.env`). *Note: In development mode, if local `mongod` is not running and `ENABLE_MEMORY_DB_FALLBACK=true`, the server automatically launches an in-memory MongoDB instance and seeds sample data.*

### Installation
```bash
cd qr-bus-management
npm run install:all
```

### Environment Variables
Copy `server/.env.example` to `server/.env` and customize `MONGO_URI`, `JWT_SECRET`, and `QR_HMAC_SECRET`.

### Seed Database (External MongoDB)
```bash
npm run seed
```

### Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### Run Automated End-to-End Workflow Tests (21 Workflows)
```bash
npm run test:e2e
```

---

## 5. Demo Accounts (Local Development Only)

> **Note:** These demo credentials are seeded strictly for local development and mini-project evaluation.

| Role | Username | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin@collegebus.edu` | `Pass@1234` |
| **Driver 1** | `driver1` | `driver1@collegebus.edu` | `Pass@1234` |
| **Driver 2** | `driver2` | `driver2@collegebus.edu` | `Pass@1234` |
| **Driver 3** | `driver3` | `driver3@collegebus.edu` | `Pass@1234` |
| **Student 1..10** | `student1` .. `student10` | `student1@collegebus.edu` .. | `Pass@1234` |

---

## 6. Five MERN Stack Laboratory Experiments

Organized inside `experiments/`:
1. `experiments/experiment-1-mern-intro/`
2. `experiments/experiment-2-rest-api-mongodb/` (includes Postman collection)
3. `experiments/experiment-3-react-frontend/`
4. `experiments/experiment-4-jwt-auth/`
5. `experiments/experiment-5-validation-error-handling/`
