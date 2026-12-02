# ERMS — Earring Research & Management System

Internal web platform for managing earring market research assignments, design submissions, admin reviews, purchase shortlists, and private 1-to-1 admin-member chat.

## Project Architecture

### Backend (`server/`) — Modular Monolith (ES6 Modules)
- `src/config/` — Environment variables, MongoDB connection, Cloudinary/local image upload
- `src/middlewares/` — JWT authentication (`verifyToken`), role authorization (`allowRoles`), multer upload validation, error handler
- `src/utils/` — Common `apiResponse` (`sendSuccess`, `sendError`) and JWT token generator
- `src/sockets/` — Real-time Socket.IO private chat & live notifications with room membership checks
- `src/modules/` — Feature-based modules (`auth`, `users`, `categories`, `assignments`, `submissions`, `products`, `shortlists`, `chat`, `notifications`, `reports`)

### Frontend (`client/`) — Feature + Common Component Architecture
- `src/components/common/` — Shared reusable UI components (`Button`, `Card`, `Input`, `DatePicker`, `Select`, `Textarea`, `Badge`, `Modal`, `ConfirmModal`, `Table`, `Loader`, `EmptyState`, `PageHeader`, `ImagePreview`)
- `src/components/layout/` — `DashboardLayout`, role-based `Sidebar`, `Navbar`, `MobileBottomNav`
- `src/components/guards/` — `ProtectedRoute` for role & auth protection
- `src/services/` — Clean Axios API service files per backend module
- `src/context/` — `AuthContext`, `SocketContext`, `ToastContext`
- `src/features/` — Role/feature pages (`auth`, `admin`, `member`)
- `src/routes/` — Centralized `AppRoutes.jsx`

## Development vs Production Environment Setup

Both `server/` and `client/` support separate **development** and **production** env files:

### Backend (`server/`)
- `server/.env.development` — loaded automatically by `npm run dev` and `npm run seed`
- `server/.env.production` — loaded automatically when `NODE_ENV=production` or using `--prod` (`npm run start:prod`, `npm run dev:prod`, `npm run seed:prod`)
- Example templates: `server/.env.development.example` and `server/.env.production.example`

### Frontend (`client/`)
- `client/.env.development` — loaded automatically by Vite during `npm run dev`
- `client/.env.production` — loaded automatically by Vite during `npm run build`
- Example templates: `client/.env.development.example` and `client/.env.production.example`

## How to Run Locally

1. **Start MongoDB** locally on `mongodb://127.0.0.1:27017/erms` (or update `server/.env`).
2. **Seed demo accounts & categories:**
   ```bash
   cd server
   npm run seed
   ```
   Demo logins created by seed:
   - Admin: `admin@erms.com` / `password123`
   - Team Member: `priya@erms.com` / `password123`
   - Team Member: `rahul@erms.com` / `password123`
3. **Run Backend:**
   ```bash
   cd server
   npm run dev
   ```
4. **Run Frontend:**
   ```bash
   cd client
   npm run dev
   ```

## Deployment (Backend on Render + Frontend on Vercel)

### Step 1: Push Project to GitHub
Push the `d:\ERMS` folder to a GitHub repository (`.gitignore` excludes `.env`, `node_modules/`, `dist/`, and `uploads/`).

### Step 2: Deploy Backend on Render
1. Create a **MongoDB Atlas** database (free tier) and copy the connection string (`MONGO_URI`).
2. Create a **Cloudinary** account (recommended for production image uploads, because Render's local disk resets on restart).
3. On [Render](https://render.com) -> **New +** -> **Web Service** -> connect your GitHub repo:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add **Environment Variables** in Render:
   - `MONGO_URI` = your MongoDB Atlas URI
   - `JWT_SECRET` = strong random secret string
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = your Vercel frontend URL (you can set a temporary URL first, then update once Vercel deploys)
   - `CLOUDINARY_CLOUD_NAME` = your Cloudinary cloud name
   - `CLOUDINARY_API_KEY` = your Cloudinary API key
   - `CLOUDINARY_API_SECRET` = your Cloudinary API secret
5. Deploy and copy your Render backend URL (e.g. `https://erms-backend.onrender.com`).
6. Run `npm run seed` once (via Render Shell or locally pointing `MONGO_URI` to Atlas) to create the initial Admin user & categories.

### Step 3: Deploy Frontend on Vercel
1. On [Vercel](https://vercel.com) -> **Add New Project** -> import the same GitHub repo:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add **Environment Variables** in Vercel:
   - `VITE_API_URL` = `https://your-render-backend.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://your-render-backend.onrender.com`
3. Deploy! (`client/vercel.json` is already configured so React Router refresh works without 404).
4. Copy your final Vercel URL (e.g. `https://erms-app.vercel.app`) and update `CLIENT_URL` in Render (without trailing slash) so CORS + Socket.IO allow requests from Vercel.
