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

## Super Admin

- Email: value of ADMIN_EMAIL (default admin@asgharinamaz.local)
- Password: value of ADMIN_PASSWORD (default ChangeMeStrong!2026)

Set these in `.env` / `.env.local` before seeding. Admin panel: /admin/login

## Notes

- Voice control uses browser Web Speech API. Use Chrome/Edge for best support.
- Audio files can be uploaded by Super Admin from the admin panel.
- Production: use a hosted Postgres database and set DATABASE_URL accordingly; run `npx prisma migrate deploy && npx prisma db seed`. Store uploads in Vercel Blob or Cloudinary for persistence.
