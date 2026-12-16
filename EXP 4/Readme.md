# Experiment 4: User Authentication with JWT

## Title
User Authentication with JWT — Bcrypt Password Hashing, Role-Based Access Control & Protected Routes

## Aim
To implement secure user registration, login authentication with `bcryptjs` password hashing, JWT token generation and verification middleware, role-based access control (`admin`, `driver`, `student`), React `AuthContext` session persistence, `ProtectedRoute` guards, and logout functionality.

## Source Code Structure (`Source Code/`)
### Backend (`Source Code/server/`)
- `models/User.js` — Mongoose user schema with `bcryptjs` pre-save password hashing (salt rounds = 10) and `comparePassword()` method (`passwordHash` excluded by default with `select: false`)
- `controllers/authController.js` — `register`, `login`, `getMe`, `forgotPassword`, `resetPassword`, `logout` endpoints signing JWT tokens (`id`, `role`)
- `middleware/authMiddleware.js` — `protect` (verifies Bearer JWT token) and `authorizeRoles(...allowedRoles)` (enforces HTTP `403 Forbidden` on cross-role access)
- `routes/authRoutes.js` — Express router with validation rules for auth endpoints
- `services/qrService.js` — HMAC-SHA256 signed QR token generation and verification with zero PII

### Frontend (`Source Code/client/`)
- `src/context/AuthContext.jsx` — Manages `user`, `token`, `login()`, `register()`, `logout()`, and Socket.IO token authentication
- `src/routes/ProtectedRoute.jsx` — Redirects unauthenticated users to `/login` and enforces role-based route isolation
- `src/pages/Login/LoginPage.jsx`, `ForgotPasswordPage.jsx`, `src/pages/Register/RegisterPage.jsx` — Authentication UI pages
- `src/services/api.js` — Axios request interceptor attaching `Authorization: Bearer <token>`

> **Integration Note:** These modules are extracted directly from the full project in `EXP 1/Introduction to MERN Stack/` for focused study of JWT authentication.

## Output Screenshots
- `Output/output1.png` — Successful Admin Authentication & Admin Control Center Access
- `Output/output2.png` — Successful Driver Authentication & Driver Operations Console Access
- `Output/output3.png` — Successful Student Authentication & Protected Route Enforcement
