# WeakSpot

**Find the blind spot before the exam does.**

Built by **Team NEXOA** (T Vamshi Sai & Farheen Akhtar) — Amity University Chhattisgarh.

WeakSpot is a full-stack AI-powered educational platform that turns passive note rereading into calibrated recall. Students paste their own study notes, generate grounded quiz questions with Google Gemini, and tag every answer as **SURE** or **GUESSING**. WeakSpot analyzes both correctness and confidence in its signature 2x2 **Confidence Map** to uncover hidden blind spots and track mastery across repeated revision sessions.

## Key Features

- **Landing Page & Info Pages**: Complete responsive homepage, About Us (Team NEXOA), Privacy Policy (with AI notes-processing disclosure), and Terms & Conditions.
- **Authentication**: Account registration, login, logout, protected routes, password visibility toggle, `scrypt` salted password hashing, HMAC-SHA256 signed tokens, and secure HTTP-only cookies.
- **My Notes**: Create, edit, delete, view, search, and filter notes by subject and topic with live word counts and permanent persistence.
- **AI Question Generator**: Powered by Google Gemini (`@google/genai` Interactions API on the server). Generates MCQ, True/False, Short Answer, or Mixed questions strictly from the student's notes with JSON schema validation, sufficiency checks, and a clearly labeled fallback extractor if the AI service is unavailable.
- **Interactive Practice Runner**: Progress tracking, Previous/Next navigation, mandatory **SURE** vs. **GUESSING** confidence selector, immediate feedback, and complete session summaries.
- **Confidence Map (2x2 Matrix)**:
  - **You Know It** (Sure + Right — Green)
  - **Blind Spot** (Sure + Wrong — Red, auto-queued for revision)
  - **May Be Luck** (Guessing + Right — Yellow)
  - **Needs Revision** (Guessing + Wrong — Orange)
- **Blind Spot Tracker**: Tracks mistake count and consecutive correct streaks without erasing blind spots after a single lucky retry. Supports search, subject/topic filters, mark-as-reviewed, expandable attempt history, and priority revision drills.
- **Progress & Analytics**: 5 live Recharts visualizations powered strictly by real user attempts (Weekly Learning Activity, Accuracy Over Time, Confidence vs Correctness, Topic-wise Performance, Blind Spot Improvement).
- **Settings**: Profile updates, password change, persistent Dark/Light theme switching, logout, and permanent account/data deletion.

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
GEMINI_API_KEY=your_gemini_api_key
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/weakspot
SESSION_SECRET=your_long_random_session_secret
APP_URL=https://your-deployment-url
```

- **`GEMINI_API_KEY`**: Server-side Google Gemini API key (configured via Secrets in AI Studio or environment variables in Render/Railway). Never exposed to the browser.
- **`MONGODB_URI`**: Optional MongoDB Atlas connection string. WeakSpot uses full Mongoose schemas and indexes (`server/mongoModels.ts`). When unset, WeakSpot automatically persists all records to a durable local server-side database file (`data/weakspot-db.json`).
- **`SESSION_SECRET`**: Secret used to sign session tokens.

## Scripts

```bash
npm install     # Install dependencies
npm run dev     # Run full-stack Express + Vite server on port 3000
npm run lint    # TypeScript type check
npm run build   # Build frontend (dist/) and bundle server (server.js)
npm start       # Run production server (node server.js)
```

## API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Notes**: `GET /api/notes`, `POST /api/notes`, `GET /api/notes/:id`, `PUT /api/notes/:id`, `DELETE /api/notes/:id`, `GET /api/notes/:id/questions`
- **AI**: `POST /api/ai/generate-questions`, `POST /api/ai/evaluate-answer`
- **Practice**: `POST /api/practice/start`, `GET /api/practice/sessions/:id`, `POST /api/practice/submit`, `POST /api/practice/complete`, `GET /api/practice/history`
- **Blind Spots**: `GET /api/blindspots`, `PUT /api/blindspots/:id/reviewed`, `POST /api/blindspots/practice`
- **Analytics**: `GET /api/analytics/dashboard`, `GET /api/analytics/progress`, `GET /api/analytics/confidence-map`
- **Settings**: `PUT /api/users/profile`, `PUT /api/users/password`, `DELETE /api/users/account`

## Deployment

- **Full-Stack Node Hosting (Render / Railway / Cloud Run)**:
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Set `GEMINI_API_KEY`, `MONGODB_URI`, `SESSION_SECRET`, and `NODE_ENV=production`.
- **Database**: Create a free cluster in MongoDB Atlas, allow network access from your server, and paste the connection string into `MONGODB_URI`.
