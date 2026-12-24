# 🤖 SmartResumeAI — AI-Powered Resume & ATS Analyzer

**SmartResumeAI** is a full-stack resume analysis application built with **React, Node.js, Express, MongoDB, Firebase Authentication, and Google Gemini**. Upload a resume, paste a job description, and get AI-generated feedback on role fit, ATS-oriented alignment, missing skills, and improvements.

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-REST_API-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Authentication-DD2C00?logo=firebase&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-Generative_AI-4285F4?logo=google&logoColor=white)

> **Disclaimer:** Scores are generated estimates from an AI model. They are not certified ATS results, hiring predictions, or guarantees of interview success.

## ✨ Features

### For candidates
- **AI resume–JD matching:** Upload a text-based PDF and compare it with a target job description.
- **Two scores:** Overall job-match score and ATS-oriented score, normalized to **0–100**.
- **Detailed feedback:** Summary, matched skills, missing skills, strengths, and actionable improvements.
- **AI Resume Coach:** Ask job-application and resume questions, optionally grounded in your latest analysis.
- **Analysis history:** Revisit previous scans and delete records you own.
- **Authentication:** Firebase Google sign-in and email/password sign-in with email verification and password reset.
- **Profile and dashboard:** Candidate workspace with scan results and account details.

### For administrators
- View registered users and analyzed resumes.
- See totals, average match score, average ATS score, and high-match count (**70+**).
- Review and manage evaluation records using admin-protected endpoints.

## 🧠 How it works

```text
          Candidate (React + Vite)
                    │
       Firebase authentication
                    │
          Resume PDF + Job Description
                    │
                    ▼
          Express REST API
                    │
       Verify Firebase ID token
                    │
          Multer memory upload
                    │
          pdf-parse text extraction
                    │
                    ▼
        Google Gemini API (JSON output)
                    │
       ┌────────────┼───────────────┐
       ▼            ▼               ▼
   Match/ATS     Skill gaps     Suggestions
    scores       & strengths   & summary
       └────────────┼───────────────┘
                    ▼
             MongoDB / Mongoose
                    │
                    ▼
         Dashboard + Scan History
                    │
                    ▼
       Optional contextual AI Coach
```

The backend sends extracted resume text (up to **4,000 characters**) and job-description text (up to **2,000 characters**) to Gemini, asks for structured JSON, validates the returned scores, and stores the resulting analysis. This is **LLM-based evaluation**, not a locally trained ATS classifier.

## 🛠️ Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, JavaScript, React Router, CSS Modules |
| UI | Material UI, MUI Icons |
| HTTP client | Axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | Firebase Authentication, Firebase Admin |
| AI | Google Gemini REST API |
| PDF uploads | Multer (in-memory), pdf-parse |
| Other | CORS, dotenv, Nodemon |
| Tests | Built-in Node.js test runner |

## 📂 Repository structure

> Folder names use the spelling found in the repository: **`Backened`** and **`Frontend`**.

```text
SmartResumeAI/
├── Backened/
│   ├── Controllers/
│   │   ├── resume.js
│   │   └── user.js
│   ├── Models/
│   │   ├── resume.js
│   │   └── user.js
│   ├── Routes/
│   │   ├── resume.js
│   │   └── user.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── adminOnly.js
│   ├── utils/
│   │   ├── ai.js
│   │   └── multer.js
│   ├── conn.js
│   ├── index.js
│   ├── resume.test.js
│   ├── .env.example
│   └── package.json
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── component/
│   │   │   ├── Admin/
│   │   │   ├── Dashboard/
│   │   │   ├── History/
│   │   │   ├── Login/
│   │   │   └── SideBar/
│   │   ├── utils/
│   │   │   ├── HOC/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── AuthProvider.jsx
│   │   │   ├── axios.js
│   │   │   └── firebase.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 🚀 Local installation

### Prerequisites

- A recent Node.js release supported by your installed dependencies (Vite 8 requires a modern Node.js version).
- npm and a running MongoDB deployment or MongoDB Atlas connection.
- A Firebase project with Authentication configured.
- A Google Gemini API key.

### 1. Clone

```bash
git clone https://github.com/bhupendrar1/SmartResumeAI.git
cd SmartResumeAI
```

### 2. Configure the backend

```bash
cd Backened
npm install
```

Copy `.env.example` to `.env` and configure:

```dotenv
PORT=4000
MONGO_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER/resume_screening
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
FIREBASE_PROJECT_ID=your_firebase_project_id
```

`GEMINI_MODEL` is configurable; the default in the code is `gemini-3.1-flash-lite`. Ensure the selected model is available to your API key. `FIREBASE_PROJECT_ID` defaults to `ai-resume-mern` in the backend when omitted.

Start the backend:

```bash
npm run dev
```

**Note:** The backend currently defines `npm run dev` and `npm test`; there is no `npm start` script.

### 3. Configure the frontend

In a separate terminal:

```bash
cd SmartResumeAI/Frontend
npm install
```

Create `.env` from `.env.example`:

```dotenv
VITE_API_BASE_URL=http://localhost:4000
```

Run:

```bash
npm run dev
```

Open **http://localhost:5173**.

The frontend currently contains Firebase client configuration in `Frontend/src/utils/firebase.jsx`. For your own Firebase project, update that configuration and set the matching backend `FIREBASE_PROJECT_ID`. Under Firebase Console → Authentication → Sign-in method, enable **Google** and/or **Email/Password**. Configure authorized domains and email verification appropriately.

### 4. Verify the API

```bash
curl http://localhost:4000/api/health
```

Example response:

```json
{ "status": "ok", "timestamp": "2026-01-01T00:00:00.000Z" }
```

The timestamp is generated dynamically by the server.

## 🔌 REST API reference

Except for the health check, endpoints require an appropriate **Firebase ID token** as a Bearer token (or a local demo token when explicitly enabled).

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Server health |
| POST | `/api/user/register` | Verified identity | Create/sync MongoDB user profile |
| POST | `/api/user/` | Verified identity | Alias for profile registration/sync |
| GET | `/api/user/` | Admin | List users |
| POST | `/api/resume/addResume` | User | Upload PDF and analyze |
| GET | `/api/resume/get/me` | User | Retrieve own analysis history |
| GET | `/api/resume/get/:user` | User | Retrieve own history by ID or email |
| GET | `/api/resume/get` | Admin | List analyses and aggregate statistics |
| DELETE | `/api/resume/:id` | Owner or admin | Delete analysis |
| POST | `/api/resume/chat` | User | Ask the AI resume coach |

### Example: analyze a resume

Send a `multipart/form-data` request with field names **`resume`** and **`job_desc`**:

```bash
curl -X POST http://localhost:4000/api/resume/addResume \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -F "resume=@resume.pdf" \
  -F "job_desc=Looking for a React and Node.js developer with REST API experience."
```

A successful response uses HTTP `200` and contains an analysis document under `data`, including:

```json
{
  "message": "Your Analysis is ready",
  "data": {
    "score": 82,
    "atsScore": 78,
    "feedback": "Example AI-generated candidate-fit summary.",
    "skillsMatched": ["React", "Node.js"],
    "skillsMissing": ["Testing"],
    "strengths": ["Full-stack experience"],
    "improvements": ["Add measurable project outcomes"]
  }
}
```

*The above values are illustrative, not a benchmark result.*

### Example: AI resume coach

```http
POST /api/resume/chat
Authorization: Bearer YOUR_FIREBASE_ID_TOKEN
Content-Type: application/json

{
  "message": "How can I improve my missing skills section?",
  "scanId": "YOUR_OWN_SCAN_OBJECT_ID",
  "history": []
}
```

The optional `scanId` must refer to an analysis owned by the authenticated user. The endpoint returns a `reply` string. Chat requests have input-length and conversation-history limits.

## 📄 PDF validation and analysis

- Accepts **PDF only** (both MIME type and `.pdf` extension checked).
- Maximum upload size: **5 MB**.
- Uses Multer **memory storage** and `pdf-parse` for text extraction.
- Rejects damaged, password-protected, or unreadable PDFs and PDFs with insufficient extracted text.
- Requires a job description (backend minimum **10 characters**; dashboard currently requires **15**).
- Produces a match score, ATS score, summary, matched/missing skills, strengths, and improvements.
- Scores are clamped to the range `0–100` before saving.
- History is stored in MongoDB; the original uploaded PDF is not persisted by this upload controller.

Because text extraction depends on the embedded PDF text, **image-only/scanned resumes may not work** without OCR.

## 🔐 Authentication and access control

- Firebase Authentication provides Google sign-in, email/password registration, verification links, and password reset.
- The backend validates Firebase ID tokens and requires a verified email.
- Users are synced into MongoDB after authenticated registration/login.
- Personal history requests are restricted to the authenticated user's identity.
- Resume deletion checks record ownership or the admin role.
- Admin routes enforce a stored `admin` role.

### Optional local demo mode — unsafe for real data

For an isolated development demonstration only, you may set:

```dotenv
# Backened/.env
ENABLE_DEMO=true
NODE_ENV=development
```

```dotenv
# Frontend/.env
VITE_ENABLE_DEMO=true
```

Restart both processes. These flags enable **candidate and admin demo accounts** without normal Firebase token verification. **Anyone who can access a demo-enabled server can obtain admin access to its records.** Use disposable data, never expose this mode publicly, and do not enable it in production. Backend demo tokens are rejected when `NODE_ENV=production`.

## 🧪 Testing and build

Backend automated tests (mocked Gemini responses and selected database interactions):

```bash
cd Backened
npm test
```

Tests cover identity enforcement, history isolation, analysis response parsing, coach context access, and Gemini quota/rate-limit handling.

Frontend build and lint:

```bash
cd Frontend
npm run build
npm run lint
```

These commands are available in `package.json`; passing test/build status is not claimed here.

## ⚠️ Known limitations and security notes

- **AI-generated scores are subjective estimates**, not a standardized ATS measurement.
- Resume and JD input are truncated in the model prompt; very long documents are not evaluated in full.
- Gemini request failures and quota limits can prevent analyses or chat. The API distinguishes monthly quota exhaustion and temporary rate limits.
- Server CORS currently permits origins not on its allowlist; **tighten origin checks before production deployment**.
- Client auth state persists in browser localStorage. Consider a production-grade token/session strategy and authorization review.
- Keep Firebase service credentials, MongoDB credentials, and Gemini API keys out of Git. Firebase *client* configuration is public by design, but security rules and authorized domains still matter.
- Do not use real candidate resumes without appropriate permission, privacy disclosures, retention policies, and access controls.

## 🛣️ Roadmap

- Rich PDF reports and export
- Structured resume suggestions and revision tracking
- Improved rubric-based scoring and evaluation consistency
- Expanded integration tests and CI/CD
- Stronger production CORS/security configuration
- More granular analytics and job recommendations
- Scalable background processing and AI request monitoring

## 👨‍💻 Author

**Bhupendra Singh** — Full-Stack / MERN Developer  
[GitHub: @bhupendrar1](https://github.com/bhupendrar1)

---

⭐ If this project helps, consider giving **SmartResumeAI** a star.
