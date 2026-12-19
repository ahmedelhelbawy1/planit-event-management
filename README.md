# Planit — University Event Management Platform

A full-stack **MERN** web application that centralizes campus events at the German University in Cairo (GUC): creating, approving, browsing, paying for and registering in bazaars, trips, workshops, conferences and gym sessions, for every type of user on campus.

Built as a team project for the **Advanced Computer Lab (CSEN 1001)** course over three Agile sprints (Sep – Dec 2025).

---

## Features

**Events**
- Five event types: bazaars, trips, workshops, conferences and gym sessions, each with create / edit / archive flows
- Events dashboard with search, filtering and favorites
- Role-based event restrictions (e.g. student-only or professor-only workshops)
- Ratings and comments, with role-based review visibility
- Attendance certificates emailed to participants
- Event reports, plus registration lists exported to Excel

**Payments & loyalty**
- Paid registration by card (**Stripe Checkout**) or from an in-app wallet, with refunds
- GUC loyalty program with partner management

**Vendors**
- Booth applications for bazaars and the platform booth (with an interactive platform map)
- Vendor logo and tax-document upload, review and approval by the Events Office
- Vendor polls created by the Events Office

**Campus facilities**
- Court reservations
- Gym session calendar and management

**Accounts & notifications**
- Sign-up with email verification and JWT authentication
- In-app notifications and automatic email reminders for upcoming events (hourly `node-cron` job)
- QR codes generated per attendee and sent by email

## User roles

`Student` · `Staff` · `Teaching Assistant` · `Professor` · `Vendor` · `Events Office` · `Admin`. Each role gets its own dashboard and permissions.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router, Material UI, Axios |
| Backend | Node.js, Express, Mongoose, Joi validation |
| Database | MongoDB (Atlas) |
| Auth & security | JWT, bcrypt, role-based access control middleware |
| Integrations | Stripe, Nodemailer (SMTP), node-cron, Multer uploads, QRCode, ExcelJS |

## Project structure

```text
Planit-Web/
├── backend/
│   └── src/
│       ├── config/        # DB, Stripe, upload config
│       ├── controllers/   # 13 controllers (events, payments, vendors, reports, ...)
│       ├── middleware/    # JWT auth + role checks
│       ├── models/        # Mongoose schemas (User, Bazaar, Trip, Workshop, ...)
│       ├── routes/        # 12 route modules, ~110 REST endpoints
│       └── services/      # email service, reminder scheduler
└── frontend/
    └── src/
        ├── components/    # dashboards, forms, modals, calendars
        └── services/      # API client
```

## Running locally

**Requirements:** Node.js 18+, a MongoDB database, and optionally a Stripe test account and an SMTP email account.

```bash
# 1. Backend
cd backend
cp .env.example .env      # then fill in your own values
npm install
npm run dev               # http://localhost:4000

# 2. Frontend (new terminal)
cd frontend
npm install
npm start                 # http://localhost:3000
```

## My contributions (Ahmed Amr)

- **Access control:** extended role-based access control to all five event types, so each event can be restricted to specific user roles.
- **Sprint 2 feature set** (requirements #1, 3, 5, 7, 12, 17, 18, 24, 47):
  - user favorites and event filtering
  - attendance certificates sent by email
  - vendor logo and tax-document upload, and the professor's participant view
  - event restrictions and vendor-poll creation for the Events Office
  - the event rating system with role-based review visibility
- Merged and integrated teammates' features with the access-control updates.

## Team

Built as a team project at GUC. Contributors include GamingGouda, ayadi99, Umbra-Lupus, FawzyKareem, marwanmohi and Ahmed Amr (ahmedelhelbawy1).

---

*This is a portfolio copy of a university course project. Secrets, uploaded user files and dependency folders were removed from the history.*
