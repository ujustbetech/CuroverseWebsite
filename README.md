# CURO Verse website

Static marketing and waitlist site for CURO Verse (Gurugram). Built with Astro, plus one PHP file for the waitlist form.

Full details are in [HANDOVER.md](HANDOVER.md).

## Commands

| Command | Action |
|---|---|
| `npm install` | Install dependencies (Node 22.23.4 or newer) |
| `npm run dev` | Dev server at http://localhost:4321 |
| `npm run build` | Build to `dist/` |
| `npm run preview` | Preview the build |

## Waitlist

`public/waitlist.php` sends two emails per signup. To test locally, run `docker compose up -d --build` in `local-test/`. Emails show in Mailpit at http://localhost:8025.

## Deploy

Run `npm run build`, then upload the contents of `dist/` to the web root of the PHP host.
