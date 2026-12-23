# Codrax Academy website

Static site for Codrax Academy (codraxacademy.com) — online programming and
software-engineering courses in India. No build step: open `index.html` with
Live Server or any static host (GitHub Pages compatible).

Leadership: Shaik Umar Farooq — Founder; Shaik Shamiulla — Co-founder.

## Courses and launch-offer fees (inclusive of taxes)

Launch fees are shown against the regular fee; the regular fee applies after
the launch offer ends.

| Course | Launch fee | Regular fee | You save |
| --- | ---: | ---: | ---: |
| Java Backend Development (Java + SQL + Spring Boot + Git & GitHub) | ₹16,749 | ₹25,000 | ₹8,251 (33% off) |
| Data Structures & Algorithms | ₹7,999 | ₹11,999 | ₹4,000 (33% off) |
| HTML & CSS | ₹2,999 | ₹4,499 | ₹1,500 (33% off) |
| Git & GitHub | ₹1,999 | ₹2,999 | ₹1,000 (33% off) |
| Low-Level Design (coming soon) | ₹5,499 | ₹8,199 | ₹2,700 (33% off) |
| High-Level Design (coming soon) | ₹9,999 | ₹15,000 | ₹5,001 (33% off) |
| AI & Agents (coming soon) | ₹3,999 | ₹5,999 | ₹2,000 (33% off) |
| Python & Data Foundations (coming soon) | To be announced | — | — |
| Complete Developer Package | ₹21,999 | ₹49,697 | ₹27,698 (56% off) |

Package includes Java Backend + DSA + LLD + HTML & CSS (separately ₹33,246 at
launch fees, saving a further ₹11,247; about 6–7 months).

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
