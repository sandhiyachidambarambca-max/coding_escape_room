# EscapeOps CRM — Internship Management CRM (Coding Escape Room Module)

A full-stack **Internship Management CRM** focused on the **Coding Escape Room** evaluation module, built with **React (Vite)**, **PHP 8 REST API**, and **MySQL**.

## Project Structure

- `backend/sql/schema.sql` — MySQL schema (`internship_crm`) and realistic seed data (8 interns, 4 escape rooms, 12 stages, attempts, and submission logs).
- `backend/config/database.php` — PDO MySQL connection + `bootstrapFromSql()` initializer.
- `backend/controllers/` — REST controllers (`DashboardController`, `InternController`, `RoomController`, `AttemptController`).
- `backend/index.php` — PHP REST API router (`/api/health`, `/api/setup`, `/api/dashboard`, `/api/interns`, `/api/rooms`, `/api/attempts`).
- `frontend/` — React + Vite CRM UI (`CRM Overview`, `Escape Room Arena`, `Attempt Pipeline`, `Rooms & Puzzles`, `Intern Directory`).

## Quick Start (Windows + XAMPP)

1. **Start MySQL** in XAMPP Control Panel (or MySQL service on `127.0.0.1:3306`).
2. **Import MySQL schema** (or click **Initialize MySQL Schema & Seed** inside the UI):
   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root < "backend\sql\schema.sql"
   ```
3. **Start PHP REST API server** (port `8000`):
   ```powershell
   cd backend
   C:\xampp\php\php.exe -S 127.0.0.1:8000 index.php
   ```
4. **Start React Vite frontend** (port `5174`):
   ```powershell
   cd frontend
   npm run dev
   ```
5. Open `http://localhost:5174` in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.
