# PostCraft

PostCraft is a lightning-fast, static React application that instantly transforms any URL (arXiv papers, GitHub repositories, or technical articles) into platform-optimized social media posts for LinkedIn and X (Twitter).

![PostCraft Demo](./public/og-image.png)

## Features

- **True BYOK (Bring Your Own Key)**: Your API keys and data are stored 100% locally in your browser's `localStorage`. Zero server-side tracking, zero data collection.
- **Provider Choice**:
  - **OpenRouter Cloud**: Access 300+ models from OpenAI, Anthropic, Meta, Mistral, Google, and more.
  - **Ollama Local**: Run 100% private, offline inference using local models like `llama3.2`.
- **Smart Free Tier Filter**: Built-in toggle to view and select from OpenRouter's 25+ free models.
- **Daily Rate Limiting Counter**: Locally tracks your OpenRouter free tier usage (50 requests/day).
- **Style Memory Memory**: PostCraft learns your writing style. Edit a generated post, and the app saves your stylistic choices for future generations.
- **Instant Client-Side URL Fetching**: Uses Jina Reader API to cleanly extract markdown from URLs entirely client-side.

## Tech Stack

- **React 18** (Vite)
- **Vanilla CSS** (No utility classes)
- **100% Static HTML/JS/CSS** (Deploy anywhere)

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Deployment
PostCraft is fully static and production-ready. You can deploy the `dist/` folder to Vercel, Netlify, GitHub Pages, or any static file host in seconds. No backend required.
