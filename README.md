<div align="center">

# 🛡️ CyberSense AI
### AI-Based Cybercrime Complaint Analyzer & Threat Intelligence Platform

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-ML_API-000000?style=for-the-badge&logo=flask)](https://flask.palletsprojects.com)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-Random_Forest-F7931E?style=for-the-badge&logo=scikit-learn)](https://scikit-learn.org)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

> A full-stack platform for cybercrime complaint analysis, ML-powered network flow attack detection, threat intelligence lookup, report comparison, and role-based case management.

</div>

---

## ✨ Key Features

- 🤖 **ML Network Flow Attack Detection** — Random Forest classifier (`103` features) served via a Flask API (`port 5001`) supporting single-row and batch CSV predictions (up to `5,000` rows per request) with confidence scores
- 🔍 **Security Artifact Scanner** — Dedicated scanner workflow (`/scanner`) for analyzing suspicious flows and artifacts
- 📝 **Complaint Filing & Analysis** — Submit, analyze, track, and manage cybercrime complaints with a complaint centre (`/complaint-centre`, `/analyze`, `/tracker`, `/cases`)
- 🌐 **Threat Intelligence Lookup** — Authenticated IOC/threat lookup endpoint and UI (`/threat-intel`)
- 💬 **AI Assistant** — Interactive assistant page (`/assistant`) backed by `/api/chat/message`
- 📄 **Report Upload, Analysis & Comparison** — Upload and inspect security reports (`/analysis/:id`) and compare two reports side by side (`/compare/:id1/:id2`)
- 📊 **Analytics & Insights** — Interactive charts using Recharts and Chart.js with PDF/image export support (`jspdf`, `html2canvas`)
- 📚 **Cybersecurity Awareness** — Educational guidance on phishing, fraud, and safe digital practices (`/awareness`)
- 🛠️ **Admin Panel** — Dedicated role-protected admin layout (`/admin`) for dashboard metrics, case management, status updates, and user listings
- 🔐 **Authentication & Account Recovery** — Register, login, OAuth login endpoint, profile updates, and forgot/reset password flow with JWT and bcryptjs
- 🌗 **Dark / Light Theme** — Dynamic theme switching across the interface
- 📉 **Log Analyzer & Research Suite** — Standalone Python login log analyzer (`Cybersecurity_Log_Analyzer/`) plus ML evaluation scripts, models, and generated figures (`ml/`, `research_figures/`)

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Framer Motion, Axios, Lucide Icons |
| **Data Viz & Export** | Recharts, Chart.js, PapaParse, jsPDF, html2canvas, React Markdown |
| **Backend API** | Node.js, Express 5, Mongoose 9 |
| **Database** | MongoDB |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`, Morgan, Nodemailer |
| **ML Service** | Python 3.12, Flask 3.1, Flask-CORS, scikit-learn (Random Forest), NumPy, Joblib |
| **Deployment** | Vercel (`vercel.json` configured for `backend/server.js` and `frontend/dist`) |

---

## 📁 Project Structure

```text
cybersense/
├── frontend/                     # React + TypeScript + Vite SPA (port 5173)
│   ├── src/
│   │   ├── components/           # Reusable UI & layout components
│   │   ├── context/              # AuthContext, AppContext, ToastContext
│   │   ├── layouts/              # AuthLayout, DashboardLayout, AdminLayout, AdminRoute
│   │   ├── pages/                # Dashboard, Analyze, Scanner, ThreatIntel, Assistant,
│   │   │                         # ComplaintCentre, Tracker, Cases, Insights, Awareness,
│   │   │                         # Profile, Settings, Admin pages, Auth pages
│   │   ├── services/             # Axios API client (api.ts)
│   │   ├── App.tsx               # Route configuration
│   │   ├── index.css             # Global styles
│   │   └── main.tsx              # Entry point
│   ├── attack_test.csv           # Sample flow CSVs for testing
│   ├── mixed_test.csv
│   ├── test_flow.csv
│   └── vite.config.ts
├── backend/                      # Node.js + Express 5 REST API (port 5000)
│   ├── config/                   # MongoDB connection (db.js)
│   ├── controllers/              # auth, complaint, report, chat, threat, ml, admin
│   ├── middleware/               # JWT protect & role authorize middleware
│   ├── models/                   # User, Complaint Mongoose schemas
│   ├── routes/                   # Express route modules
│   ├── scripts/                  # Admin setup script (createAdmin.js)
│   └── server.js                 # App entry point (also exported for Vercel)
├── ml/                           # ML training, evaluation & Flask prediction API (port 5001)
│   ├── predict_api.py            # Flask inference server (103-feature Random Forest)
│   ├── cybersense_model_all.pkl  # Production Random Forest model
│   ├── cybersense_model.pkl      # Additional trained model artifacts
│   ├── cybersense_baseline_model.pkl
│   ├── research_figures/         # Generated evaluation charts
│   ├── research_outputs/         # Methodology docs & experiment logs
│   ├── scenario_pilot_data/      # Synthetic pilot datasets & review scripts
│   └── *.py / *.csv              # Training, validation & ablation scripts
├── Cybersecurity_Log_Analyzer/   # Standalone Python security log analysis tool
├── research_figures/             # Top-level generated evaluation plots
└── vercel.json                   # Vercel build & routing config
```

> **Note:** Large raw training datasets (`ml/dataset/`), local Python virtual environments (`venv/`, `ml/.venv/`), `.env` files, and backup files (`*.bak`) are excluded via `.gitignore`.

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- [Node.js](https://nodejs.org) v18+ (includes `npm`)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)
- [Python](https://www.python.org/downloads/) 3.12 (for the ML Prediction API)
- [Git](https://git-scm.com)

### 1. Clone the repository

```bash
git clone https://github.com/Preetam4062/-AI-Based-Cybercrime-Complaint-Analyzer-.git
cd -AI-Based-Cybercrime-Complaint-Analyzer-
```

### 2. Start the Backend API (Terminal 1)

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/cybersense
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=30d
```

Start the server:

```bash
npm run dev
```

✅ Backend running at `http://localhost:5000` (health check: `GET /api/health`)

*(Optional) Create an admin account:*

```bash
node scripts/createAdmin.js
```

### 3. Start the ML Prediction API (Terminal 2)

```bash
cd ml
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.\.venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source .venv/bin/activate`

Install dependencies and launch the server:

```bash
pip install flask flask-cors joblib numpy scikit-learn
python predict_api.py
```

✅ ML Prediction API running at `http://127.0.0.1:5001` (health check: `GET /health`)

### 4. Start the Frontend (Terminal 3)

```bash
cd frontend
npm install
npm run dev
```

✅ Frontend running at `http://localhost:5173`

> **Windows PowerShell tip:** If execution policy blocks `npm`, use `npm.cmd` instead.

---

## 🔌 API Endpoints

### Health
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | — | Backend status check |

### Auth (`/api/auth`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | — | Register a new user |
| `POST` | `/api/auth/login` | — | Login and receive JWT |
| `POST` | `/api/auth/oauth` | — | OAuth login |
| `GET` | `/api/auth/me` | JWT | Get current user |
| `PUT` | `/api/auth/updatedetails` | JWT | Update user profile |
| `POST` | `/api/auth/forgotpassword` | — | Request password reset |
| `PUT` | `/api/auth/resetpassword/:resettoken` | — | Reset password with token |

### Complaints (`/api/complaints`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/complaints` | JWT | Get user's complaints |
| `POST` | `/api/complaints` | JWT | Create a new complaint |
| `GET` | `/api/complaints/stats` | JWT | Get complaint statistics |
| `POST` | `/api/complaints/analyze` | JWT | Analyze a complaint |

### Reports (`/api/reports`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/reports/upload` | JWT | Upload a report |
| `GET` | `/api/reports/analyze/:id` | JWT | Analyze a report by ID |

### Chat & Threat Intel
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/chat/message` | JWT | Send a message to the AI assistant |
| `GET` | `/api/threats/lookup` | JWT | Lookup threat intelligence indicators |

### ML Prediction Proxy (`/api/ml`)
Proxies requests to the Flask ML service at `http://127.0.0.1:5001`:

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/ml/health` | — | Check Flask ML service & model status |
| `POST` | `/api/ml/predict` | — | Predict single flow or batch `{ "rows": [...] }` (max `5,000` rows) |

### Admin (`/api/admin`) — requires `role === "admin"`
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/admin/stats` | Admin JWT | Admin dashboard statistics |
| `GET` | `/api/admin/cases` | Admin JWT | List all cases |
| `GET` | `/api/admin/cases/:id` | Admin JWT | Get case details |
| `PATCH` | `/api/admin/cases/:id/status` | Admin JWT | Update case status |
| `GET` | `/api/admin/users` | Admin JWT | List registered users |

---

## 🔒 Security Features

- ✅ Passwords hashed with **bcryptjs** (salt rounds: `10`)
- ✅ **JWT authentication** (`JWT_EXPIRE` defaults to `30d`) with role-based admin guards
- ✅ **Helmet** HTTP security headers
- ✅ **Rate limiting** on `/api` (`100` requests per `15` minutes per IP)
- ✅ **CORS** enabled for cross-origin frontend requests
- ✅ Environment secrets (`backend/.env`, `.vercel/`) excluded from Git

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/AmazingFeature`
3. Commit your changes: `git commit -m "feat: Add AmazingFeature"`
4. Push to the branch: `git push origin feature/AmazingFeature`
5. Open a Pull Request

---

## 📞 Emergency Cybercrime Contacts (India)

- 📞 **National Cybercrime Helpline:** `1930`
- 🌐 **Online Portal:** [cybercrime.gov.in](https://cybercrime.gov.in)
- 🛡️ **CERT-In:** [cert-in.org.in](https://www.cert-in.org.in)

---

## 📄 License

This project is licensed under the MIT License.

---

<div align="center">
Built for a safer digital India 🇮🇳
</div>
