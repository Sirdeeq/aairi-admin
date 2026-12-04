# AAIRI Admin Dashboard

Phase 1 of the AAIRI programme administration platform: authentication, roles, layout, and live dashboard totals.

Public websites (`aclwebsite`, `aiiri-website`) and public `/api/v1` intake routes are unchanged.

## Local setup

1. Start MySQL and the shared backend in `../Backend`.
2. Apply admin migrations:

```bash
cd ../Backend
npm install
npm run db:migrate
```

3. Create the first super administrator (only works when no admin users exist):

```bash
# set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD in Backend/.env
npm run admin:bootstrap
```

4. Run this app:

```bash
cp .env.example .env
npm install
npm run dev
```

The dashboard listens on **http://localhost:5175**.

`VITE_API_BASE_URL` must be `http://localhost:8080/api/v1`. Secrets never belong in `VITE_` variables.

## What is in Phase 1

- Login, logout, session refresh (HttpOnly cookies)
- Forgot / reset password and account activation
- Role-based navigation
- Administrator invite (activation token returned in development only)
- Audit log
- Dashboard counts from existing MySQL tables

Application review, bootcamp, CMS, payments, and email sending are **not** implemented yet.
"# aairi-admin" 
