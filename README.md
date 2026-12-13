# Asghari Namaz

Islamic prayer learning application (Next.js + Prisma + SQLite). The prayer
lessons, Arabic/Urdu/Saraiki text, images and audio are unchanged.

## Run

```bash
npm install
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://localhost:3000

The local database is `prisma/dev.db`. The tracked `prisma/seed.db` is the
database source for the deployed demo. Apply the auth migration and seed to
both when you set up a fresh copy.

## Accounts

The application has three roles: **SUPER_ADMIN**, **ADMIN** and **USER**.

### Super Admin

- Email: `ejazmirani31@gmail.com`
- Role: SUPER_ADMIN
- Status: ACTIVE

The first password is provisioned on the server. It is never in frontend code
and never has a source-code default. Put the owner's password in `.env.local`:

```dotenv
SUPER_ADMIN_EMAIL="ejazmirani31@gmail.com"
SUPER_ADMIN_PASSWORD="the-owner-password"
# ADMIN_PASSWORD is the older name and is also accepted as a fallback
JWT_SECRET="a-long-random-string"
```

Then run the provisioning script:

```bash
DATABASE_URL="file:./dev.db" npx tsx prisma/provision-auth.ts --apply
DATABASE_URL="file:./seed.db" npx tsx prisma/provision-auth.ts --apply
```

The script creates or repairs the Super Admin, demotes and deactivates every
other Super Admin, and prints the password source. If no owner password is
configured, it prints a generated one-time password; save that value. To
change the password, set a new value in the environment and run the script
again with `--apply`. The script invalidates older sessions.

The old starter account `admin@asgharinamaz.local` is now an **ADMIN** account
with status **DEACTIVATED**. It cannot log in.

### Learner

- Email: value of `LEARNER_EMAIL` (default `user@asgharinamaz.local`)
- Password: value of `LEARNER_PASSWORD` (default `UserNamaz!2026`)

Use **Admin → User Management** to create, activate, deactivate or reset other
accounts. Change or delete the starter learner before a public launch.

## Login, registration and reset

`/login` has two doors:

- **Admin Login** – SUPER_ADMIN and ADMIN accounts.
- **User Login** – USER accounts only.

Both doors have **Login** and **Create New Account** tabs. Registration needs a
name, an email and a password of at least 8 characters. The new account is
logged in immediately. An email address can be registered only once.

Forgot password works in two ways:

1. If `RESEND_API_KEY` and `MAIL_FROM` are set, a 30-minute, single-use reset
   link is emailed.
2. Without email, a Super Admin or an admin with **Manage Users** can create a
   one-time reset link from User Management. The raw link is shown once.

Production should also set `NEXT_PUBLIC_APP_URL` so reset links use the public
site address.

## Roles and permissions

| Role | Access |
| --- | --- |
| SUPER_ADMIN | Everything: users, admins, permissions, content, images, audio, translations and settings. The Super Admin row is protected from role, status and deletion changes. |
| ADMIN | Only the modules assigned by the Super Admin. An Admin cannot promote anyone, cannot edit an Admin row (including their own) or the Super Admin, cannot change their own role, and cannot grant permissions. |
| USER | Prayer learning pages only. No Admin Panel. Religious content is read-only. |

Permissions are assigned per Admin on **Admin → Permissions**:

`manageUsers`, `manageAdmins`, `manageContent`, `manageImages`, `manageAudio`,
`manageTranslations`, `manageSettings`.

Every admin API checks the permission on the server. Hiding a button is not the
security boundary. Combined content/audio records are filtered by field, so a
content-only Admin cannot change audio and an audio-only Admin cannot change
religious text.

## Account status and sessions

- The session cookie is signed and HTTP-only. Passwords use bcrypt.
- Every request reloads the account from the database. A deactivated account,
  a changed role or a stale session version gets no session.
- Deactivation takes effect on the next request and never deletes the account,
  its history or its learning progress.
- Reactivation restores login.
- Middleware validates the session against the database before a protected
  page renders, so a deactivated account is redirected instead of seeing a
  protected page shell.
- Password resets and role/status changes increment `sessionVersion` and
  invalidate older sessions.

## Admin Panel

`/admin` is a light dashboard with total users, active users, deactivated users
and total admins. It links to User Management, Admin Management, Permissions,
Audit Log, Content, Images, Audio, Translations and Settings. Navigation and
dashboard cards are filtered by the signed-in admin's permissions.

Important administrative actions are written to the `AuditLog` table and shown
on **Admin → Audit Log** to the Super Admin.

## Database

The auth migration is
`prisma/migrations/20261213120000_auth_roles`. It adds:

- `User.status`, `User.permissions`, `User.sessionVersion`
- `AuditLog`
- `PasswordReset`

Existing users, prayer lessons, images, audio and translations are preserved.
The migration does not delete content.

## Notes

- Voice control uses the browser Web Speech API. Use Chrome/Edge for best
  support.
- Uploaded images and audio are stored in the database and served from
  `/api/files/[id]`. Replacing one file creates a new record, so other actions
  keep their old file.
- Production: use a hosted Postgres database and set `DATABASE_URL`; run
  `npx prisma migrate deploy && npx prisma db seed`. A serverless host with a
  temporary SQLite copy can lose new uploads when the instance restarts.
- `JWT_SECRET` must be a long random string in production. Without it, a
  server-local key is generated, but sessions then depend on that one server.

## Hosted login (Vercel)

The hosted demo runs on a copy of `prisma/seed.db`, so the stored password
hash can be older than the password you expect. Add these variables in
**Vercel → Project → Settings → Environment Variables**, then redeploy:

```dotenv
SUPER_ADMIN_EMAIL="ejazmirani31@gmail.com"
SUPER_ADMIN_PASSWORD="the-owner-password"
JWT_SECRET="a-long-random-string"
NEXT_PUBLIC_APP_URL="https://your-site.vercel.app"
```

`SUPER_ADMIN_PASSWORD` is the password for the Super Admin login. When the
stored hash does not match it, a successful login with that value replaces the
stored hash and writes `super_admin_password_synced` to the audit log. This
works only for the Super Admin email, never for other accounts.

If `SUPER_ADMIN_PASSWORD` is not set on the host, the Super Admin password is
the hash that was provisioned into `prisma/seed.db`, which is the local
`ADMIN_PASSWORD` value in `.env.local`. Set the host variable to remove that
dependency.

## Change the Super Admin password

Sign in at `/login?mode=admin`, open **ترتیبات** (`/admin/settings`) and use the
**پاس ورڈ بدلیں** card. Enter the current password, the new password and the
new password again. No email or reset link is needed.

The new password is saved as a hash in the database, and the host setting
`SUPER_ADMIN_PASSWORD` no longer opens the account. The change marks the
account, so the host setting cannot put the old password back. Every other
device is signed out. Only the Super Admin can use this card.

If the new password is lost, set `SUPER_ADMIN_PASSWORD`, run
`DATABASE_URL="file:./seed.db" npx tsx prisma/provision-auth.ts --apply`, commit
`prisma/seed.db` and redeploy.
