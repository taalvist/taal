# Taal Vista Hotel — Website Rebuild

A complete rebuild of [taalvistahotel-ph.com](https://www.taalvistahotel-ph.com/) with a refreshed,
premium UI while retaining the original brand identity (deep forest green `#1E3B2A`, antique gold
`#C4942A`, warm cream `#FAF7F2`), real content, rates and photography.

## Technology

- **HTML5** — semantic markup on every page
- **CSS3** — custom design system (`assets/css/style.css`, `assets/css/responsive.css`)
- **Bootstrap 5.3** — grid, navbar, off-canvas mobile menu, dropdowns (CDN)
- **Vanilla JavaScript** — no frameworks (`assets/js/main.js`, `assets/js/booking.js`)

No React, Vue, Tailwind, TypeScript or build-chain runtime dependencies.

## Structure

```
taal/
├── index.html              # Homepage
├── booking.html            # Reservation engine (5-step flow)
├── rooms.html              # All rooms & suites
├── dining.html             # All restaurants
├── facilities.html         # Amenities
├── events.html             # Venues & capacity table
├── offers.html             # Promotions
├── gallery.html            # Filterable gallery + lightbox
├── press.html              # About / press
├── contact.html            # Contact form, RFP, map
├── terms.html  privacy.html
├── rooms/                  # 12 room detail pages
├── dining/                 # 5 restaurant pages
├── facilities/rain-spa.html
├── events/                 # weddings, meetings, socials
├── press/sustainability.html
├── assets/
│   ├── css/                # style.css, responsive.css
│   ├── js/                 # main.js, booking.js
│   ├── images/             # original hotel photography
│   └── favicon.svg
├── src/pages/              # page content fragments (source)
└── tools/build.py          # page assembler (dev tool)
```

## Rebuilding pages

Shared layout (top bar, navigation, footer, `<head>`) lives in `tools/build.py`.
Per-page body content lives in `src/pages/`. After editing either:

```bash
python3 tools/build.py
```

Fragments are authored with root-relative paths (`href="rooms/x.html"`,
`src="assets/images/x.jpg"`); the builder rewrites them for subdirectory pages.

## Booking engine

`booking.html` reproduces the original site's reservation flow:

1. **Dates & guests** — custom two-month range calendar, adults / children / rooms
2. **Room selection** — live room cards with rates
3. **Guest details** — validated contact form + special requests
4. **Payment method** — bank transfer / GCash / QR (details from `api/settings.php`)
5. **Proof of payment** — file upload → request received

## Backend (PHP + MySQL)

The `api/` folder implements the booking backend against MariaDB (`taal_vista`
database). With XAMPP running, the site is live at `http://localhost/taal/`.

| Endpoint           | Method | Purpose                              |
|--------------------|--------|--------------------------------------|
| `api/rooms.php`    | GET    | `{ ok, rooms[] }` — rates/availability |
| `api/settings.php` | GET    | `{ ok, settings }` — public site settings only |
| `api/book.php`     | POST   | `{ ok, ref, total }` — creates booking; **total computed server-side** |
| `api/proof.php`    | POST   | `{ ok }` — stores proof + sends emails |
| `api/contact.php`  | POST   | `{ ok }` — stores + emails the enquiry |

If the API is unreachable the frontend falls back gracefully (provisional
reference + mailto), so the site never breaks on static hosting.

### Install / reinstall

```bash
php api/install.php        # or open http://localhost/taal/api/install.php
```

Creates the DB schema, seeds settings + room rates, and prints a one-time
admin password. Make sure `uploads/` is writable by Apache (`daemon`).

## Admin dashboard — `/admin/`

Login at `http://localhost/taal/admin/` (credentials printed by the installer).

- **Bookings** — all reservation requests with status filter; detail view shows
  stay info, guest contact, the uploaded proof of payment, and lets you set the
  status to pending / confirmed / declined / cancelled.
- **Messages** — contact-form enquiries.
- **Rooms & Rates** — per-room cards: page title, booking label, wing, spec
  line, original/promo rates, bookable toggle, and photo upload. Photos are
  stored in the DB (`rooms.image_data`) and streamed via `api/room-img.php`
  (works on serverless too); uploads are compressed client-side. Changes are
  patched live onto the booking page, rooms index cards and room detail pages
  (hero, gallery, rate panel) via `applyRooms()` in `main.js`.
- **Settings**
  - *Payment*: bank name/branch/account, GCash name/number, QR image upload
  - *Contact*: reservations email, landline, mobile, WhatsApp, address —
    patched live across every page (top bar, footer, contact page, mobile menu)
  - *Social*: Facebook / Instagram / YouTube / X / Tripadvisor URLs —
    blank = icon hidden
  - *Email*: notification address + SMTP credentials

## Deploying to Vercel + TiDB

Vercel doesn't run PHP, so the repo ships **two interchangeable backends** behind
the same `api/*.php` URLs:

| Environment | Backend |
|---|---|
| Local XAMPP (`localhost/taal`) | PHP in `api/*.php` + `admin/*.php` |
| Vercel production | Node serverless functions in `api/*.js` + `api/admin/` |

`vercel.json` rewrites every `/api/*.php` URL to its Node function, and `/admin/*`
to the admin catch-all — the frontend never changes.

### One-time setup

```bash
# 1. Push to GitHub, then import the repo in Vercel (framework preset: Other).

# 2. Copy env template and fill in TiDB + SMTP + admin secret
cp .env.example .env

# 3. Create schema + seed data in TiDB (run locally once)
npm install
node scripts/setup-tidb.mjs       # prints the admin password once
```

### Environment variables (Vercel → Settings → Environment Variables)

`TIDB_HOST` `TIDB_PORT` `TIDB_USER` `TIDB_PASSWORD` `TIDB_DATABASE`
`SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` `SMTP_FROM_NAME`
`ADMIN_EMAIL` `ADMIN_SECRET` `ADMIN_USERNAME`

### Notes

- Proof-of-payment files are stored **inside TiDB** (`bookings.proof_data`) —
  private by default, streamed to admins via `/admin/proof.php`. Max upload 4 MB
  (Vercel request body limit).
- Admin URLs are identical to the PHP version: `/admin/login.php`, `/admin/index.php`, …
- Local preview of the serverless stack: `npm i -g vercel && vercel dev`.


When a guest submits proof of payment:

- **Guest** receives "Booking Request Received" with reference + stay details.
- **Admin email** (`admin_email` setting, default `troydates4@gmail.com`) receives
  the payment notification **with the proof file attached**.

Sending requires SMTP credentials. For Gmail:

1. Enable 2-Step Verification on the sending account.
2. Create an App Password → https://support.google.com/accounts/answer/185833
3. Enter `smtp.gmail.com` / `587` / your Gmail / the app password in
   **Admin → Settings → Email Notifications** (or `api/config.php`).

Without SMTP the server falls back to PHP `mail()`.

## Contact

- Reservations email: `reservations@taalvista-hotels.com` (used throughout)
- Phone: +63 2 7917 8225 · Mobile/WhatsApp: +63 917 809 1254
- Km 60, Aguinaldo Highway, Tagaytay City 4120, Philippines
