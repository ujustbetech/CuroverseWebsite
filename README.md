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

## PWA

The site includes a web app manifest, install icons under `/pwa-icons/`, and a root-scoped service worker. Serve it from the domain root; the Apache rules redirect public hosts to HTTPS while leaving localhost test hosts on HTTP. The worker precaches the app shell and its CSS and JavaScript, caches recently used small local assets (up to 50 runtime assets), and refreshes cached media images in the background. Large media files and `/waitlist.php` remain network-only. Previously visited pages can load offline; an unvisited URL shows `offline.html`.

The generated `dist/.htaccess` sets the manifest MIME type and disables long-lived caching for `sw.js` when Apache's headers module is enabled. The header directive is guarded so a host without that module can still serve the site. Upload hidden files such as `.htaccess` along with the rest of `dist/`. Do not set a long immutable cache lifetime on `sw.js`.
