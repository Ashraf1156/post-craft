# PostCraft — Product Requirements Document
### Version 1.0 · March 2026

---

## 1. Product Overview

**PostCraft** is a personalized AI social post generator for CS researchers, engineers, and open-source enthusiasts. A user drops a link — an arXiv paper, GitHub repository, technical article, or blog post — and PostCraft reads it, understands it in the context of the user's interests, and generates platform-optimized posts for LinkedIn and X (Twitter).

The product is opinionated: it is built for one kind of person — someone who follows CS research, cares about open-source tooling, and wants to share what they're learning without spending 30 minutes writing from scratch.

---

## 2. Problem Statement

Technical people find things worth sharing every day. But translating a dense research paper or a complex GitHub README into an engaging social post requires:
- Understanding the resource deeply
- Knowing what angle resonates with a given audience
- Knowing platform-specific formatting norms (LinkedIn vs X)
- Having time to actually write it well

Most people skip sharing entirely. PostCraft removes all friction between "I found this" and "I posted this."

---

## 3. Target User

**Primary:** CS researchers, ML engineers, open-source developers, and technical content creators who actively consume papers, tools, and articles and want to build a presence on LinkedIn and X.

**Interests profile (hardcoded into the AI persona):**
- AI/ML research (arXiv, NeurIPS, ICLR, ICML, ACL)
- Open-source developer tools and frameworks
- GitHub projects and releases
- Technical blog posts and newsletters (Substack, Towards Data Science, etc.)

---

## 4. Core User Flow

```
User pastes URL
      ↓
App fetches & reads the resource (via web search / fetch)
      ↓
AI generates: TL;DR → Key Takeaways → LinkedIn Post → X Post
      ↓
User views, edits, and copies posts
      ↓
Regenerate individual posts with a new angle, by showing the A/B  History | Regenerate covers the core need;  
```

---

## 5. Features In Scope

### 5.1 URL Input & Resource Reading
- Single URL input field supporting: arXiv, GitHub, blog articles, documentation pages, Hugging Face, Papers With Code
- AI uses web search to fetch and read the resource before generating output
- Graceful error handling for paywalled or unreachable URLs
- Enter key and button both trigger generation

---

### 5.2 TL;DR Summary Panel
A 2-line plain-English summary of the resource appears **before** the posts. This helps the user verify the AI understood the resource correctly before reading the generated posts.

**Display:** Card above the posts grid, labeled "What this is about."
**Format:** 2 sentences max. No jargon unless necessary. Written in neutral third person.
**Example:**
> *This paper introduces a new attention mechanism that reduces transformer memory usage by 40% without accuracy loss. It was published by researchers at MIT and benchmarked on standard NLP tasks.*

---

### 5.3 Key Takeaways Panel
A bulleted list of 3–5 insights extracted from the resource. These are the "things worth knowing" — not a summary, but the specific facts, numbers, claims, or capabilities that make the resource noteworthy.

**Display:** Expandable panel below TL;DR, collapsed by default.
**Format:** 3–5 bullet points, each 1 sentence. Prioritize: benchmarks, novelty claims, comparisons, release notes, use cases.
**Purpose:** User can scan these to decide which angle to highlight in their post, or quickly verify the AI read the resource correctly.

---

### 5.4 LinkedIn Post Generator
- Long-form post, 200–400 words
- Written in first person, as if the user is sharing genuine excitement
- Structure: Hook → Core Insight → Why It Matters → Call to Action
- 5–8 relevant hashtags appended at the end
- Technically accurate — specific numbers, method names, tool names are preserved
- Editable directly in the UI (contenteditable)
- Character counter with color warning (yellow >2700, red >3000)
- Copy to clipboard button
- "Open LinkedIn" button (uses LinkedIn share intent URL)
- Regenerate button for a fresh angle, with A/B history diff; 

---

### 5.5 X (Twitter) Post Generator
- Concise post, max 270 characters (leaves room for URL)
- Punchy opening hook
- 2–3 hashtags max
- Optional thread suggestion note in brackets at the end: `[Thread 🧵]`
- Editable directly in the UI
- Character counter (yellow >240, red >280)
- Copy to clipboard button
- "Open X" button (uses Twitter intent URL with pre-filled text)
- Regenerate button for a fresh angle, with A/B history diff

---

### 5.6 Regeneration
- Each post (LinkedIn, X) has its own ↻ Regenerate button
- Regeneration sends the same URL with instruction to take a **different angle** — not just reword, but find a new framing (e.g., first post focused on the benchmark, second post focuses on the use case)
- Regeneration does not reset the other post

---

### 5.7 Link History
- Last 8 generated URLs stored in localStorage
- Shown at the bottom of the page as clickable history items
- Clicking a history item repopulates the input and regenerates
- Timestamps shown as relative time ("2h ago", "yesterday")

---

### 5.8 Writing Style Memory *(AI-assisted, client-side)*

This is the most nuanced feature in scope. The goal: PostCraft gets better at writing posts **the way you write** over time.

**How it works — without a backend:**

Every time the user edits a generated post before copying, the app diffs the original generated text against the final edited version and extracts a "style delta." This delta is stored locally as a structured preference object.

```json
{
  "tone": "slightly more casual than formal",
  "emoji_usage": "minimal — only at start of key lines",
  "hashtag_style": "3-4 max, lowercase",
  "hook_pattern": "starts with a question or a stat",
  "avoids": ["'Excited to share'", "'Game-changer'", "excessive exclamation marks"],
  "preferred_length": "shorter than AI default"
}
```

This object is built incrementally. After 3+ edits, it's sent as a **system prompt addition** on every future generation call — so the AI naturally writes closer to the user's voice without any server needed.

**UI surface:**
- A "Your Style" card in settings (accessible from a ⚙ icon)
- Shows a plain-English summary of inferred preferences: *"You prefer shorter posts, minimal emojis, and hooks that start with a stat or question."*
- User can manually delete individual preference rules
- A "Reset style memory" button

**Why this works:** Gemini models respond accurately to explicit style constraints in the system prompt. By converting edit diffs into structured constraints, we get personalization without ML training, a server, or user accounts.

---

## 6. Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | Vanilla HTML/CSS/JS (single file) | Zero build step, fully portable, runs anywhere |
| AI Backend | Gemini API (`use latest gemini-model`) | Best-in-class instruction following; web search tool built in |
| Web Fetching | Gemini's `web_search_20250305` tool | Reads URLs natively; no proxy needed |
| Storage | `localStorage` | No backend needed for history + style memory |
| Hosting | Any static host (GitHub Pages, Netlify, Vercel) | Single HTML file |

**No backend. No database. No auth. No dependencies beyond the Anthropic API.**

---

## 7. API Design

### 7.1 Single API Call Per Generation

```
POST https://api.anthropic.com/v1/messages
Model: gemini latest model
Tools: [web_search_20250305]
```

**System prompt includes:**
- User interest profile (CS research, open-source, ML/AI)
- Platform-specific post format requirements
- Writing style memory preferences (if any exist in localStorage)

**User message:**
```
Fetch and read the content at this URL, then return a JSON object with:
- tldr (2 sentences)
- takeaways (array of 3-5 strings)
- linkedin (full post)
- twitter (full post)

URL: {url}
```

**Response parsed as JSON:**
```json
{
  "tldr": "...",
  "takeaways": ["...", "...", "..."],
  "linkedin": "...",
  "twitter": "..."
}
```

### 7.2 Style Memory Update (Client-side, no API call)

After user copies an edited post, the app compares original vs. edited text and appends a diff summary to the stored style preferences object. On next generation, this object is injected into the system prompt.

---

## 8. UI Layout

```
┌─────────────────────────────────────────┐
│  ✦ PostCraft                            │
│  tagline                                │
├─────────────────────────────────────────┤
│  [ URL input field ] [ Generate Posts ] │
│  [ interest pills ]                     │
├─────────────────────────────────────────┤
│  📋 TL;DR — What this is about          │
│  Two-line summary                       │
│  ▼ Key Takeaways (collapsed)            │
│    • ...  • ...  • ...                  │
├─────────────────────────────────────────┤
│  [in] LinkedIn Post                     │
│  ┌─────────────────────────────────┐    │
│  │ editable post text              │    │
│  └─────────────────────────────────┘    │
│  [Copy] [Open LinkedIn]      [↻ Regen]  │
├─────────────────────────────────────────┤
│  [𝕏] X Post                            │
│  ┌─────────────────────────────────┐    │
│  │ editable post text              │    │
│  └─────────────────────────────────┘    │
│  [Copy] [Open X]              [↻ Regen] │
├─────────────────────────────────────────┤
│  Recent Links                           │
│  arxiv.org/abs/2401.xxxxx    2h ago     │
│  github.com/owner/repo       yesterday  │
└─────────────────────────────────────────┘
```

---

## 9. Non-Functional Requirements

- **Response time:** Full generation (fetch + AI) should complete in under 15 seconds for most URLs
- **Offline behavior:** Show clear error if API is unreachable; history still browsable
- **Privacy:** No data sent to any server except the Anthropic API; no analytics; no tracking
- **Accessibility:** All interactive elements keyboard-navigable; sufficient color contrast
- **Mobile:** Fully usable on mobile browsers; URL input and copy buttons work on iOS/Android

---

## 10. Success Metrics (Personal Use)

Since this is a personal tool, success is qualitative:
- User pastes a link and gets a post they'd actually send within 2 minutes
- After 10 uses, generated posts require fewer edits than the first use (style memory working)
- User stops opening a blank LinkedIn compose box and writing from scratch

---

## 11. Build Sequence

| Phase | What to Build |
|---|---|
| **Phase 1** | URL input → API call → LinkedIn + X posts rendered |
| **Phase 2** | TL;DR panel + Key Takeaways panel |
| **Phase 3** | Regeneration per post with A/B History|
| **Phase 4** | Link history (localStorage) |
| **Phase 5** | Style memory — edit diffing + system prompt injection |
| **Phase 6** | Polish: animations, mobile layout, error states |

---

*This PRD is for a single-user personal tool. No multi-tenancy, no SaaS pricing, no team features. Build it fast, use it daily.*



# To run this code you need to install the following dependencies:
# pip install google-genai

import os
from google import genai
from google.genai import types


def generate():
    client = genai.Client(
        api_key=os.environ.get("GEMINI_API_KEY"),
    )

    model = "gemini-3-flash-preview"
    contents = [
        types.Content(
            role="user",
            parts=[
                types.Part.from_text(text="""INSERT_INPUT_HERE"""),
            ],
        ),
    ]
    tools = [
        types.Tool(url_context=types.UrlContext()),
        types.Tool(googleSearch=types.GoogleSearch(
        )),
    ]
    generate_content_config = types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(
            thinking_level="HIGH",
        ),
        tools=tools,
        response_mime_type="application/json",
    )

    for chunk in client.models.generate_content_stream(
        model=model,
        contents=contents,
        config=generate_content_config,
    ):
        print(chunk.text, end="")

if __name__ == "__main__":
    generate()


