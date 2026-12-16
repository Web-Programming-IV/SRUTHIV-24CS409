# Experiment 1: Introduction to MERN Stack

## Title
Introduction to MERN Stack — QR-Integrated Attendance and Smart College Bus Management System

## Aim
To understand the MERN (MongoDB, Express.js, React.js, Node.js) stack architecture, project folder organization, React frontend setup (Vite), Node.js/Express backend server configuration, MongoDB connection with automatic in-memory fallback, and the initial landing and login interfaces of the **QR-Integrated Attendance and Smart College Bus Management System**.

## Project Introduction & Problem Statement
College campuses operating multi-bus transportation fleets often depend on manual paper registers for student boarding attendance, static spreadsheets for bus/route allocation, and uncoordinated phone calls during delays or breakdowns. This results in proxy attendance, unverified boarding/exit states, bus overcrowding, unauthorized driver or bus usage, and delayed emergency response.

## Objectives
1. Establish a modular MERN stack architecture separating React 18 UI, Express.js REST/Socket.IO APIs, and MongoDB Mongoose schemas.
2. Provide cryptographic HMAC-SHA256 QR attendance verification with duplicate-scan and unauthorized-bus detection.
3. Enforce state-based student journey tracking (`Not Boarded -> Boarding Verified -> Onboard -> Exit Verified -> Journey Completed`) across morning and evening trips.
4. Deliver real-time GPS tracking, route deviation alerts, live bus occupancy, breakdown reporting, emergency SOS, vehicle inspections, driver handovers, and duty-hour logging.

## MERN Stack Architecture
```
React 18 + Vite Frontend (http://localhost:5173)
  ├── Axios REST Client (JWT Bearer Interceptor)
  ├── Socket.IO Client (Live GPS, Occupancy, SOS, Journey Alerts)
  ├── Leaflet + OpenStreetMap + Recharts + QR Widgets
         │
         ▼  HTTP / WebSocket (JSON)
Node.js + Express.js Server (http://localhost:5000)
  ├── Auth & RBAC Middleware (admin | driver | student)
  ├── express-validator + Centralized Error Handler
  ├── HMAC-SHA256 QR Service & Journey State Machine
  └── Socket.IO Real-Time Broadcaster
         │
         ▼  Mongoose ODM
MongoDB (16 Document Collections)
```

## Folder Structure (`Introduction to MERN Stack/`)
- `client/` — React 18 + Vite frontend application (`HomePage.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `AdminDashboard.jsx`, `DriverDashboard.jsx`, `StudentDashboard.jsx`, `BusMap.jsx`, `QrScannerWidget.jsx`, `DashboardLayout.jsx`)
- `server/` — Express.js + Mongoose + Socket.IO backend (`server.js`, `app.js`, `config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `services/`, `utils/seed.js`, `tests/e2eWorkflowTest.js`)
- `package.json` — Root monorepo scripts (`install:all`, `dev`, `seed`, `test:e2e`)

> **Relationship to EXP 2 – EXP 5:** `EXP 1/Introduction to MERN Stack/` hosts the complete unified MERN application preserving all 21+ end-to-end features. Experiments 2 through 5 extract and focus on the respective backend REST API, React frontend, JWT authentication, and validation/error-handling layers.

## Setup & Execution
```bash
cd "Introduction to MERN Stack"
npm run install:all
cp server/.env.example server/.env
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend Health Check: `GET http://localhost:5000/api/health`

## Output Screenshots
- `Output/output1.png` — Application Landing Page (`HomePage.jsx`)
- `Output/output2.png` — Portal Login Page (`LoginPage.jsx`)
- `Output/output3.png` — Running MERN Stack Backend, MongoDB Connection & Health Endpoint
