# BRIEFREADY — Zero-Assumption Scope Guard

> Turn vague project requests into clear, editable briefs—highlighting confirmed requirements, unclear wording, missing decisions, deliverables, and client-ready questions.

**Live Demo:** https://briefready-virid-seven.vercel.app  
**Team:** `shagun12mehta` (Solo — Shagun Mehta)

---

## The Problem
Freelancers and small teams frequently receive ambiguous project requests (e.g., *"Build a modern website quickly"*). Guessing unstated details leads to scope creep, unpaid rework, and misaligned expectations.

## Key Features (Round 2)
- **Zero-Login Instant Access:** Opens directly to the workspace—no sign-in required.
- **5-Step Guided Split-View Workspace:** Paste raw requests on the left; review `Requirements`, `Project Brief`, `Checklist`, and `Client Questions` in clean tabs on the right.
- **Evidence-Based Requirement Verification:** Classifies items as **Confirmed**, **Unclear**, or **Missing (`To be confirmed`)** with `High`/`Medium` priority badges. Clicking any item highlights its exact source quote in the original text.
- **Full Inline Editing & Clarifications:** Edit any requirement, change its status, or add clarification notes.
- **Professional `PROJECT BRIEF` Preview:** Client-ready summary table with 1-click **Copy Brief** and **Download PDF**.
- **Context-Aware Multiple-Choice Client Questions:** Generates jargon-free A/B/C questions tailored to the project topic, with **WhatsApp/Email** copy modes and an optional **Response Deadline & Auto-Cancel Tracker** (`localStorage`).

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Analysis Engine:** Deterministic TypeScript analyzer (`src/lib/analyzer.ts`) with `verifyQuoteInText()` quote-locking guardrail
- **Deployment:** Vercel

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

## AI Disclosure
AI assistance was used during planning, UI/UX iteration, and code drafting in accordance with event rules.
