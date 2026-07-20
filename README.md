# DocuBrief — AI Document Summarizer

Paste text or upload a `.txt`/`.pdf` file, choose a summary style, and get a
streaming AI-generated summary powered by Google Gemini.

- **Frontend:** Next.js (App Router) + Tailwind CSS
- **Backend:** Next.js API Route (`app/api/summarize/route.js`) — keeps the
  Gemini API key server-side only
- **AI:** Google Gemini API (`gemini-1.5-flash`, free tier)
- **Deployment:** Vercel (free tier, no credit card required)

---

## 1. Get a free Gemini API key

1. Go to https://aistudio.google.com/apikey
2. Sign in with a Google account.
3. Click **Create API key** and copy it. This is free — no credit card needed.

Keep this key private. It goes in an environment variable, never in code.

---

## 2. Run it locally

You'll need [Node.js](https://nodejs.org) 18+ installed.

```bash
# 1. Install dependencies
npm install

# 2. Set up your environment variable
cp .env.local.example .env.local
# then open .env.local and paste your real Gemini key in place of the placeholder

# 3. Start the dev server
npm run dev
```

Open http://localhost:3000 — paste some text and click **Summarize**.

---

## 3. Push it to GitHub

```bash
git init
git add .
git commit -m "Initial commit: DocuBrief"
```

Create a new empty repository on GitHub (no README/license, so it stays
empty), then:

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

Your `.env.local` will **not** be pushed — it's excluded by `.gitignore`.
That's intentional; the real key only ever lives in Vercel's environment
variables (next step) and on your own machine.

---

## 4. Deploy to Vercel

1. Go to https://vercel.com and sign up/log in (GitHub login is easiest — no
   credit card required for the free Hobby plan).
2. Click **Add New → Project**, then **Import** the GitHub repo you just
   pushed.
3. Vercel auto-detects Next.js — leave the build settings as default.
4. Before deploying, open **Environment Variables** and add:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** your real Gemini key
   - **Environment:** Production, Preview, and Development (select all)
5. Click **Deploy**. After ~1-2 minutes you'll get a live URL like:
   `https://docubrief-yourname.vercel.app`

That URL is your public, live application — paste it into your Project
Concept Note and Project Report.

### Redeploying after changes

Any time you `git push` to `main`, Vercel automatically rebuilds and
redeploys. No manual steps needed.

---

## 5. Verify it works end-to-end

- [ ] Paste a paragraph of text → click Summarize → summary streams in
- [ ] Upload a `.txt` file → text populates → Summarize works
- [ ] Upload a `.pdf` file → text is extracted → Summarize works
      *(if a PDF is a scanned image with no real text layer, extraction will
      fail with a clear message — that's expected; paste the text instead)*
- [ ] Toggle between **Bullets** and **Paragraph** styles
- [ ] Copy and Download buttons work on the summary
- [ ] Open the live Vercel URL on your phone — layout should be responsive

---

## 6. Cost & safety notes

- Gemini's free tier has generous rate limits for a project like this, and
  requires no credit card.
- Vercel's Hobby (free) tier is enough for this project — no credit card
  required either.
- The API key never appears in frontend code, browser network responses, or
  git history — it's read server-side only via `process.env.GEMINI_API_KEY`.

---

## Project structure

```
docubrief/
├── app/
│   ├── api/summarize/route.js   # backend: calls Gemini, streams response
│   ├── lib/extractPdfText.js    # client-side PDF text extraction
│   ├── layout.js                # root layout + metadata
│   ├── page.js                  # main UI (input + streaming output)
│   └── globals.css              # design tokens, fonts, base styles
├── .env.local.example           # template for your API key
├── .gitignore
├── next.config.mjs
├── postcss.config.js
├── tailwind.config.js
└── package.json
```
