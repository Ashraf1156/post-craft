// ─── LocalStorage keys ───────────────────────────────────
const KEYS = {
    API_KEY: 'pc_api_key',
    HISTORY: 'pc_history',
    STYLE: 'pc_style',
    PROVIDER: 'pc_provider',
    OPENROUTER_MODEL: 'pc_or_model',
    OLLAMA_HOST: 'pc_ollama_host',
    OLLAMA_MODEL: 'pc_ollama_model',
    OR_REQ_DATE: 'pc_or_req_date',   // YYYY-MM-DD of last tracked day
    OR_REQ_COUNT: 'pc_or_req_count', // requests used today
};

export const FREE_DAILY_LIMIT = 50; // OpenRouter free tier

export const storage = {
    getApiKey: () => localStorage.getItem(KEYS.API_KEY) || '',
    setApiKey: (k) => localStorage.setItem(KEYS.API_KEY, k),
    removeApiKey: () => localStorage.removeItem(KEYS.API_KEY),

    getHistory: () => JSON.parse(localStorage.getItem(KEYS.HISTORY) || '[]'),
    setHistory: (h) => localStorage.setItem(KEYS.HISTORY, JSON.stringify(h)),

    getStyle: () => JSON.parse(localStorage.getItem(KEYS.STYLE) || '{"editCount":0,"rules":{}}'),
    setStyle: (s) => localStorage.setItem(KEYS.STYLE, JSON.stringify(s)),
    resetStyle: () => localStorage.setItem(KEYS.STYLE, JSON.stringify({ editCount: 0, rules: {} })),

    getProvider: () => {
        const p = localStorage.getItem(KEYS.PROVIDER);
        if (p === 'mistral') { localStorage.setItem(KEYS.PROVIDER, 'openrouter'); return 'openrouter'; }
        return p || 'openrouter';
    },
    setProvider: (p) => localStorage.setItem(KEYS.PROVIDER, p),

    getOpenRouterModel: () =>
        localStorage.getItem(KEYS.OPENROUTER_MODEL) || 'meta-llama/llama-3.1-8b-instruct:free',
    setOpenRouterModel: (m) => localStorage.setItem(KEYS.OPENROUTER_MODEL, m),

    getOllamaHost: () => localStorage.getItem(KEYS.OLLAMA_HOST) || 'http://localhost:11434',
    setOllamaHost: (h) => localStorage.setItem(KEYS.OLLAMA_HOST, h),
    getOllamaModel: () => localStorage.getItem(KEYS.OLLAMA_MODEL) || 'llama3.2',
    setOllamaModel: (m) => localStorage.setItem(KEYS.OLLAMA_MODEL, m),

    // ─── Daily request tracking ─────────────────────────────
    getOrRequestsToday: () => {
        const today = new Date().toISOString().slice(0, 10);
        const lastDate = localStorage.getItem(KEYS.OR_REQ_DATE) || '';
        if (lastDate !== today) {
            // New day — auto-reset
            localStorage.setItem(KEYS.OR_REQ_DATE, today);
            localStorage.setItem(KEYS.OR_REQ_COUNT, '0');
            return 0;
        }
        return parseInt(localStorage.getItem(KEYS.OR_REQ_COUNT) || '0', 10);
    },
    incrementOrRequests: () => {
        const today = new Date().toISOString().slice(0, 10);
        localStorage.setItem(KEYS.OR_REQ_DATE, today);
        const next = parseInt(localStorage.getItem(KEYS.OR_REQ_COUNT) || '0', 10) + 1;
        localStorage.setItem(KEYS.OR_REQ_COUNT, String(next));
        return next;
    },
};

export function addToHistory(url) {
    const hist = storage.getHistory().filter((h) => h.url !== url);
    hist.unshift({ url, ts: Date.now() });
    storage.setHistory(hist.slice(0, 8));
}

export function relativeTime(ts) {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    if (min < 2) return 'just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const days = Math.floor(hr / 24);
    if (days === 1) return 'yesterday';
    return `${days}d ago`;
}
