# CURO Verse Website: Handover to Product

| | |
|---|---|
| **From** | Tech team |
| **To** | Product Manager |
| **Date** | 22 December 2026 |
| **Project** | CURO Verse marketing and waitlist website (Gurugram) |
| **Status** | Build complete. Ready for final QA and go-live. |

---

## 1. Summary

The site is a single-page, cinematic marketing site for CURO Verse. It tells the story of four "worlds" and collects waitlist emails while bookings are not yet open.

- It is a static site (Astro) plus one small PHP script for the waitlist form.
- There is no database, no CMS and no user login.
- Every waitlist signup sends two emails: a confirmation to the visitor and a notice to the admin.
- Bookings and ticketing are **not** built. The "Tickets" button opens the waitlist.

---

## 2. What the product does

### 2.1 Page flow (top to bottom)

| Section | What the visitor sees |
|---|---|
| Nav | Logo, links (Worlds, Families, Schools, About), Tickets button, mobile menu |
| Stage (hero) | Full-screen hero film. Scrolling moves through the four worlds, each with its own film, text and music cue |
| World selector | Dock to jump between worlds, sound on/off |
| About | Brand story and imagery |
| Programs | Schools, walk-ins, birthday parties, camps, assessments |
| Families | Family offering |
| Schools | School offering |
| Gurugram | Location and "opening soon" message |
| Footer | Phone, Instagram, LinkedIn, link columns, copyright |
| Waitlist modal | "Bookings Coming Soon". Email form, then an animated reveal |

### 2.2 The four worlds

| World | Theme |
|---|---|
| Planet Wild (HoloZoo) | Immersive holographic zoo |
| Planet Imagination (Immersive Arts) | Immerse, create, express |
| Planet Innovation (STEM Lab) | STEM makers |
| Planet Discovery (Sand Cafe) | Cafe and social zone |

Note: the code uses the short names (HoloZoo, Immersive Arts, STEM Lab, Sand Cafe). The waitlist email uses the "Planet ..." names. Please confirm the final naming (see section 9).

### 2.3 Waitlist journey

1. Visitor clicks **Tickets** or "Get early access".
2. A full-screen overlay opens with a jellyfish and a robot animation.
3. Visitor enters an email and submits.
4. After a successful submit, a full-screen cinematic reveal plays with sound: the logo and "One universe. Four worlds.", then each world in turn, then "You're on the list." with the note "We'll email you when bookings open."
5. The four world images stay on screen and can be clicked.
6. Two emails are sent (see section 5).

Visitors can skip the intro and mute the sound.

The earlier "black hole, blast, orbiting worlds" animation is **no longer part of the live flow**. Its code is still in the repo (see section 9.3).

---

## 3. Tech stack

| Item | Detail |
|---|---|
| Framework | Astro (static output) |
| 3D | three.js. Only used by unused experimental effects (see section 9.3) |
| Styling | One plain CSS file (`src/styles/global.css`, about 4,700 lines) |
| Scripts | Plain JavaScript in `src/scripts/` |
| Backend | One PHP file, `public/waitlist.php`, using PHP `mail()` |
| Fonts | Google Fonts (Instrument Sans, Instrument Serif, Inter) |
| Node | 22.23.4 or newer |
| Hosting target | cPanel-style shared hosting with PHP (`public_html`) |

---

## 4. Repository layout

Root folder: `CuroverseWebsite/`

| Path | What it is |
|---|---|
| `curoverse-astro/` | **The live project.** All work happens here. Has its own git repo (GitHub). This document and `local-test/` now live inside it and are in git |
| `curoverse-astro/src/pages/index.astro` | The only page. Lists the sections in order. |
| `curoverse-astro/src/layouts/Base.astro` | HTML shell, fonts, favicon, page title |
| `curoverse-astro/src/components/` | One file per section (About, Programs, Footer, Stage, and so on) |
| `curoverse-astro/src/scripts/` | `stage.js` (scroll and worlds engine, waitlist submit), `waitlist-reveal.js`, `cosmos.js`, `globe.js`, `livingglobe.js`, `modal-canvas.js` |
| `curoverse-astro/public/media/` | All images, films, audio (about 59 MB) |
| `curoverse-astro/public/waitlist.php` | Waitlist backend |
| `curoverse-astro/public/waitlist-templates/` | `user.html` and `admin.html` email templates |
| `curoverse-astro/dist/` | Build output. This is what gets uploaded. Not in git. |
| `curoverse-astro/reference/` | Old extracted reference HTML and previous media. Not used in the build. |
| `curoverse-astro/public/original.html` | Earlier single-file version, kept for reference |
| `curoverse-astro/*.zip`, `upload-parts/` | Upload bundles made for deployment (see section 7) |
| `curoverse-astro/local-test/` | Docker rig to test the waitlist and emails locally |
| `assets/CURO Verse/` | Original brand assets and source media from design |
| `curo-verse_Final_Compressed.html` | First single-file prototype (21 MB). Superseded. |

---

## 5. Waitlist: how it works

**Endpoint:** `POST /waitlist.php` with field `email`. Returns JSON `{"ok":true}` or `{"ok":false,"error":"..."}`.

**Settings** (top of `waitlist.php`):

| Setting | Current value | Meaning |
|---|---|---|
| `ADMIN_EMAIL` | `khizar.shaikh@karuyaki.com` | Gets "New waitlist signup" email |
| `FROM_EMAIL` | `noreply@curoverse.in` | Sender. Must be a real mailbox on the domain |
| `FROM_NAME` | CURO Verse | Sender name |
| `SITE_URL` | `https://curoverse.in` | Used for images and links in emails |

**Emails sent per signup**

| To | Subject | Template |
|---|---|---|
| Visitor | You're on the CURO Verse waitlist | `waitlist-templates/user.html` |
| Admin | New waitlist signup: (email) | `waitlist-templates/admin.html` |

**Protections built in**

- POST only, request size limit (2 KB).
- Same-origin check, so other sites cannot post to it.
- Hidden "honeypot" field to catch bots. Bots get a fake success.
- Email format and header-injection checks.
- Template folder is blocked from direct web access (`.htaccess`).
- Mail errors are logged to `waitlist-data/errors.log`, one level above the web root.

**Important limits (PM decision needed, see section 9)**

- **Nothing is stored.** The admin email is the only record of a signup. If that mailbox is lost or filtered, the list is lost.
- No duplicate check. The same email can sign up many times.
- No rate limit per IP. Only the honeypot and size limit protect it.
- No export, no unsubscribe, no CRM or mailing-tool link.
- No consent checkbox or privacy policy link on the form.

---

## 6. Local setup (for anyone who needs to run it)

```powershell
cd curoverse-astro
npm install
npm run dev
```

- Site opens at http://localhost:4321 with live reload.
- Astro cannot run PHP. Dev mode forwards `/waitlist.php` to the Docker rig on port 8081.

To test the waitlist and emails locally (needs Docker):

```powershell
cd curoverse-astro/local-test
docker compose up -d --build
```

| URL | Use |
|---|---|
| http://localhost:8080 | Built site (run `npm run build` first) |
| http://localhost:8081 | PHP dev server used by `npm run dev` |
| http://localhost:8025 | Mailpit inbox. Shows every email the form sends |

Build for production:

```powershell
cd curoverse-astro
npm run build
```

Output goes to `dist/`.

---

## 7. Deployment

The site is static files plus one PHP file. Hosting is cPanel-style shared hosting.

**Steps**

1. Run `npm run build`.
2. Upload the **contents** of `dist/` to the site root (`public_html`).
3. Confirm `waitlist.php` and `waitlist-templates/` are in the root. The build copies them from `public/`.
4. Confirm `waitlist-templates/.htaccess` is present (it contains `Require all denied`).
5. Check that `noreply@curoverse.in` exists as a real mailbox.
6. Submit a test signup and check both inboxes.

**Upload bundles**

The repo holds zipped bundles from recent uploads (`site-upload*.zip`, `upload-parts/`). The total is large (about 59 MB of media), so it was split into parts: code, images, video, audio. This was done to get past host upload limits. The `2026-12-22` folder is the latest. These zips are working copies, not a source of truth. The source of truth is the git repo.

**Staging**

The code supports a sub-folder test deploy (for example `/wip.curoverse.in`). Email image links follow the folder the script runs from.

---

## 8. Performance and media notes

| Topic | Detail |
|---|---|
| Media weight | About 59 MB in `public/media`. Largest files are the HD hero film (7.9 MB) and HD world films (3 to 5 MB) |
| Film tiers | Each film has light, mobile (`-m`), mobile-HD (`-mh`) and HD (`-hd`) versions |
| Smart quality | Phones and slow or "data saver" connections get the light file. Fast connections are upgraded by a live speed check |
| Lazy loading | Hero loads first. Each world film loads only when it is current or next. The waitlist animation images and sound load only when the overlay opens |
| Motion | Respects "reduce motion" settings |
| Fonts | Loaded from Google Fonts (third party) |

Heavy media means first-time load on slow mobile networks is the main performance risk. Test on a real mid-range phone.

---

## 9. Open items and decisions for Product

### 9.1 Needs a decision before or soon after launch

| # | Item | Why it matters |
|---|---|---|
| 1 | **Where waitlist emails are stored** | Today they live only in one inbox. Recommend a simple store (database, sheet, or email tool) |
| 2 | **Admin email address** | Currently a single named person at karuyaki.com. Should be a shared team mailbox |
| 3 | **Privacy and consent** | The form collects personal data. Footer "Privacy" and "Terms" links are placeholders that point to the footer itself. A real privacy policy, terms page and consent text are needed. Please check Indian data-protection requirements with legal |
| 4 | **Duplicate and abuse control** | No dedupe or per-IP limit. Consider adding before ad spend or PR |
| 5 | **Sender mailbox and email deliverability** | Emails come from `noreply@curoverse.in`. Needs SPF, DKIM and DMARC set on the domain, or confirmation mail may land in spam |
| 6 | **World names** | Code says HoloZoo, Immersive Arts, STEM Lab, Sand Cafe. Email says Planet Wild, Imagination, Innovation, Discovery. Pick one scheme |
| 7 | **Brand spelling** | The page title and logos use "CUROVerse" with a trademark mark. Copy uses "CURO Verse". Confirm the standard |

### 9.2 Not built yet (gaps)

| Gap | Note |
|---|---|
| Ticketing and booking | Not started. "Tickets" opens the waitlist |
| Contact, school-enquiry and party-booking forms | Footer lists these programs but links only scroll to a section |
| SEO basics | No meta description, no social sharing (Open Graph) tags, no canonical URL, no sitemap or robots file |
| Analytics | None installed. No way to measure visits or signup conversion yet |
| Cookie banner | Not needed today (no cookies or trackers). Becomes needed if analytics is added |
| Multi-page structure | Everything is one page with anchors |
| Content editing | Text is in code. Any copy change needs a developer and a rebuild |
| Automated tests | None. Testing is manual |

### 9.3 Known housekeeping

| Item | Note |
|---|---|
| Uncommitted work | The latest changes (Stage component edit, new `-mh` mobile-HD films) are not committed. See 9.5 |
| Repo size | Zips and upload parts sit inside the project folder. They should be moved out or ignored in git |
| Leftover files | See the audit in 9.4 |
| Unused effect code | Old waitlist effects remain in `stage.js` and are reachable only with a `?fx=` URL parameter (`cosmos`, `doors`, `burst`, `globe`, `moon`, `planet`, `confetti`, `chars`, `all`). Files `cosmos.js` and `globe.js` serve them. `livingglobe.js` is not used at all. The default is `reveal`. Safe to remove in a cleanup, which also drops the three.js dependency |
| Default README | `README.md` is still the Astro starter text. It should be replaced |
| Footer links | Several footer links (For Schools, Birthday Parties, and so on) all jump to the same section |
| Third-party dependency | Google Fonts. Consider self-hosting for speed and privacy |
| Phone number | Footer shows +91 98202 20064. Confirm it is the final public number |
| Social links | Instagram `curoverse.experience` and LinkedIn `curoverseindia`. Confirm they are final |

### 9.4 Code and asset audit (needed vs not needed)

Checked by searching every file reference in `src/`, `public/waitlist.php` and the email templates.

**Code: needed**

| File | Use |
|---|---|
| `src/pages/index.astro`, `layouts/Base.astro` | Page and shell |
| `src/components/*.astro` (12 files) | All sections. All are imported by the page or by another component |
| `src/scripts/stage.js` | Scroll engine, worlds, waitlist submit |
| `src/scripts/waitlist-reveal.js` | Live waitlist reveal |
| `src/scripts/modal-canvas.js` | Jellyfish and robot in the waitlist overlay |
| `src/styles/global.css` | All styling |
| `public/waitlist.php`, `public/waitlist-templates/` | Waitlist backend and emails |
| `astro.config.mjs`, `package.json`, `package-lock.json` | Build |

**Code: not needed for the live site**

| Item | Why |
|---|---|
| `src/scripts/livingglobe.js` | Not imported anywhere |
| `src/scripts/globe.js` and `three` dependency | Only used by `?fx=globe` |
| `src/scripts/cosmos.js` | Only used by `?fx=cosmos` |
| Old effect code in `stage.js` and about 3,000 lines of effect CSS in `global.css` (blocks marked `fx=...`) | Only reached by `?fx=` URLs. Default is `reveal` |
| `public/original.html` | Old version. **It is published to the live site** at `/original.html`. Remove before launch |
| `reference/`, `curo-verse_Final_Compressed.html` | Old references. Not built |
| `.astro/`, `.vscode/` | Tool files |

Removing the old effects is optional and carries some risk. Do it as a separate, tested cleanup, not on launch day.

**Media: needed (live)**

- Hero and world films `video-01..05` in light, `-m`, `-hd` and `-mh` versions (`video-05` has only light and `-m`).
- `audio-01..04.mp3`, `waitlist-reveal.m4a`.
- `image-01`, `image-02..06.webp`, `image-07..16`, `image-17..20` (waitlist overlay art), `about-1.jpg`, `about-2.jpg`, `about-3-CURO-Verse.png`.
- `cv-logo-full.png`, `logo-footer.png`.
- `worlds/holozoo`, `immersive-arts`, `stem-lab`, `sand-cafe` (`.webp`) and `world-cards/*.webp`.
- Favicons.

**Media: not needed (safe to delete, about 4.4 MB)**

| File | Reason |
|---|---|
| `about-3-CUROVerse.png` (2.2 MB), `about-3.jpg` | Replaced by `about-3-CURO-Verse.png` |
| `image-02.jpg` to `image-06.jpg` | The `.webp` versions are used |
| `planets-banner.jpg` | No reference |
| `globe/` folder (about 0.5 MB) | Used only by the unused `livingglobe.js` |
| `worlds/emblem-*.webp`, `worlds/island-*.webp` (8 files) | No reference |
| `cv-mark.png`, `planet-moon.png` | Only used by old `?fx=` effects |

Delete these only after the old effect code is removed, or the effect URLs will show broken images. Neither affects the default experience.

**Project root: not part of the website**

| Item | Size | Action |
|---|---|---|
| `curoverse-astro/upload-parts/` | 296 MB | Do not commit. Delete after go-live |
| `curoverse-astro/site-upload*.zip` (4 files) | 22 to 45 MB each | Do not commit. Two are already tracked in git, so untrack them |
| `assets/CURO Verse/` | 101 MB | Original design sources. Keep in shared storage, not in the repo |

### 9.5 GitHub: what needs to be pushed

- **Remote:** `https://github.com/ujustbetech/CuroverseWebsite.git`
- **`main`** is level with `origin/main`. Nothing committed is waiting to be pushed.
- Branches `feat/waitlist-universe-animation` and `living-globe-orbit` are already merged into `main`. The first is on GitHub, the second is local only. Neither needs a push. They can be deleted.
- **Nothing has been pushed by this audit.**

**Needs to be committed and pushed**

| Item | Why |
|---|---|
| `src/components/Stage.astro` (modified) | Adds the mobile-HD film tier. The live site needs it |
| `public/media/video-01-mh.mp4` to `video-04-mh.mp4` (new, about 11.7 MB) | Referenced by `Stage.astro`. Without them the mobile-HD upgrade breaks |
| `HANDOVER.md` | Moved into the repo root. Done |
| `local-test/` (Docker rig) | Moved into the repo. Compose paths updated. Done |
| `README.md` rewrite | Done |
| `.gitignore` update | Add `*.zip` and `upload-parts/` (`.env` is already ignored) |

**Must NOT be pushed**

- `upload-parts/`, all `site-upload*.zip` files, `dist/`, `node_modules/`.
- Any password, mailbox login or hosting login.
- `assets/` source folder (use shared storage).

**Repo health:** the `.git` folder is already 140 MB because two zips were committed earlier. Untracking them stops it growing. Shrinking history needs a rewrite and is optional.

**Suggested order**

1. Commit the `Stage.astro` change and the four `-mh` videos.
2. Untrack the two zips and update `.gitignore`.
3. Move `HANDOVER.md` and `local-test/` into the repo, replace `README.md`, commit.
4. Push `main`. Tag the release (for example `v1.0-launch`).
5. Clean up merged branches.

---

## 10. Pre-launch checklist

| Check | Owner | Done |
|---|---|---|
| Production build uploaded and loads on https://curoverse.in | Tech | |
| `noreply@curoverse.in` mailbox exists | Tech | |
| SPF, DKIM, DMARC set | Tech | |
| Test signup: user email arrives, not in spam | Tech and PM | |
| Test signup: admin email arrives | Tech and PM | |
| Admin recipient changed to shared mailbox | PM | |
| Privacy policy and terms published and linked | PM and Legal | |
| Copy and names signed off | PM | |
| Phone and social links confirmed | PM | |
| Test on iPhone Safari, Android Chrome, desktop Chrome, Safari, Edge | QA | |
| Test on slow 4G | QA | |
| SEO tags and share image added | Tech | |
| Analytics decided and added | PM and Tech | |
| `errors.log` location writable on host | Tech | |
| `public/original.html` removed from the build | Tech | |
| Final code committed, pushed to GitHub and tagged (see 9.5) | Tech | |

---

## 11. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Signups kept only in one inbox | Lost leads | Add storage (item 9.1.1) |
| Confirmation emails go to spam | Visitors think signup failed | Set SPF, DKIM, DMARC. Test with several providers |
| Heavy media on poor networks | Slow first load, drop-off | Speed-based quality tiers already in place. Test on real devices |
| No privacy policy | Legal exposure | Publish before launch |
| Bot or spam signups | Admin inbox flooded | Add dedupe and rate limit |
| PHP `mail()` limits on shared hosting | Emails blocked at high volume | Move to a mail service (SMTP or API) if volume grows |
| Copy lives in code | Slow edits | Consider a CMS in a later phase |

---

## 12. Suggested next phase

1. Store signups and add export.
2. Privacy policy, consent and unsubscribe.
3. SEO, share cards and analytics.
4. Enquiry forms for schools, birthday parties and camps.
5. Booking and ticketing.
6. Light CMS so the team can edit copy and media.

---

## 13. Access and contacts

| Item | Status |
|---|---|
| Source code | Git repo inside `curoverse-astro/` (8 commits, branch history in `git log`) |
| Hosting login | Not recorded in the repo. Tech team to share through the secure channel |
| Domain and DNS | Not recorded in the repo. Tech team to confirm owner |
| Mailbox credentials | Not recorded in the repo. Do not store them here |
| Admin signup inbox | `khizar.shaikh@karuyaki.com` (to be changed, see 9.1.2) |

No passwords, keys or tokens are stored in this document or in the code.

---

## 14. Glossary

| Term | Meaning |
|---|---|
| Astro | Tool that builds the site into plain HTML, CSS and JavaScript |
| `dist/` | The finished site folder that is uploaded |
| Honeypot | Hidden form field that only bots fill in |
| Mailpit | Local fake inbox used to test emails |
| cPanel | Common web hosting control panel |
| SPF, DKIM, DMARC | Domain settings that help emails reach the inbox |
