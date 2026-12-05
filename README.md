# Morrow

A calm, responsive AI chat app built with Next.js, React, and Tailwind CSS. Morrow uses the Gemini API for general-purpose answers, keeps the current conversation in browser storage, and renders assistant replies as Markdown.

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and add a Gemini API key:

   ```env
   GEMINI_API_KEY=your-gemini-api-key
   ```

   Create a key in [Google AI Studio](https://aistudio.google.com/apikey). The key is read only by the server-side chat route and must not use a `NEXT_PUBLIC_` prefix.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

## How it works

- `src/app/page.js` provides the responsive chat interface, suggestion prompts, loading and error states, and restores the current thread from local storage.
- `src/app/api/chat/route.js` validates the conversation, adds Morrow's system prompt, and calls Gemini 3.5 Flash Lite with the API key held on the server.
- Replies are rendered with `react-markdown` and GitHub Flavored Markdown support.

## Checks

```bash
npm run lint
npm run build
```
