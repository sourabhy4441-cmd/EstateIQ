# EstateIQ – Real Estate Investment Advisor

[![Backend Tests](https://img.shields.io/badge/pytest-57%20passed%20(100%25)-emerald?style=flat-square&logo=pytest)](file:///C:/Users/acer/Downloads/RealEstate_Invesment_Advisor/backend/tests)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5.29-black?style=flat-square&logo=next.js)](file:///C:/Users/acer/Downloads/RealEstate_Invesment_Advisor/frontend)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi)](file:///C:/Users/acer/Downloads/RealEstate_Invesment_Advisor/backend)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6?style=flat-square&logo=typescript)](file:///C:/Users/acer/Downloads/RealEstate_Invesment_Advisor/frontend)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0+-38B2AC?style=flat-square&logo=tailwind-css)](file:///C:/Users/acer/Downloads/RealEstate_Invesment_Advisor/frontend)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker)](file:///C:/Users/acer/Downloads/RealEstate_Invesment_Advisor/docker-compose.yml)

EstateIQ is an institutional-grade, full-stack real estate investment advisory platform designed to eliminate financial ambiguity from property acquisitions. It pairs a high-performance quantitative calculation engine with grounded artificial intelligence (Google Gemini / OpenAI / Deterministic Rule-Based Fallback) to deliver yield analysis, multi-year wealth compounding projections, comparative matrices, and automated PDF investor prospectuses.

---

## 1. System Architecture

```mermaid
graph TD
    Client["Client Web Browser (Next.js 15 / React 19)"]
    
    subgraph Frontend ["Frontend App Router (Port 3000)"]
        Dashboard["/dashboard (Portfolio KPIs)"]
        Properties["/properties (Listing, CRUD, Search, Filter)"]
        Analytics["/analytics (Yield, Cap Rate, 10-Yr Compounding)"]
        Advisor["/advisor (AI Audit, Score, Assistant Chat)"]
        Compare["/compare (Side-by-Side 2-5 Asset Matrix)"]
        Favorites["/favorites (Bookmarked Deals & Notes)"]
        Reports["/reports/[id] (Printable Prospectus & PDF Export)"]
    end

    subgraph Security ["Security & Networking Layer"]
        CORS["Configurable Strict CORS Middleware"]
        Headers["Security Headers (NoSniff, Deny Frame, XSS)"]
        RateLimit["InMemory Sliding-Window Rate Limiter"]
        JWTAuth["OAuth2 Bearer JWT Token Validation"]
    end

    subgraph Backend ["FastAPI Backend (Port 8000)"]
        AuthRouter["/api/auth (Register, Login, Me)"]
        PropRouter["/api/properties (Ownership-Enforced CRUD)"]
        CalcRouter["/api/analyses (Financial Engine & Scenarios)"]
        AIRouter["/api/ai (Evaluation, Compare, Q&A Assistant)"]
        FavRouter["/api/favorites (Bookmark & Notes Management)"]
        ReportRouter["/api/reports (ReportLab PDF Generation & Data)"]
        HealthRouter["/api/health (Service & Database Health)"]
    end

    subgraph CoreServices ["Backend Core Services"]
        CalcEngine["Calculator Engine (EMI, Yield, NOI, Cash-on-Cash)"]
        AIService["AI Service (Gemini 1.5 Flash / OpenAI / Rule-Based)"]
        PDFGen["ReportLab PDF Engine (In-Memory Binary Generator)"]
    end

    subgraph Database ["Data Tier (Port 5432)"]
        PostgreSQL[("PostgreSQL 16 / SQLite Dev Engine")]
    end

    Client --> Frontend
    Frontend --> Security
    Security --> Backend
    Backend --> CoreServices
    Backend --> Database
```

---

## 2. Technology Stack

### Frontend
- **Framework:** Next.js 15 (App Router, Server & Client Components)
- **Language:** TypeScript 5+ (Strict Type Checking)
- **Styling:** Tailwind CSS 4, Responsive Breakpoints, Custom Print Stylesheets (`@media print`)
- **Icons:** Lucide React
- **API Communication:** Unified `apiFetch` wrapper with dynamic `NEXT_PUBLIC_API_URL`, automatic Bearer JWT injection, unified error parsing, and 401 redirect handling.

### Backend
- **Framework:** FastAPI (High-performance ASGI, Python 3.12)
- **Data Access:** SQLAlchemy 2.0 ORM with relational cascades, indexed foreign keys, and parameterized queries.
- **Data Validation:** Pydantic 2 with strict schemas and input sanitization.
- **Authentication:** OAuth2 Password Flow with Passlib/Bcrypt password hashing and PyJWT tokens.
- **Reporting Engine:** ReportLab 4.x (generates binary PDF prospectuses directly in-memory).
- **AI Integrations:** Google Generative AI (Gemini 1.5 Flash), OpenAI SDK, and fully deterministic algorithmic fallback.

### Database & Infrastructure
- **Production Database:** PostgreSQL 16
- **Local Dev / Testing Database:** PostgreSQL or Isolated SQLite In-Memory Static Pool
- **Containerization:** Multi-stage Dockerfiles (`backend/Dockerfile`, `frontend/Dockerfile`) orchestrated via `docker-compose.yml`.

---

## 3. Core Functional Modules

1. **Portfolio Dashboard (`/dashboard`)**:
   - Total properties, aggregate capital deployed, expected annual gross rental income, and portfolio gross yield.
   - Quick launchpad to AI Advisor, Analytics Engine, Compare, Favorites, and New Property registration.
2. **Property Management (`/properties`)**:
   - Search by title or city; filter by Apartment, Villa, Independent House, Plot, or Commercial.
   - Sort by newest, price (asc/desc), rent (asc/desc), or square footage.
   - In-place Edit and Delete modals with foreign key cascade protection.
3. **Quantitative Analytics Engine (`/analytics`)**:
   - On-the-fly and persistent investment calculations:
     - Gross Rental Yield: $\text{Annual Rent} / \text{Purchase Price} \times 100$
     - Net Operating Income (NOI): $\text{Annual Rent} - \text{Annual Operating Expenses}$
     - Net Rental Yield: $\text{Annual NOI} / \text{Purchase Price} \times 100$
     - Capitalization Rate: $\text{Annual NOI} / \text{Market Value} \times 100$
     - Monthly EMI & Total Interest: Exact reducing-balance amortization formulas.
     - Monthly & Annual Cash Flow: $\text{NOI} - \text{Debt Service}$.
     - Cash-on-Cash Return: $\text{Annual Net Cash Flow} / \text{Total Cash Invested} \times 100$.
   - Multi-year wealth compounding table (Years 1, 3, 5, 10) incorporating custom property appreciation, rent inflation, and expense escalations.
4. **AI Investment Advisor (`/advisor`)**:
   - Computes an **Attractiveness Score (0–100)** and categorical verdict (**Potentially Attractive**, **Requires Further Investigation**, **Financially Risky**, **Not Attractive**).
   - Identifies structural strengths, cash flow weaknesses, rental yield compression, and critical downside risks.
   - Context-grounded portfolio Q&A assistant to answer questions specific to user properties.
5. **Multi-Property Comparison Matrix (`/compare`)**:
   - Compare 2 to 5 portfolio properties side by side.
   - Highlights leading metrics (lowest purchase price, highest gross yield, highest net yield, best cash flow).
   - Explains trade-offs between cash-flow assets and capital-growth assets.
6. **Publication-Grade Reports & PDFs (`/reports/[id]`)**:
   - Client-side printable layout styled for high-resolution document export.
   - Server-side binary PDF stream generated via ReportLab with complete asset breakdown, financing schedule, projection tables, and compliance disclaimers.
7. **Favorites & Deals Bookmarking (`/favorites`)**:
   - One-click heart toggle on property cards with optimistic UI updates.
   - Notes management for recording inspection insights, tenant demand checks, and broker quotes.

---

## 4. Repository Structure

```text
RealEstate_Invesment_Advisor/
├── .env.example                       # Root global environment template
├── docker-compose.yml                 # Multi-service container orchestration
├── README.md                          # Project documentation and architecture
├── backend/
│   ├── Dockerfile                     # Production Python 3.12 container
│   ├── requirements.txt               # Locked production dependencies
│   ├── pytest.ini                     # Pytest configuration (pythonpath = .)
│   ├── .env.example                   # Backend environment template
│   ├── app/
│   │   ├── main.py                    # FastAPI application, CORS, lifespan, security headers
│   │   ├── database.py                # SQLAlchemy engine & session factory
│   │   ├── models/                    # SQLAlchemy ORM models
│   │   │   ├── user.py                # User model & relationships
│   │   │   ├── property.py            # Property model (indexed owner_id)
│   │   │   ├── analysis.py            # Financial analysis records
│   │   │   ├── ai.py                  # AI evaluations, comparisons, chat messages
│   │   │   └── favorite.py            # Unique user-property bookmarks & notes
│   │   ├── schemas/                   # Pydantic request/response schemas
│   │   │   ├── user.py, property.py, analysis.py, ai.py, favorite.py, report.py
│   │   ├── core/
│   │   │   ├── config.py              # Pydantic BaseSettings
│   │   │   ├── security.py            # Password hashing & JWT generation
│   │   │   ├── limiter.py             # InMemory sliding-window rate limiter
│   │   │   ├── calculator.py          # Pure financial formulas & amortization
│   │   │   ├── ai_service.py          # Unified AI orchestration (Gemini/OpenAI/Rules)
│   │   │   └── pdf_generator.py       # ReportLab in-memory binary PDF generator
│   │   └── api/routes/
│   │       ├── health.py              # /api/health & /api/health/db
│   │       ├── auth.py                # /api/auth (register, login, me)
│   │       ├── property.py            # /api/properties (CRUD)
│   │       ├── analysis.py            # /api/analyses (calculate, save, list, delete)
│   │       ├── ai.py                  # /api/ai (evaluate, compare, chat, status)
│   │       ├── favorite.py            # /api/favorites (add, list, check, delete)
│   │       └── report.py              # /api/reports (data, pdf stream)
│   └── tests/                         # Automated pytest suite (57 tests)
│       ├── conftest.py                # Isolated in-memory SQLite fixtures
│       ├── test_auth.py               # User registration, login, token tests
│       ├── test_properties.py         # Property CRUD and unauthorized rejection
│       ├── test_calculator.py         # Financial formula and amortization math tests
│       ├── test_analyses.py           # Analysis persistence and owner validation
│       ├── test_ai.py                 # AI evaluation, comparison, chat, and mock tests
│       ├── test_advanced.py           # Favorites and PDF generation tests
│       ├── test_security.py           # Security headers, rate limiting, SQL injection defense
│       └── test_integration_workflow.py # Full 14-step end-to-end user journey
└── frontend/
    ├── Dockerfile                     # Production Next.js 15 container
    ├── package.json                   # Dependencies and npm scripts
    ├── tsconfig.json                  # Strict TypeScript configuration
    ├── .env.local.example             # Frontend environment template
    ├── lib/
    │   └── api.ts                     # apiFetch HTTP utility with Bearer auth
    └── app/
        ├── layout.tsx                 # Root layout & typography
        ├── page.tsx                   # Homepage & feature breakdown
        ├── login/page.tsx             # User authentication
        ├── register/page.tsx          # Account registration
        ├── dashboard/page.tsx         # Portfolio KPI overview
        ├── profile/page.tsx           # User settings & security
        ├── properties/
        │   ├── page.tsx               # Properties directory with search/filters/favorite
        │   └── new/page.tsx           # Add investment property form
        ├── analytics/page.tsx         # Comprehensive financial calculator & 10-yr projections
        ├── advisor/page.tsx           # AI investment evaluation & assistant chat
        ├── compare/page.tsx           # Multi-property comparative matrix
        ├── favorites/page.tsx         # Saved bookmarks with notes & PDF quick export
        ├── reports/[id]/page.tsx      # Printable investment prospectus
        └── components/
            └── navbar.tsx             # Responsive global navigation
```

---

## 5. Environment Configuration

### Root / Production `.env`
```ini
APP_ENV=production
POSTGRES_DB=real_estate_advisor
POSTGRES_USER=rea_user
POSTGRES_PASSWORD=replace_with_strong_password
DATABASE_URL=postgresql://rea_user:replace_with_strong_password@db:5432/real_estate_advisor

SECRET_KEY=replace_with_a_64_character_hex_random_secret_key
ACCESS_TOKEN_EXPIRE_MINUTES=60

FRONTEND_ORIGIN=http://localhost:3000
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
NEXT_PUBLIC_API_URL=http://localhost:8000

# Optional AI Providers (System gracefully falls back to Deterministic Financial Advisor if empty)
GEMINI_API_KEY=
OPENAI_API_KEY=
AI_PROVIDER=auto
```

### Frontend `.env.local`
```ini
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 6. Installation & Local Development Walkthrough

### Option A: Docker Compose (Recommended)
Launch the complete stack (PostgreSQL, FastAPI, Next.js) in a single command:
```powershell
# From project root
docker compose up --build -d
```
- Frontend: `http://localhost:3000`
- Backend API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

---

### Option B: Local Setup (PowerShell / Windows)

#### 1. Start Database
```powershell
docker compose up -d db
```

#### 2. Start Backend
```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env

# Run FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

#### 3. Start Frontend
```powershell
cd frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

---

## 7. Testing & Quality Verification

EstateIQ enforces rigorous automated verification across the entire stack.

### Run Backend Tests (57 Tests)
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pytest -v
```
**Test Coverage Includes:**
- **Authentication & Security:** Registration, duplicate email rejection, invalid passwords, token expiration, security headers, rate limiting unit verification, SQL injection parameterization.
- **Strict User Isolation:** Cross-user property access, cross-user analysis deletion, cross-user report downloads, cross-user favoriting (all verified to return 404/403).
- **Financial Calculation Engine:** Precise mortgage EMI calculation, zero-interest edge cases, capitalization rates, cash-on-cash return, 10-year compounding projections.
- **AI Service:** Rule-based ground truth calculation, LLM client mocking, multi-property comparison ranking, portfolio Q&A.
- **Reporting & Downloads:** ReportLab binary stream generation (`%PDF`), schema validation.
- **Integration Workflow:** Complete 14-step automated end-to-end user lifecycle.

### Run Frontend Lint & Build
```powershell
cd frontend
npm run lint
npm run build
```
- **Lint:** 0 errors, 0 warnings.
- **Build:** Compiles all 14 static and dynamic routes cleanly.

---

## 8. Database Management & Backup Guidance

### Schema Upgrades
EstateIQ models utilize SQLAlchemy with non-destructive schema migrations. The backend lifespan automatically runs safe column checks on startup without resetting or dropping user data.

### PostgreSQL Backup
```powershell
# Take an encrypted / compressed database dump
docker exec -t estateiq-db pg_dump -U rea_user -d real_estate_advisor -F c -b -v -f /tmp/estateiq_backup.dump
docker cp estateiq-db:/tmp/estateiq_backup.dump ./estateiq_backup.dump
```

### PostgreSQL Restore
```powershell
docker cp ./estateiq_backup.dump estateiq-db:/tmp/estateiq_backup.dump
docker exec -i estateiq-db pg_restore -U rea_user -d real_estate_advisor -v /tmp/estateiq_backup.dump
```

---

## 9. Security Architecture

1. **Authentication:** Bearer token authentication with SHA-256 JWT signatures and configurable expiration (`ACCESS_TOKEN_EXPIRE_MINUTES`). Passwords hashed with Bcrypt.
2. **Access Control:** Every database read, update, delete, evaluation, report, and bookmark endpoint checks `Property.owner_id == current_user.id`.
3. **Rate Limiting:** `InMemoryRateLimiter` sliding-window middleware protects `/api/auth/register`, `/api/auth/login` (20 req/min) and `/api/ai/*` (15 req/min).
4. **SQL Injection Defense:** Strict ORM parameterization with zero raw string interpolation.
5. **CORS Hardening:** Configurable origins (`FRONTEND_ORIGIN`), never wildcarded with credentials.
6. **Security Headers:** Enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, and `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 10. API Reference

| Category | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **System** | `GET` | `/` | Service meta & operational status |
| | `GET` | `/api/health` | Service uptime health check |
| | `GET` | `/api/health/db` | Database connectivity verification |
| **Auth** | `POST` | `/api/auth/register` | Register new user account (rate limited) |
| | `POST` | `/api/auth/login` | Authenticate & retrieve JWT token (rate limited) |
| | `GET` | `/api/auth/me` | Fetch authenticated user profile |
| **Properties** | `GET` | `/api/properties/` | List current user's properties |
| | `POST` | `/api/properties/` | Add new real estate asset |
| | `GET` | `/api/properties/{id}` | Retrieve property details (owner verified) |
| | `PUT` | `/api/properties/{id}` | Update property details (owner verified) |
| | `DELETE` | `/api/properties/{id}` | Delete property with cascading cleanup |
| **Analytics** | `POST` | `/api/analyses/calculate` | Compute on-the-fly financial metrics & scenarios |
| | `POST` | `/api/analyses/` | Save investment analysis to property |
| | `GET` | `/api/analyses/property/{id}` | Retrieve analysis history for property |
| | `DELETE` | `/api/analyses/{id}` | Delete specific analysis record |
| **AI Advisor** | `GET` | `/api/ai/status` | Active AI provider configuration |
| | `POST` | `/api/ai/evaluate` | Generate comprehensive AI audit & deal score |
| | `POST` | `/api/ai/compare` | Multi-property comparative evaluation |
| | `POST` | `/api/ai/chat` | Portfolio-grounded investment Q&A assistant |
| **Favorites** | `GET` | `/api/favorites/` | List user's bookmarked properties & notes |
| | `POST` | `/api/favorites/` | Add property to favorites |
| | `DELETE` | `/api/favorites/{property_id}` | Remove property from favorites |
| | `GET` | `/api/favorites/check/{property_id}` | Check favorited state |
| **Reports** | `GET` | `/api/reports/{id}/data` | Complete report dataset (metrics, projections, AI) |
| | `GET` | `/api/reports/{id}/pdf` | Stream binary ReportLab PDF prospectus |

---

## 11. Disclaimer & Legal Notice

EstateIQ is a financial modeling and artificial intelligence decision-support platform built for informational and analytical purposes only. Quantitative calculations (including rental yields, capitalization rates, cash flows, and 10-year wealth projections) and AI assessments are computed from mathematical formulas and user-provided inputs. They do not constitute certified property appraisals, guaranteed returns, or licensed financial, legal, tax, or architectural counsel. Investors must perform independent on-site due diligence, structural engineering inspections, and consult certified financial planners and legal counsel prior to committing capital.

---

**EstateIQ © 2026. Production Ready v1.0.0.**
