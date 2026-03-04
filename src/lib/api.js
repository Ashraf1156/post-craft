const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';
const JINA_READER = 'https://r.jina.ai/';

// ─── Fetch URL content via Jina AI Reader ────────────────
export async function fetchUrlContent(url) {
    const jinaUrl = `${JINA_READER}${encodeURIComponent(url)}`;
    const res = await fetch(jinaUrl, { headers: { Accept: 'text/plain' } });
    if (!res.ok)
        throw new Error(
            `Could not read the URL (${res.status}). It may be paywalled or unreachable.`
        );
    const text = await res.text();
    return text.slice(0, 6000);
}

// ─── Fetch available models from OpenRouter ──────────────
export async function fetchOpenRouterModels(apiKey) {
    const res = await fetch(OPENROUTER_MODELS_URL, {
        headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error(`Failed to fetch models (${res.status})`);
    const data = await res.json();
    return (data.data || []).map((m) => ({
        id: m.id,
        name: m.name || m.id,
        isFree: m.pricing?.prompt === '0' || m.pricing?.prompt === 0,
    }));
}

// ─── Build messages (shared across providers) ────────────
function buildMessages(urlContent, url, options = {}) {
    const { angle = null, platform = null, stylePrompt = '' } = options;

    const systemPrompt = `You are PostCraft, an expert social media copywriter specializing in CS research, ML/AI, open-source tools, and developer content.

The person you're writing for:
- Follows AI/ML research (arXiv, NeurIPS, ICLR, ICML, ACL)
- Cares about open-source developer tools and frameworks
- Tracks GitHub projects and releases
- Reads technical blogs and newsletters

Platform formats:
- LinkedIn: 200-400 words, first person, genuine excitement. Structure: Hook → Core Insight → Why It Matters → Call to Action. 5-8 relevant hashtags at end. Preserve specific numbers, benchmarks, method names.
- X/Twitter: Max 270 characters. Punchy hook. 2-3 hashtags max. Add [Thread 🧵] at end if topic warrants it.
${stylePrompt}

CRITICAL: Respond with ONLY a valid JSON object. No markdown fences, no explanation.`;

    let userMessage;
    if (platform && angle) {
        const platformName = platform === 'linkedin' ? 'LinkedIn' : 'X (Twitter)';
        const jsonShape =
            platform === 'linkedin'
                ? '{"linkedin":"<full post>","tldr":"","takeaways":[],"twitter":""}'
                : '{"twitter":"<full post>","tldr":"","takeaways":[],"linkedin":""}';
        userMessage = `Here is the content from ${url}:\n\n${urlContent}\n\n---\n\nGenerate a NEW ${platformName} post with a DIFFERENT ANGLE than before.\nPrevious angle: "${angle.slice(0, 300)}"\nFind a completely different framing.\n\nReturn ONLY this JSON:\n${jsonShape}`;
    } else {
        userMessage = `Here is the content from ${url}:\n\n${urlContent}\n\n---\n\nReturn a JSON object with exactly these keys:\n- tldr: 2-sentence plain-English summary\n- takeaways: array of 3-5 strings (one sentence each — benchmarks, novelty, comparisons, use cases)\n- linkedin: full LinkedIn post (200-400 words, Hook→Insight→Why It Matters→CTA, 5-8 hashtags)\n- twitter: X post (max 270 chars, punchy hook, 2-3 hashtags, [Thread 🧵] if warranted)\n\nJSON only.`;
    }

    return [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
    ];
}

// ─── Parse JSON from model response ──────────────────────
function parseJsonResponse(raw) {
    if (!raw) throw new Error('No content returned from AI. Please try again.');
    const clean = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    try {
        return JSON.parse(clean);
    } catch {
        const match = clean.match(/\{[\s\S]*\}/);
        if (match) {
            try { return JSON.parse(match[0]); } catch { }
        }
        throw new Error('Could not parse AI response as JSON. Try a different model or try again.');
    }
}

// ─── OpenRouter ───────────────────────────────────────────
export async function callOpenRouter(apiKey, model, urlContent, url, options = {}) {
    const messages = buildMessages(urlContent, url, options);

    const res = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': window.location.origin,
            'X-Title': 'PostCraft',
        },
        body: JSON.stringify({
            model,
            messages,
            response_format: { type: 'json_object' },
            temperature: 0.75,
        }),
    });

    if (!res.ok) {
        let msg = `OpenRouter error (${res.status})`;
        try {
            const e = await res.json();
            msg = e.error?.message || e.message || msg;
        } catch { }
        if (res.status === 401) msg = 'Invalid OpenRouter API key. Check and re-enter it.';
        else if (res.status === 402) msg = 'OpenRouter credits insufficient. Add credits at openrouter.ai.';
        else if (res.status === 429) msg = `Rate limited: ${msg}`;
        else if (res.status === 404) msg = `Model "${model}" not found on OpenRouter.`;
        throw new Error(msg);
    }

    const data = await res.json();

    // OpenRouter may return an error inside a 200 response (e.g. model unavailable)
    if (data.error) throw new Error(data.error.message || 'OpenRouter returned an error.');

    return parseJsonResponse(data.choices?.[0]?.message?.content);
}

// ─── Ollama (local) ───────────────────────────────────────
export async function callOllama(host, model, urlContent, url, options = {}) {
    const messages = buildMessages(urlContent, url, options);
    const base = (host || 'http://localhost:11434').replace(/\/$/, '');

    let res;
    try {
        res = await fetch(`${base}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model,
                messages,
                response_format: { type: 'json_object' },
                temperature: 0.75,
                stream: false,
            }),
        });
    } catch (networkErr) {
        throw new Error(
            `Cannot reach Ollama at ${base}. Make sure it's running with CORS enabled: OLLAMA_ORIGINS="*" ollama serve`
        );
    }

    if (!res.ok) {
        let msg = `Ollama error (${res.status})`;
        try {
            const e = await res.json();
            msg = e.error || e.message || msg;
        } catch { }
        if (res.status === 404) msg = `Model "${model}" not found locally. Run: ollama pull ${model}`;
        throw new Error(msg);
    }

    const data = await res.json();
    return parseJsonResponse(data.choices?.[0]?.message?.content);
}

// ─── Unified entry point ──────────────────────────────────
export async function callApiProvider(providerConfig, urlContent, url, options = {}) {
    const { provider, apiKey, openrouterModel, ollamaHost, ollamaModel } = providerConfig;
    if (provider === 'ollama') {
        return callOllama(ollamaHost, ollamaModel, urlContent, url, options);
    }
    // openrouter
    return callOpenRouter(apiKey, openrouterModel, urlContent, url, options);
}
