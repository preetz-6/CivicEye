# CivicEye

A civic complaint platform where citizens can report local issues (potholes, garbage, broken lights, etc.), track them on a map, and have them routed to the right ward officer.

Built with Next.js, Prisma, PostgreSQL, and Supabase.

## What it does

- Citizens sign up, file complaints with photos and location, and track status
- Complaints are auto-categorized and checked for duplicates using embeddings (`@xenova/transformers`)
- Map view (Leaflet) to browse complaints by area
- Ward-based routing — complaints get assigned to officers based on location
- Officers and admins have their own dashboards to manage and resolve issues
- Upvotes and comments on complaints

## Tech stack

- **Frontend**: Next.js 16 (App Router), React 19
- **Database**: PostgreSQL via Prisma ORM
- **Storage**: Supabase (photo uploads)
- **Auth**: Custom JWT auth (jose + bcryptjs)
- **Maps**: Leaflet / react-leaflet
- **ML**: @xenova/transformers for text embeddings (duplicate detection)

## Getting started

### Prerequisites

- Node.js 18+
- PostgreSQL database (or a Supabase project)

### Setup

```bash
git clone <repo-url>
cd CivicEye
npm install
```

Create a `.env` file:

```
DATABASE_URL=your_postgres_connection_string
DIRECT_URL=your_direct_postgres_url
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
JWT_SECRET=some_secret
```

Set up the database:

```bash
npx prisma migrate dev
npx prisma db seed
```

Run it:

```bash
npm run dev
```

App runs on [http://localhost:3000](http://localhost:3000).

## Project structure

```
src/
├── app/
│   ├── api/          # API routes (auth, complaints, comments, upvotes, upload)
│   ├── admin/        # Admin dashboard
│   ├── officer/      # Officer dashboard
│   ├── feed/         # Complaint feed
│   ├── map/          # Map view
│   ├── report/       # File a complaint
│   ├── history/      # User complaint history
│   ├── login/        # Login page
│   └── signup/       # Signup page
├── components/       # Navbar, Sidebar, MapPanel, AppShell
├── context/          # React context providers
└── lib/              # Prisma client, auth helpers, embeddings, ward utils
```

## License

This project was built as part of BNM 24-25.
