# AI Study & Learning Platform

A modern, production-ready, AI-powered study platform built with **Next.js 14**, **Express.js**, **PostgreSQL (`pgvector`)**, and **Retrieval-Augmented Generation (RAG)**.

---

## 🚀 Architecture Overview

- **Frontend**: Next.js 14+ (App Router), React 18, TypeScript, Tailwind CSS, Shadcn UI primitives, Recharts.
- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM, BullMQ for async queues, Zod validation.
- **Database**: PostgreSQL 16 with `pgvector` extension for storing and performing cosine similarity searches on embeddings.
- **AI Engine**: Modular adapter architecture supporting Google Gemini and OpenAI models.

---

## 📁 Repository Structure

```
AI-Study-Learning-Platform/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma         # Complete data model + pgvector definitions
│   ├── src/
│   │   ├── config/               # Zod-validated environment & Prisma client
│   │   ├── middleware/           # Centralized error handler & 404 handler
│   │   ├── routes/               # API route definitions (/health, /api)
│   │   ├── app.ts                # Express app setup (Helmet, CORS, rate-limiting)
│   │   └── server.ts             # Server entrypoint with graceful shutdown
│   ├── tests/
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── app/                  # Next.js App Router (layout, landing page)
│   │   ├── lib/                  # Utility helpers (cn)
│   │   └── services/             # Axios API client configured for backend
│   ├── tailwind.config.ts
│   └── tsconfig.json
├── docker-compose.yml             # PostgreSQL 16 + pgvector & Redis containers
├── .env.example                  # Environment configuration template
├── package.json                   # Root monorepo workspace scripts
└── README.md
```

---

## 🛠️ Getting Started (Windows PowerShell)

### 1. Prerequisites
- **Node.js**: v18+ (tested on Node.js v22.15+)
- **PostgreSQL**: PostgreSQL 16 with `pgvector` extension (via Docker or local install)
- **Redis**: For BullMQ background job queues (optional for Phase 1 health check)

### 2. Infrastructure Setup (Docker Compose)
If Docker is installed:
```powershell
docker compose up -d
```
This starts:
- PostgreSQL with `pgvector` on port `5432`
- Redis on port `6379`

### 3. Environment Variables
Copy `.env.example` to `backend/.env`:
```powershell
Copy-Item .env.example backend\.env
```

### 4. Running Database Migrations / Generating Client
```powershell
npm run db:generate
```

### 5. Running the Backend API
```powershell
npm run dev:backend
```
- API Base: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

### 6. Running the Frontend
In a new terminal:
```powershell
npm run dev:frontend
```
- Web Application: `http://localhost:3000`

### 7. Running Backend Tests
```powershell
npm run test:backend
```
