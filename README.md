# PostPause

PostPause is my self-hosted workspace for writing, scheduling, and publishing social posts. I use a glass-style dashboard to keep drafts, connected accounts, and post analytics in one place.

The core of PostPause comes from [Postiz-cheap](https://github.com/SamurAIGPT/postiz-cheap), originally created by **Anil Chandra Naidu Matcha**.

## What you can do

- Start with a single word in the title or caption. Attachments are optional, though some platforms require media to publish.
- Keep a post on your private calendar by leaving all channels unselected.
- Plan posts in week, month, year, or list view.
- Draft with AI, crop images, and review post performance.

## Run locally

Use Node.js 24, npm, PostgreSQL and Neon Auth. Local development and production use the same Neon sign-in.

```sh
git clone https://github.com/bytescom/postpause.git
cd postpause
npm ci
```

### Environment variables

For local development, copy [.env.example](.env.example) to `.env.local`. The app and Prisma both read this file. Keep it out of Git.

For production, set the values in your hosting provider’s **Production** environment and redeploy. Enter the values without surrounding quotes. You do not need a second login or test credentials.

```dotenv
# Required for sign-in
DATABASE_URL=""
NEON_AUTH_BASE_URL=""
NEON_AUTH_COOKIE_SECRET=""

# Optional owner of first-party MuAPI accounts. Does not restrict sign-in.
POSTPAUSE_OWNER_EMAIL=""

# Other settings
NEXTAUTH_URL="http://localhost:3000"
DIRECT_URL=""
MUAPIAPP_API_KEY=""
CRON_SECRET=""
```

### Set up PostgreSQL and Neon Auth

1. Use the PostgreSQL connection string for `DATABASE_URL` and the Auth URL from the same Neon branch for `NEON_AUTH_BASE_URL`. Use `DIRECT_URL` only if Prisma needs a separate direct database connection.
2. Enable email and password sign-in with six-digit email verification in Neon Auth. PostPause requires at least 15 characters for new passwords. Existing accounts can still sign in with their current password. Add the application URL to trusted origins. Set `NEXTAUTH_URL` to the deployed URL in production.
3. Anyone who registers and verifies their email can sign in. Leave `POSTPAUSE_OWNER_EMAIL` blank unless one verified user needs access to social accounts connected directly to the MuAPI developer key. Other users can only access their individually connected accounts.
4. Generate `NEON_AUTH_COOKIE_SECRET` once per environment with the command below. Keep the same value across deployments.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Add `MUAPIAPP_API_KEY` for AI and publishing. Set `CRON_SECRET` only for unattended publishing. Neither is required for login.

Optional billing settings are separate from sign-in. For Stripe testing, use `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` and `STRIPE_WEBHOOK_SECRET` with one webhook at `/api/stripe/webhook`. Keep live payments disabled until the displayed packs match checkout and duplicate webhook deliveries are handled.

For a new, empty database, run the following commands.

```sh
npx prisma generate
npx prisma db push
npm run dev
```

Open [Sign up](http://localhost:3000/signup) and verify your email with the six-digit code.

### Publish while the calendar is closed

PostPause stores future posts in PostgreSQL. When a post is due, PostPause submits it to [MuAPI](https://muapi.ai/docs/social-publishing) and checks its status on later runs. Opening the calendar still runs a check. Drafts and calendar-only entries stay private.

1. **Existing databases only** — Before deploying this update, apply [upgrade-publishing.sql](prisma/upgrade-publishing.sql) to the app database. It adds a nullable JSON column and an index. Skip this step for a new database created with the current schema.
2. Generate a separate `CRON_SECRET` with the command above. Set it on the deployed app alongside `DATABASE_URL` and `MUAPIAPP_API_KEY`. One cron job processes due posts for all users.
3. Review overdue posts before enabling the job. A test run can publish real posts. In [cron-job.org](https://cron-job.org/en/), create one job with the settings below. A self-hosted scheduler can send the same request.

| Setting | Value |
| --- | --- |
| URL | `https://YOUR-DOMAIN/api/cron/publish` |
| Method | `POST` |
| Schedule | Every minute (`* * * * *`) |
| Header name | `Authorization` |
| Header value | `Bearer YOUR_CRON_SECRET` |
| Body | Empty |

Replace both placeholders. Use HTTPS and keep the secret out of the URL. The scheduler only needs the cron secret. Enable failure notifications and check the job history. A successful run returns HTTP 200 with counts, including zero counts when idle. A 401 means the header failed validation, 503 indicates missing configuration, and 502 signals a failed post or processing error.

Each run submits up to five due posts and checks up to ten in progress. Timing depends on the scheduler, queue size and provider. If publishing is interrupted before a request ID is saved, check MuAPI before retrying to avoid duplicates.

Analytics uses metrics included in completed publish responses. Some responses only include a link. PostPause does not estimate reach or fetch later engagement changes.

## Design reference

The [PostPause design system](docs/PostPause-Design-System.docx) documents the visual references, colors, and interface patterns.

## Checks

```sh
npm run lint
node --test tests/*.test.mjs
npm run build
```

## License

[MIT](LICENSE)
