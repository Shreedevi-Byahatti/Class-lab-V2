# ClassLab — A Mini-GitHub Project Platform for Students

A generic creator workspace where students do real coding projects supported by AI tools. Think Replit + Canva + Higgsfield, but designed as a 40-min live class for Grade 9-12.

- **Top nav tools:** ➕ Image · 🎬 Video · 🎨 Design · 💻 Code · 📁 Upload · 📚 Library · 📝 Whiteboard · Portfolio
- **Workspace:** Assets folder (inputs) + Output folder (things student MAKES) + multi-language IDE + Console
- **Right sidebar (collapsible):** lesson journey + per-step timer + per-step instructions + progressive hints
- **AI assists:** ✨ "Write prompt with AI" in image modal · ✨ "Generate code with AI" in IDE · ✨ "Explain error" in console · 💬 chatbot sidebar
- **Library:** every asset ever made, cross-project, reusable
- **Portfolio:** every completed project, with public share URL

Ships with one example project: **Superhero Comic Book** (40 min) — uses AI image generation + Python (PIL) + Mini-Canva cover design + PDF assembly.

## Stack

- **Client**: React 19 + Vite + React Router 7 + Zustand + Tailwind + CodeMirror 6 + Pyodide (in-browser Python) + react-konva (Mini-Canva)
- **Server**: Express (TypeScript) deployed as Vercel Functions
- **Auth + DB + Storage**: Supabase (anon client-side, service role server-side)
- **AI**: fal.ai (images via nano-banana-2, videos via Kling/Veo/Minimax/WAN), OpenAI (gpt-image-1, gpt-4o for analysis), Anthropic (Claude Haiku for AI assists)

## One-time setup

```bash
pnpm install
cp .env.example .env.local
# Paste your keys into .env.local

# Run Supabase migration (creates project_states + library_assets + bucket + RLS)
psql "postgresql://postgres:YOUR-DB-PASSWORD@db.YOUR-PROJECT.supabase.co:5432/postgres" \
  -f server/migrations/001_class_lab_schema.sql
# OR paste the SQL into Supabase dashboard → SQL Editor

# Enable Anonymous Sign-Ins:
# Supabase dashboard → Authentication → Providers → Anonymous Sign-Ins → Enable
```

## Local dev

```bash
pnpm dev
# Client: http://localhost:5173
# Server: http://localhost:3001
```

## Deploy to Vercel

```bash
vercel deploy --prod
# Then in Vercel dashboard → Settings → Environment Variables:
# add every var from .env.example
```

## Adding a new project (lesson)

Drop a JSON file in `client/src/data/projects/<your-id>.json` matching the schema in `superhero-comic.json`. Landing page picks it up automatically — no code changes needed.

## Per-student cost (Superhero Comic project)

| Tool | Calls | Cost |
|---|---|---|
| Image (nano-banana-2) | 3 | $0.12 |
| AI prompt assist (Claude Haiku) | ~3 | $0.01 |
| AI code assist (Claude Haiku) | ~5 | $0.02 |
| **Total per student** | | **~$0.15** |

100-student cohort: ~$15.

## Class facilitation

See `docs/teacher-script.md` for the 8 teacher-value moments per project. The strategy doc at `/Users/paul/Documents/webinar/strategy_teacher_value_ai.md` is the source of truth for why those moments matter.

## Project structure

```
class-lab/
├── client/          React + Vite
├── server/          Express + Supabase + AI APIs
├── docs/            teacher-script.md, etc.
└── scripts/         smoke tests
```
