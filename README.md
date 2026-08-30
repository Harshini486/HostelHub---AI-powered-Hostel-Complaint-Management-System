# HostelHub — AI-Powered Hostel Complaint Management System

Smart hostel complaint management from report to resolution.

## Overview

HostelHub is a full-stack web application that lets students submit hostel complaints and have them automatically classified, prioritized, and routed to the correct department — all powered by real machine learning (TF-IDF + Linear SVM, Naive Bayes, and Logistic Regression). Admins get a dashboard with live analytics, complaint management, and "most repeated problems" powered by real PostgreSQL aggregation.

## Architecture

| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript + Tailwind CSS + Recharts |
| Backend API | Supabase Edge Functions (Deno/TypeScript) |
| Database | PostgreSQL (Supabase) |
| ML Engine | TF-IDF + Linear SVM / Naive Bayes / Logistic Regression (implemented in TypeScript) |
| Auth | Supabase Auth (email/password, secure password hashing) |

### Why not Python/FastAPI?

This environment runs Vite + React + Supabase (edge functions are Deno/TypeScript, not Python). The entire ML pipeline — text cleaning, TF-IDF vectorization, three classifiers (Naive Bayes, Logistic Regression, Linear SVM), model comparison with Accuracy/Precision/Recall/F1, best-model selection, and TF-IDF cosine-similarity duplicate detection — is implemented from scratch in TypeScript inside the edge function. This is genuine ML, not mock data.

## Core Workflow

```
Student Register → Login → Submit Complaint → AI Analysis
  → Text Cleaning → TF-IDF + ML Classification → Category
  → Priority Assignment (transparent rules)
  → Duplicate Detection (TF-IDF cosine similarity)
  → Department Assignment
  → Save to PostgreSQL
  → Student Tracking (Pending → In Progress → Resolved)
  → Admin Login → View All → Identify Most Repeated Problems
  → Update Status → Student sees updated status
```

## AI Features

- **Classification** into 10 categories: Electrical, Water, Wi-Fi, Plumbing, Cleaning, Food, Maintenance, Security, Furniture, Other
- **TF-IDF + Linear SVM** as the primary classifier
- **Model comparison**: Naive Bayes, Logistic Regression, and Linear SVM are all trained and evaluated with Accuracy, Precision, Recall, and F1-score on an 80/20 train-test split
- **Best model selection**: The model with the highest F1-score is selected and retrained on the full dataset
- **Duplicate detection**: TF-IDF cosine similarity compares new complaints against existing ones; a similarity score is shown without rejecting the complaint
- **Priority assignment**: Transparent keyword-based rules assign Low, Medium, High, or Critical priority
- **Department routing**: Each category maps to a specific department automatically

## Database Schema

### Tables

- **students** — student profiles (full_name, email, hostel_block, room_no) linked to auth.users
- **staff** — admin/staff profiles (full_name, email, role) linked to auth.users
- **complaints** — complaint records with AI analysis fields (category, priority, department, status, duplicate_of_id, similarity_score, ai_summary)
- **complaint_history** — append-only status change timeline (from_status, to_status, note, changed_by)

### Security (Row Level Security)

- Students can only access their own complaints (enforced via RLS through the students table)
- Admins (staff) can access all complaints
- Students can never read another student's complaints
- Status updates are restricted to staff via a SECURITY DEFINER function `append_complaint_history`
- Passwords are hashed by Supabase Auth (never stored in plaintext)

## API Endpoints

All endpoints are served by the `hostelhub-api` edge function.

### Authentication
- `POST /auth/register-student` — Register a new student
- `POST /auth/login` — Login (student or admin)

### Complaints
- `POST /analyze` — Analyze a complaint without saving (AI preview)
- `GET /complaints` — List complaints (students see own, admins see all; supports filters)
- `POST /complaints` — Create a complaint (AI analysis + save)
- `GET /complaints/:id` — Get complaint details
- `GET /complaints/:id/history` — Get status history timeline
- `POST /complaints/:id/status` — Update status (admin only)

### Dashboards & Analytics
- `GET /student/dashboard` — Student dashboard stats
- `GET /admin/dashboard` — Admin dashboard stats
- `GET /admin/analytics` — Analytics data (by category, priority, status, block, over time)
- `GET /admin/repeated-problems` — Most repeated problems (real PostgreSQL aggregation)

## Getting Started

The dev server runs automatically. Dependencies are already installed.

1. Visit the landing page at `/`
2. Register as a student (or log in as an administrator)
3. Submit a complaint and watch the AI analyze it
4. Log in as admin to manage complaints and view analytics

## Tech Stack Details

- **React 18** with TypeScript
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Recharts** for analytics charts
- **Lucide React** for icons
- **Supabase** for database, auth, and edge functions
- **Vite** for build tooling

## Project Structure

```
src/
├── components/         # Shared UI components
│   ├── AppLayout.tsx   # Sidebar + mobile nav layout
│   ├── ProtectedRoute.tsx
│   └── ui.tsx          # Badges, cards, spinner, empty state
├── lib/
│   ├── api.ts          # API client (calls edge functions)
│   ├── auth.tsx        # Auth context provider
│   ├── supabase.ts     # Supabase client
│   ├── types.ts        # TypeScript types
│   └── utils.ts        # Constants, colors, formatters
├── pages/
│   ├── LandingPage.tsx
│   ├── AuthPages.tsx   # Student + Admin login/register
│   ├── StudentDashboard.tsx
│   ├── SubmitComplaint.tsx
│   ├── MyComplaints.tsx
│   ├── ComplaintDetail.tsx  # Shared (student + admin views)
│   ├── AdminDashboard.tsx
│   ├── ComplaintManagement.tsx
│   └── Analytics.tsx
└── App.tsx             # Router

supabase/
├── config.toml
├── functions/
│   └── hostelhub-api/
│       └── index.ts     # Full backend: API + ML engine
└── migrations/
    ├── ...hostelhub_schema.sql
    └── ...hostelhub_repeated_problems.sql
```
