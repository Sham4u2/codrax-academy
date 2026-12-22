# Codrax Academy website

Static site for Codrax Academy (codraxacademy.com) — online programming and
software-engineering courses in India. No build step: open `index.html` with
Live Server or any static host (GitHub Pages compatible).

Leadership: Shaik Umar Farooq — Founder; Shaik Shamiulla — Co-founder.

## Courses and launch fees (inclusive of taxes)

- Java Backend Development (Java + SQL + Spring Boot + Git & GitHub): ₹16,749 — about 2.5 months
- Data Structures & Algorithms: ₹7,999 — 2 months
- HTML & CSS: ₹2,999 — 1 month
- Git & GitHub: ₹1,999 — 2 weeks
- Low-Level Design: ₹5,499 — 2 months (coming soon, faculty to be confirmed)
- High-Level Design: ₹9,999 — 2 months (coming soon)
- AI & Agents: ₹3,999 — 21 days (coming soon)
- Python & Data Foundations: fee to be announced (coming soon)
- Complete Developer Package: ₹21,999 (Java Backend + DSA + LLD + HTML & CSS;
  separately ₹33,246, saving ₹11,247; about 6–7 months)

Coming-soon courses take no payment until faculty and batch dates are confirmed.

## Policies

- Refund: full refund before batch start; pro-rata within the first 7 days;
  full refund if Codrax cancels the batch. See `terms.html#refunds`.
- Certificate: Certificate of Completion from Codrax Academy after completing
  the course and capstone project. A skill certificate, not a degree/diploma.
  No UGC/AICTE approval is claimed.

## Structure

- `course-data.js` — single source for catalogue data (fees, durations, status)
- `style.css` — design system with light/dark themes (dark-violet accent)
- `site.js` — theme toggle, mobile menu, enquiry form (mailto/WhatsApp)
- `chatbot.js` — local FAQ assistant over `course-data.js`
- `_archive/` — retired dashboard prototype and old renderers; do not deploy

Student login/dashboard is not live yet; `login.html` and `dashboard.html`
show a "coming soon" page.

## Contact

Email: codraxacademy@gmail.com · Phone/WhatsApp: +91 70754 05512
