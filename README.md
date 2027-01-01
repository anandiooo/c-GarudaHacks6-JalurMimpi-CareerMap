# Jalur Mimpi

**Peta Impian di Ujung Jari** ("your dream map at your fingertips")

Jalur Mimpi helps students see how what they learn today connects to the career they want. Fill in your profile and interests, and the AI suggests careers and builds a step-by-step roadmap.

Built for Garuda Hacks 6.0.

## How it works

1. Sign up or log in.
2. Fill in your profile, skills, and interests.
3. Gemini suggests three careers that fit.
4. Pick one and get a roadmap to follow.
5. Ask questions and explore as you go.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS, Framer Motion |
| Backend | Flask |
| AI | Google Gemini |
| Auth and database | Supabase |

## Getting started

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY=
NEXT_PUBLIC_PEXELS_API_KEY=
GEMINI_API_KEY=
```

**Backend** (runs on port 5001)

```bash
pip install -r requirements.txt
cd backend
python app.py
```

Create `backend/.env`:

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

Keep the service role key on the server only. It bypasses Supabase's row-level security.
