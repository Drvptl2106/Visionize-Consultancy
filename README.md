# Visionize website

A plain static site: no build step, no framework, no tracking. About 20 KB in total.

| File | What |
|---|---|
| `index.html` | Home: hero with before/after demo, what we are/aren't, services, admin cost calculator (£/₹), how we work, built to last, why us, testimonials (placeholders), call to action |
| `contact.html` | Contact form + email + booking link |
| `privacy.html` | Short privacy notice (UK GDPR / India DPDP Act) |
| `assets/styles.css` | All styles (mobile-first) |
| `assets/site.js` | Contact form, demo, calculator, and the motion layer (smooth scroll, stacking cards, spring glow, magnetic buttons) |
| `assets/vendor/lenis.min.js` | Lenis 1.1.13 smooth scroll (MIT), self-hosted |
| `assets/logo.svg`, `favicon.svg` | Logo (orange V), redrawn as SVG from the LinkedIn page |

## Before going live: replace the placeholders

Search the project for these and replace them:

| Placeholder | Replace with | Where |
|---|---|---|
| `hello@YOUR-DOMAIN` | Your email address | all pages, `contact.html` form `data-email` |
| `YOUR-DOMAIN` | Your domain, e.g. `visionize.co.uk` | canonical/og tags, `robots.txt`, `sitemap.xml` |
| `https://FORM-ENDPOINT` | Your form service URL (e.g. a free Formspree form) | `contact.html` (`action` and `data-endpoint`) |
| `https://BOOKING-LINK` | Your Calendly / Cal.com / Google booking page | `contact.html` |
| "Photo" circle | Your photo | `index.html`, Why us section |
| `[Client quote goes here]` etc. | Real testimonials, with permission | `index.html`, What clients say |
| `[DATE]`, `[name your providers]`, `[12 months: confirm]` | Your details | `privacy.html` |

Until the form endpoint is set, the contact form still works: it opens the visitor's
email app with their answers filled in, addressed to your email.

## Publish

GitHub Pages: Settings → Pages → Deploy from a branch → pick the branch and `/ (root)`.
Netlify or Cloudflare Pages also work: drag the folder in, no build command.

## Colours

Orange `#FC6704` (logo, buttons), charcoal `#241F1B` (text, dark sections), deeper orange `#BF4B00` for orange text and links so it stays readable.

## Motion

The stacking cards and spring mouse-follow are inspired by Skiper UI (Skiper 16 and Skiper 61), rebuilt in plain JavaScript. All motion switches off for visitors who set "reduce motion" on their device, and the mouse effects are off on touch screens.
