# Lost & Found — Modern Lost & Found Management Platform

A full-stack Lost & Found web application built with **React**, **Tailwind CSS**, **Node.js**, **Express.js**, **MongoDB Atlas (Mongoose)**, **Google OAuth 2.0**, **JWT**, and **Cloudinary**.

## Key Features

- **Home & Discovery**: Hero search bar, quick Report Lost / Report Found CTAs, live lost/found/reunited statistics, clickable categories, recently uploaded listings, and How It Works guide.
- **Google OAuth 2.0 & Email Auth**: Sign in with Google (`@react-oauth/google` + `google-auth-library`) or register/login with email & password, JWT session management, profile editing, and avatar uploads.
- **Lost & Found Reporting**: Dedicated forms for Lost and Found items with condition details, Cloudinary image upload (plus local fallback in dev), categories, dates, locations, identifying details, and contact preferences. Matching active lost/found reports notify both owners when category, item-name, and identifying details overlap.
- **Database-Powered Browse & Search**: Filter by Lost/Found/Reunited status, category, location, date range, keywords, and sort order with pagination.
- **Privacy-First In-App Messaging**: Contact owners/finders or start a direct chat with any community member without exposing private email addresses. Includes conversation history, unread badges, and notifications.
- **User Dashboard**: Track active and reunited report status, manage posts, messages, notifications, and account settings. Item owners can nominate a conversation participant for a one-time 100 Super Coin reward when marking an item reunited.
- **Admin Dashboard**: Role-protected moderation center to view platform analytics, manage users, delete inappropriate/fake posts, review reported content, and manage categories.

## Project Structure

```text
lost-and-found/
├── client/          # React + Vite + Tailwind CSS frontend (Vercel-ready)
├── server/          # Node.js + Express + Mongoose REST API (Render-ready)
├── render.yaml      # Render deployment blueprint
└── README.md
```

## Local Development

### 1. Backend (`server/`)
Copy `server/.env.example` to `server/.env` and configure:
- `MONGODB_URI`: Your MongoDB Atlas connection string (or set `USE_IN_MEMORY_DB=true` for zero-config local testing).
- `JWT_SECRET`: Strong random secret.
- `GOOGLE_CLIENT_ID`: Google OAuth 2.0 Client ID.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary credentials.

```bash
cd server
npm install
npm run dev
```

### 2. Frontend (`client/`)
Copy `client/.env.example` to `client/.env` and set `VITE_GOOGLE_CLIENT_ID` (optional for local email login, required for live Google Sign-In) and `VITE_API_URL` (defaults to `/api` Vite proxy in development).

```bash
cd client
npm install
npm run dev
```

## Deployment

- **Frontend (Vercel)**: Deploy `client/` with build command `npm run build` and output directory `dist`. `client/vercel.json` handles SPA routing. Set `VITE_API_URL` to your backend URL (with or without the `/api` suffix) and `VITE_GOOGLE_CLIENT_ID` to your Google OAuth **Web application** client ID, then redeploy. Google Cloud Console's Authorized JavaScript origins must include the exact production Vercel domain (and any custom domain).
- **Backend (Render)**: Use `render.yaml` or deploy `server/` with `npm install` and `npm start`. Configure `MONGODB_URI`, `JWT_SECRET`, and `GOOGLE_CLIENT_ID` using the same OAuth client ID as Vercel. Set `CLIENT_URL` to the exact Vercel origin (scheme and hostname, no path); multiple origins can be comma-separated. The `/api/health` response reports whether the server-side Google client ID is configured.
