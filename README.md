# Postpose

Postpose is my self-hosted workspace for writing, scheduling, and publishing social posts. I use a glass-style dashboard to keep drafts, connected accounts, and post analytics in one place.

The core of Postpose comes from [Postiz-cheap](https://github.com/SamurAIGPT/postiz-cheap), originally created by **Anil Chandra Naidu Matcha**.

## What you can do

- Start with a single word in the title or caption. Attachments are optional, though some platforms require media to publish.
- Keep a post on your private calendar by leaving all channels unselected.
- Plan posts in week, month, year, or list view.
- Draft with AI, crop images, and review post performance.

## Run locally

Use Node.js 24, npm, and a PostgreSQL database.

```sh
git clone https://github.com/bytescom/postpause.git postpose
cd postpose
npm ci
```

Copy [.env.example](.env.example) to `.env` and replace the placeholders.

- Set `DATABASE_URL` for PostgreSQL and `NEXTAUTH_URL` to `http://localhost:3000`.
- Configure `NEON_AUTH_BASE_URL` and a random `NEON_AUTH_COOKIE_SECRET` of at least 32 characters. Add the local URL to Neon Auth’s trusted origins.
- Set `POSTPOSE_OWNER_EMAIL` to the email you’ll use to sign up.
- Add `MUAPIAPP_API_KEY` to connect social accounts and publish posts.

For a new, empty database, run the following commands.

```sh
npx prisma generate
npx prisma db push
npm run dev
```

Open [Sign up](http://localhost:3000/signup) and verify your owner email.

**Scheduling** — The app checks for due posts when it fetches the calendar. For unattended publishing, you’ll need a background worker.

## Checks

```sh
npm run lint
node --test tests/post-content.test.mjs
npm run build
```

## License

[MIT](LICENSE)
