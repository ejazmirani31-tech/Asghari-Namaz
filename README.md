# Asghari Namaz

Islamic prayer learning application (Next.js + Prisma + SQLite).

## Run

```bash
npm install
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://localhost:3000

## Login

The welcome screen is `/login`. It has two separate doors:

- **Admin Login** – opens the Super Admin panel.
- **User Login** – opens the normal learning pages only.

### Super Admin

- Email: value of ADMIN_EMAIL (default admin@asgharinamaz.local)
- Password: value of ADMIN_PASSWORD (default ChangeMeStrong!2026)

Set these in `.env` / `.env.local` before seeding.

### Learner

- Email: value of LEARNER_EMAIL (default user@asgharinamaz.local)
- Password: value of LEARNER_PASSWORD (default UserNamaz!2026)

Create, rename, reset or delete learner accounts in **Admin → User Management**. Change or delete the starter learner before a public launch.

## Notes

- Voice control uses browser Web Speech API. Use Chrome/Edge for best support.
- Uploaded images and audio are stored in the database and served from `/api/files/[id]`. Replacing one file creates a new record, so other actions keep their old file.
- Every admin page and admin API checks the Super Admin session on the server.
- Production: use a hosted Postgres database and set DATABASE_URL accordingly; run `npx prisma migrate deploy && npx prisma db seed`. A serverless host with a temporary SQLite copy can lose new uploads when the instance restarts.
