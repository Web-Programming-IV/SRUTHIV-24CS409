# Experiment 3: Building the Frontend with React

## Title
Building the Frontend with React — Role-Based Dashboards, Navigation, QR Attendance & Live Maps

## Aim
To build a responsive React 18 frontend using Vite, React Router DOM, reusable layout/navigation components, role-specific dashboards (Admin, Driver, Student), Leaflet/OpenStreetMap live bus tracking, Recharts analytics, and QR attendance interfaces.

## Source Code Structure (`Source Code/`)
- `index.html`, `vite.config.js`, `package.json` — Vite + React 18 configuration
- `src/App.jsx` & `src/routes/ProtectedRoute.jsx` — Client-side routing (`/`, `/login`, `/register`, `/forgot-password`, `/admin/*`, `/driver/*`, `/student/*`)
- `src/layouts/DashboardLayout.jsx` — Responsive Navy/Teal sidebar navigation, mobile drawer, topbar, notification badge, and logout trigger
- `src/components/BusMap.jsx` — Interactive Leaflet + OpenStreetMap fleet and stop map
- `src/components/QrScannerWidget.jsx` — `html5-qrcode` camera scanner with manual QR token entry fallback
- `src/pages/Admin/AdminDashboard.jsx` — Fleet overview, Recharts occupancy/attendance charts, Student/Driver/Bus/Route management, trip scheduling, incomplete journeys, unauthorized assignment audit, SOS & breakdown monitoring
- `src/pages/Driver/DriverDashboard.jsx` — Driver profile, assigned bus/route, start/end trip controls, QR boarding/exit scanner, live GPS broadcaster, passenger list, vehicle inspection checklist, handover, duty hours, breakdown & SOS triggers
- `src/pages/Student/StudentDashboard.jsx` — Dynamic rotating QR identification pass (`qrcode.react`), assigned bus/driver/route info, live bus map, morning/evening journey stepper, complaint portal, and notifications
- `src/services/api.js` & `src/services/socket.js` — Axios HTTP client and Socket.IO real-time client

## Setup & Execution
Note: The React frontend connects to the Express backend (`http://localhost:5000`) from `EXP 1/Introduction to MERN Stack/server` or `EXP 2/Source Code`.
```bash
cd "Source Code"
npm install
npm run dev
```
Open `http://localhost:5173`.

## Output Screenshots
- `Output/output1.png` — Admin Dashboard Interface
- `Output/output2.png` — Driver Dashboard Interface
- `Output/output3.png` — Student Dashboard Interface
- `Output/output4.png` — QR Attendance & Verification Interface
