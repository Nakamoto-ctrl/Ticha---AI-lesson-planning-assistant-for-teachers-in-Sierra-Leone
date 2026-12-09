# Note for Judges — Interactive Demo of Ticha

![Ticha — Lesson plans that know your classroom](images/00-ticha-banner.png)

Welcome! To make reviewing **Ticha** (*"Lesson plans that know your classroom"*, a KYIC prototype for primary and junior secondary teachers in Sierra Leone) as quick and effortless as possible, this folder includes both a **standalone interactive HTML demo** and a **visual walkthrough of key features**.

## How to Open the Interactive Demo (No Setup or API Key Needed)

1. Open **`demo/index.html`** in any web browser (Chrome, Safari, Firefox, or Edge — on laptop or phone).
   - If you cloned or downloaded this repository, simply **double-click `demo/index.html`**.
   - If GitHub Pages is enabled for this repository, open `/demo/` directly in your browser.
2. It runs **100% locally and offline** with zero installation, zero build tools, and no API key required.

---

## Feature Walkthrough (Screenshots & Previews)

All feature images are stored in [`demo/images/`](./images/).

### 1. WhatsApp-Style Guided Chat & Voice Topic Input
One question at a time with large tap buttons (Class, Subject, Topic with optional voice input, Lesson length, Number of pupils, Materials, and Multi-grade) built for cheap Android phones and slow connections.

<img src="images/01-guided-chat.jpg" alt="Ticha WhatsApp-style guided chat flow" width="320" />

### 2. Classroom-Aware Sierra Leone Lesson Plans & Teacher Tools
Concise, scannable plans grounded in `curriculum.txt`, adapted to class size (including 50+ pupils) and low-cost local materials (stones, bottle tops, leaves, Leones, local markets), with one-tap **Copy**, **Save as PDF**, and **Read aloud**.

<img src="images/02-lesson-plan-and-tools.svg" alt="Ticha generated lesson plan with Copy, Save as PDF, and Read aloud" width="360" />

### 3. One-Tap Refinements & Krio (Beta) Support
Teachers can refine any draft immediately using quick-reply buttons: **Simpler language**, **Shorter**, **More practice questions**, **Multi-grade version**, **Explain in Krio (beta)**, or start a **New lesson**.

<img src="images/03-krio-and-quick-replies.jpg" alt="Ticha Krio beta adaptation and quick-reply refinement buttons" width="320" />

### 4. Anonymous 1–5 Star Evaluation & Print-Friendly PDF Sheet
Each plan includes an inline anonymous rating card (1–5 stars, curriculum/usability ticks, and optional note with zero personal data) plus a clean printable PDF layout topped with the **Ticha** logo.

![Anonymous rating card and printable Ticha PDF sheet](images/04-rating-and-pdf.svg)

### 5. Hidden `/admin` Evaluation Dashboard & CSV Export
Visit `/admin` in the live app (or click **About → Open Evaluation Admin Log (/admin)** inside `demo/index.html`, or open `demo/index.html?admin=1`) to inspect anonymous teacher ratings, average scores, edit-button usage, and export all rows as CSV.

![Ticha hidden /admin evaluation log dashboard and CSV export](images/05-admin-dashboard-csv.svg)

---

## What to Try in 2 Minutes Inside `demo/index.html`

1. Tap through a full lesson setup (**Primary 4 → Mathematics → Adding fractions → 40 min → Over 50 → Chalk and board only → No**).
2. Try **"Explain in Krio (beta)"**, **"Multi-grade version"**, or **"Shorter"**.
3. Test **Copy**, **Save as PDF**, and **Read aloud**.
4. Try typing an off-topic question (e.g. `"Who won the football match?"`) to see the lesson-planning guardrail.
5. Submit a **1–5 star rating**, then open **About → Open Evaluation Admin Log (/admin)** and click **Export CSV**.

## Live Gemini App vs. Offline Demo

- **`demo/index.html`** uses a lightweight built-in classroom generator so any judge can interact with the full UI and evaluation loop offline without configuring a Gemini API key.
- The **full-stack application** (`server.ts` + `src/`) connects to the Gemini API on the server using `GEMINI_API_KEY`, grounds every plan directly in `curriculum.txt`, enforces per-session rate limiting, and installs as an offline-capable PWA.
