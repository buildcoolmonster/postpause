# PostPause

PostPause is my self-hosted workspace for writing, scheduling, and publishing social posts. I use a glass-style dashboard to keep drafts, connected accounts, and post analytics in one place.

The core of PostPause comes from [Postiz-cheap](https://github.com/SamurAIGPT/postiz-cheap), originally created by **Anil Chandra Naidu Matcha**.

## What you can do

- Start with a single word in the title or caption. Attachments are optional, though some platforms require media to publish.
- Keep a post on your private calendar by leaving all channels unselected.
- Plan posts in week, month, year, or list view.
- Draft with AI, crop images, and review post performance.

## Run locally

Use Node.js 24 and npm. The local demo runs without a database. For persistent posts and real publishing, configure PostgreSQL and Neon Auth.

```sh
git clone https://github.com/bytescom/postpause.git
cd postpause
npm ci
```

### Environment variables

Copy [.env.example](.env.example) to `.env` in the project root, or paste this block into a new `.env` file. Keep your real credentials out of Git. If you already use `.env.local`, check it for overrides. The Prisma CLI reads `.env` directly.

```dotenv
# App URL and PostgreSQL
NEXTAUTH_URL="http://localhost:3000"
DATABASE_URL=""
# Optional direct connection for Prisma CLI. Defaults to DATABASE_URL.
DIRECT_URL=""

# Neon Auth and workspace owner
NEON_AUTH_BASE_URL=""
NEON_AUTH_COOKIE_SECRET=""
POSTPAUSE_OWNER_EMAIL=""

# MuAPI for AI tools, connected accounts and publishing
MUAPIAPP_API_KEY=""

# Separate random secret for POST /api/cron/publish (at least 32 characters)
CRON_SECRET=""

# Optional Stripe checkout and webhook
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=""

# Optional integration URL. Defaults to NEXTAUTH_URL.
WEBHOOK_URL=""

# Optional local test account. Disabled outside development.
POSTPAUSE_DEV_TEST_LOGIN="false"
POSTPAUSE_DEV_TEST_EMAIL=""
POSTPAUSE_DEV_TEST_PASSWORD=""
POSTPAUSE_DEV_TEST_SECRET=""
POSTPAUSE_DEV_TEST_CODE=""
```

### Set up the local demo

To try the calendar without external services, leave the database and provider fields empty. Set `POSTPAUSE_DEV_TEST_LOGIN` to `true`, fill in the test email, password and six-digit code, and generate a separate secret of at least 32 characters for `POSTPAUSE_DEV_TEST_SECRET`.

```sh
npx prisma generate
npm run dev
```

[Sign in](http://localhost:3000/login) with the test credentials. Demo posts are stored in memory and disappear on restart.

### Set up PostgreSQL and Neon Auth

1. Set `DATABASE_URL` to your PostgreSQL connection string. If your provider uses a connection pool, put its direct connection string in `DIRECT_URL` for Prisma.
2. In Neon Auth, enable email and password sign-in, require six-digit email verification, and add `http://localhost:3000` as a trusted origin. Set `NEON_AUTH_BASE_URL` to the auth endpoint and `POSTPAUSE_OWNER_EMAIL` to the email you’ll use to sign up.
3. Generate a secret with the command below and paste the output into `NEON_AUTH_COOKIE_SECRET`. Use a different secret for each environment.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Leave unused services blank. Add `MUAPIAPP_API_KEY` for AI and publishing. For Stripe testing, use test keys and configure one webhook at `/api/stripe/webhook` for `checkout.session.completed`. Keep live payments disabled until the displayed packs match checkout and duplicate webhook deliveries are handled.

For a new, empty database, run the following commands.

```sh
npx prisma generate
npx prisma db push
npm run dev
```

Open [Sign up](http://localhost:3000/signup) and verify your owner email.

### Publish while the calendar is closed

PostPause stores future posts in PostgreSQL. When a post is due, PostPause submits it to [MuAPI](https://muapi.ai/docs/social-publishing) and checks its status on later runs. Opening the calendar still runs a check. Drafts and calendar-only entries stay private.

1. **Existing databases only** — Before deploying this update, apply [upgrade-publishing.sql](prisma/upgrade-publishing.sql) to the app database. It adds a nullable JSON column and an index. Skip this step for a new database created with the current schema.
2. Generate a separate `CRON_SECRET` with the command above. Set it on the deployed app alongside `DATABASE_URL`, `POSTPAUSE_OWNER_EMAIL` and `MUAPIAPP_API_KEY`. Sign in as the owner and connect the social accounts you intend to use.
3. Review overdue posts before enabling the job. A test run can publish real posts. In [cron-job.org](https://cron-job.org/en/), create one job with the settings below. A self-hosted scheduler can send the same request.

| Setting | Value |
| --- | --- |
| URL | `https://YOUR-DOMAIN/api/cron/publish` |
| Method | `POST` |
| Schedule | Every minute (`* * * * *`) |
| Header name | `Authorization` |
| Header value | `Bearer YOUR_CRON_SECRET` |
| Body | Empty |

Replace both placeholders. Use HTTPS and keep the secret out of the URL. The scheduler only needs the cron secret. Enable failure notifications and check the job history. A successful run returns HTTP 200 with counts, including zero counts when idle. A 401 means the header failed validation, 503 indicates missing configuration or owner, and 502 signals a failed post or processing error.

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
