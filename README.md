# FuelCab HR & Accountant Management Platform

A full-stack **HR Management** and **Accountant Management** platform built for **FuelCab**, powered by **React + TypeScript + Tailwind CSS**, **Node.js + Express + Prisma**, and **MySQL**.

## Architecture & Module Isolation
- `backend/src/modules/auth/` — JWT authentication & role-based module access (`ADMIN`, `HR`, `ACCOUNTANT`)
- `backend/src/modules/hr/` — Isolated HR APIs, Leave Types & Rules, Approvals, Balances, Holidays, and the **Last-Saturday-of-the-Month** Leave Summary Email Scheduler (`node-cron`)
- `backend/src/modules/accountant/` — Isolated Accountant APIs, Salary Structures, Monthly Payroll Engine, Coded HTML & PDF Payslip Generator, Expense Claims, Statutory Reports, and Payslip Emailer
- `frontend/src/modules/hr/` & `frontend/src/modules/accountant/` — Separate module shells, navigation sidebars, and views switched via the Header Module Toggle

## Seeded Login Accounts
- **Admin (HR + Accountant Toggle):** `admin@fuelcab.com` / `FuelCab@2026`
- **HR Lead Only:** `hr@fuelcab.com` / `HrFuelCab@2026`
- **Accountant Only:** `accounts@fuelcab.com` / `AccFuelCab@2026`

## Setup & Run Instructions

### 1. Configure MySQL
Ensure MySQL 8.0 is running and create the database:
```sql
CREATE DATABASE fuelcab_platform;
```
Copy `backend/.env.example` to `backend/.env` and update `DATABASE_URL` with your MySQL username and password:
```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/fuelcab_platform"
```
*(Optional)* Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` in `backend/.env` for live SMTP delivery. Without SMTP credentials, all emails are safely stored and inspectable in the in-app Email Outbox.

### 2. Backend Setup
```powershell
cd d:\mapsily-seo-audit\fuelcab-platform\backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```
Backend runs at `http://localhost:4000`.

### 3. Frontend Setup
```powershell
cd d:\mapsily-seo-audit\fuelcab-platform\frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.
