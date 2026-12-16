# Experiment 5: Form Validation and Error Handling in React

## Title
Form Validation and Error Handling in React — Client Validators, Server Middleware & Centralized Toast Feedback

## Aim
To implement comprehensive client-side form validation in React (login, student registration, driver registration, bus, route, complaint, and breakdown forms) synchronized with backend `express-validator` rules, Mongoose schema validation, Axios response interceptors, and toast error/success notifications.

## Source Code Structure (`Source Code/`)
### Frontend (`Source Code/client/`)
- `src/utils/validators.js` — Reusable validation functions:
  - `isValidEmail`, `isValidPhone`
  - `validateLoginForm`
  - `validateStudentForm`
  - `validateDriverForm`
  - `validateBusForm`
  - `validateRouteForm`
  - `validateComplaintForm`
  - `validateBreakdownForm`
- `src/context/ToastContext.jsx` — Global toast notification provider (`success`, `error`, `warning`, `info`)
- `src/services/api.js` — Centralized Axios error extraction (`err.response.data.message` / validation `errors[]`)
- `src/pages/Login/LoginPage.jsx`, `RegisterPage.jsx`, `AdminDashboard.jsx`, `DriverDashboard.jsx`, `StudentDashboard.jsx` — Inline field error messages (`form-error`), server error banners (`alert-danger`), and success feedback

### Backend (`Source Code/server/`)
- `middleware/validateMiddleware.js` — Collects `express-validator` failures and responds with HTTP `422 Unprocessable Entity` and structured `{ field, message }` arrays
- `middleware/errorMiddleware.js` — Centralized Express error handler handling HTTP `404`, Mongoose `11000` duplicate keys (`409`), Mongoose `ValidationError` (`422`), and `CastError` (`400`)
- `routes/*.js` — Declarative `express-validator` validation chains on auth, student, driver, bus, route, complaint, and safety routes

> **Integration Note:** These files correspond directly to the live running application in `EXP 1/Introduction to MERN Stack/`.

## Output Screenshots
- `Output/output1.png` — Login Form Empty & Required Field Validation Errors
- `Output/output2.png` — Student Registration Invalid Email, Phone & Required Field Validation
- `Output/output3.png` — Successful Form Submission & API Success Toast Notification
