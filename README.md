# AAIRI Admin

Staff dashboard for the **African Agribusiness Investment-Readiness & Recognition Initiative (AAIRI)**. Programme administrators use it to review applications, manage newsroom content, check payments, and invite other staff.

It is a Vite single-page app. It does not have its own database. All data comes from the shared Express + MySQL API in `../Backend`. The public sites (`aiiri-website`, `aclwebsite`) stay separate.

---

## What the app covers

| Area | What staff can do |
| :--- | :--- |
| **Auth** | Login, logout, session refresh (HttpOnly cookies), forgot/reset password, account activation |
| **Dashboard** | Live counts from MySQL (applications, finance, activity) |
| **Operations** | Applications, enquiries, investors, sponsorships |
| **Content** | One newsroom: articles, videos, galleries, drafts, schedule, media files, categories. Type is chosen on the editor. Drafts stay private until publish |
| **Finance** | Pricing plans, invoices, payments, bank-transfer verification |
| **Administration** | Users and roles, audit log, settings |

Navigation is permission-based (RBAC). If a user cannot see a workspace, they do not have that permission.

---

## Stack

- Vite 6 + React 19 + TypeScript
- Tailwind CSS v4
- React Router v7
- TanStack Query, Zustand, React Hook Form, Zod
- Tiptap for the content editor

---

## Requirements

- **Node.js** 20+
- Running **Backend** API (default `http://localhost:8080`) and **MySQL 8**
- Admin user created through the backend bootstrap (see below)

---

## Run locally

From the repo root, start the API first, then this app.

### 1. Backend + first admin

```bash
cd ../Backend
npm install
cp .env.example .env
# set DB_* and ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD
npm run db:migrate
npm run admin:bootstrap
npm run dev
```

Add this origin to `ALLOWED_ORIGINS` in `Backend/.env`:

```env
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5175,https://www.aairi.africa,https://aairi.africa,https://admin.aairi.africa,https://aairiadmin.netlify.app
```

`admin:bootstrap` only creates a user when the admin table is empty.

### 2. Admin frontend

```bash
cd ../aairi-admin
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:5175**.

`.env`:

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

Never put passwords, JWT secrets, or database credentials in `VITE_` variables. Vite embeds those values in the browser bundle.

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Dev server on port **5175** |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve `dist/` locally (check the production build) |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm test` | Vitest |

---

## Deploy

This app is static files. Build once, upload `dist/`, and point the browser at the **production API**.

### 1. Build

Set the live API URL at build time:

```bash
# Linux / macOS / CI
VITE_API_BASE_URL=https://api.example.com/api/v1 npm run build
```

```powershell
# Windows PowerShell
$env:VITE_API_BASE_URL="https://api.example.com/api/v1"
npm run build
```

Output: `dist/` (`index.html`, JS, CSS, assets).

### 2. Host the files

Any static host works: Nginx, Apache, Cloudflare Pages, Netlify, S3 + CloudFront, and similar.

Because this is an SPA, **every non-file route must return `index.html`**. Otherwise a refresh on `/content` or `/applications/12` returns 404.

**Nginx example:**

```nginx
server {
  listen 443 ssl;
  server_name admin.example.com;

  root /var/www/aairi-admin/dist;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

**Netlify:** this repo includes `netlify.toml` and `public/_redirects` so `/login` and other client routes serve `index.html` instead of a 404.

In Netlify → Site configuration → Environment variables, set:

```
VITE_API_BASE_URL=https://YOUR-RENDER-API.onrender.com/api/v1
```

That value is baked in at **build** time. Redeploy after changing it. Also add `https://aairiadmin.netlify.app` to the backend `ALLOWED_ORIGINS`.

**Cloudflare Pages:** set a SPA fallback to `/index.html`.

### 3. API, CORS, and cookies

The dashboard calls the API with `credentials: 'include'` (HttpOnly cookies). Production must allow that.

In `Backend/.env`:

```env
NODE_ENV=production
ALLOWED_ORIGINS=https://admin.example.com,https://www.aairi.africa
COOKIE_DOMAIN=.example.com
```

- Put the **admin origin** in `ALLOWED_ORIGINS`.
- Serve the admin UI and the API over **HTTPS**.
- If they are on different subdomains, set `COOKIE_DOMAIN` so the auth cookies are sent to the API.
- Rebuild the frontend if the API URL changes; `VITE_API_BASE_URL` is not read at runtime from a server env file.

### 4. What not to deploy

Do not publish `node_modules/`, `.env`, or source maps you do not need. The ignore list in `.gitignore` already excludes `dist/`, env files, and caches from git; you still upload `dist/` to the host.

---

## Related apps

| Path | Role | Local URL |
| :--- | :--- | :--- |
| `../Backend` | Shared API + MySQL | http://localhost:8080 |
| `../aiiri-website` | Public AAIRI site | http://localhost:5173 |
| `../aclwebsite` | ACL public site | — |
| `aairi-admin` (this app) | Staff dashboard | http://localhost:5175 |
