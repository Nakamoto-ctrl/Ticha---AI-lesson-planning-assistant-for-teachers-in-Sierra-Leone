# Ticha — Lesson plans that know your classroom

![Ticha — Lesson plans that know your classroom](demo/images/00-ticha-banner.png)

A mobile-first, lightweight WhatsApp-style AI lesson-planning assistant prototype from **KYIC** for primary (Primary 1–6) and junior secondary (JSS 1–3) teachers in Sierra Leone.

---

## Note for Judges: Open the Interactive Demo & Feature Gallery

If you want to review **Ticha** immediately without installing dependencies or setting an API key:

1. Open **[`demo/index.html`](./demo/index.html)** directly in any browser (download/clone the repo and double-click `demo/index.html`).
2. Read **[`demo/JUDGES_NOTE.md`](./demo/JUDGES_NOTE.md)** for a 2-minute interactive walkthrough and full visual tour of every feature.
3. Browse feature previews directly in **[`demo/images/`](./demo/images/)**:
   - [`01-guided-chat.jpg`](./demo/images/01-guided-chat.jpg) — WhatsApp-style guided flow & voice input
   - [`02-lesson-plan-and-tools.svg`](./demo/images/02-lesson-plan-and-tools.svg) — Sierra Leone classroom plan with Copy, Save as PDF & Read aloud
   - [`03-krio-and-quick-replies.jpg`](./demo/images/03-krio-and-quick-replies.jpg) — Krio (beta), Multi-grade & one-tap refinement buttons
   - [`04-rating-and-pdf.svg`](./demo/images/04-rating-and-pdf.svg) — Anonymous 1–5 star evaluation & print-friendly PDF layout
   - [`05-admin-dashboard-csv.svg`](./demo/images/05-admin-dashboard-csv.svg) — Hidden `/admin` evaluation dashboard & CSV export

---

## Running the Full Gemini-Powered App

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in your environment (see `.env.example`).
3. Paste official Sierra Leone MBSSE syllabus content into `curriculum.txt` (an initial sample reference is already included).
4. Start the app on port `3000`:
   ```bash
   npm run dev
   ```
5. Visit `/admin` to view anonymous teacher ratings stored in `localStorage` and export them as CSV.

> *Ticha is a prototype from KYIC for evaluation. Plans are AI-generated drafts and must be reviewed by the teacher. Do not enter children's names or personal information.*
