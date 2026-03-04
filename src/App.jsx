import { useState, useCallback } from 'react';
import Header from './components/Header.jsx';
import ProviderSelector from './components/ProviderSelector.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import TldrCard from './components/TldrCard.jsx';
import PostCard from './components/PostCard.jsx';
import HistorySection from './components/HistorySection.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import { storage, addToHistory } from './lib/storage.js';
import { fetchUrlContent, callApiProvider } from './lib/api.js';
import { buildStylePrompt } from './lib/styleMemory.js';

// ─── Load initial provider config from storage ────────────
function loadProviderConfig() {
    return {
        provider: storage.getProvider(),
        apiKey: storage.getApiKey(),
        openrouterModel: storage.getOpenRouterModel(),
        ollamaHost: storage.getOllamaHost(),
        ollamaModel: storage.getOllamaModel(),
    };
}

export default function App() {
    // ─── Provider config ───────────────────────────────────
    const [providerConfig, setProviderConfig] = useState(loadProviderConfig);

    // ─── URL Input ─────────────────────────────────────────
    const [url, setUrl] = useState('');

    // ─── Generation state ──────────────────────────────────
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');

    // ─── Output ────────────────────────────────────────────
    const [tldr, setTldr] = useState('');
    const [takeaways, setTakeaways] = useState([]);
    const [linkedin, setLinkedin] = useState('');
    const [linkedinOriginal, setLinkedinOriginal] = useState('');
    const [linkedinHistory, setLinkedinHistory] = useState([]);
    const [x, setX] = useState('');
    const [xOriginal, setXOriginal] = useState('');
    const [xHistory, setXHistory] = useState([]);
    const [regenLoading, setRegenLoading] = useState({ linkedin: false, x: false });

    // ─── UI ────────────────────────────────────────────────
    const [showSettings, setShowSettings] = useState(false);
    const [currentUrl, setCurrentUrl] = useState('');
    const linkHistory = storage.getHistory();
    const [requestsUsed, setRequestsUsed] = useState(() => storage.getOrRequestsToday());

    // ─── Generate / Regen ──────────────────────────────────
    const generate = useCallback(
        async (targetUrl, options = {}) => {
            const { platform = null, angle = null, isRegen = false } = options;

            // Validate provider config
            const cfg = providerConfig;
            if (cfg.provider === 'mistral' && !cfg.apiKey) {
                setError('Please enter your Mistral API key.');
                return;
            }
            if (cfg.provider === 'openrouter' && !cfg.apiKey) {
                setError('Please enter your OpenRouter API key.');
                return;
            }
            if (cfg.provider === 'ollama' && !cfg.ollamaModel.trim()) {
                setError('Please enter an Ollama model name (e.g. llama3.2).');
                return;
            }
            if (!targetUrl) return;

            if (!isRegen) {
                setLoading(true);
                setError('');
                setTldr('');
                setTakeaways([]);
                setLinkedin('');
                setLinkedinOriginal('');
                setLinkedinHistory([]);
                setX('');
                setXOriginal('');
                setXHistory([]);
                setCurrentUrl(targetUrl);
            } else {
                setRegenLoading((r) => ({ ...r, [platform]: true }));
            }

            try {
                // Step 1: Fetch URL content via Jina Reader
                if (!isRegen) setStatus('📡 Reading URL…');
                const urlContent = await fetchUrlContent(targetUrl);

                // Step 2: Call the selected AI provider
                const providerLabel = cfg.provider === 'ollama'
                    ? `🦙 ${cfg.ollamaModel}`
                    : `☁ ${cfg.openrouterModel?.split('/').pop() || 'OpenRouter'}`;
                if (!isRegen) setStatus(`${providerLabel} generating posts…`);

                const stylePrompt = buildStylePrompt(storage.getStyle());
                const result = await callApiProvider(cfg, urlContent, targetUrl, {
                    angle,
                    platform,
                    stylePrompt,
                });

                if (!isRegen) {
                    if (result.tldr) setTldr(result.tldr);
                    if (result.takeaways?.length) setTakeaways(result.takeaways);
                    if (result.linkedin) { setLinkedin(result.linkedin); setLinkedinOriginal(result.linkedin); }
                    if (result.twitter) { setX(result.twitter); setXOriginal(result.twitter); }
                    addToHistory(targetUrl);
                } else if (platform === 'linkedin') {
                    setLinkedinHistory((h) => [linkedin, ...h].slice(0, 5));
                    const text = result.linkedin || result.twitter || '';
                    setLinkedin(text);
                    setLinkedinOriginal(text);
                } else {
                    setXHistory((h) => [x, ...h].slice(0, 5));
                    const text = result.twitter || result.linkedin || '';
                    setX(text);
                    setXOriginal(text);
                }

                // Track daily usage for OpenRouter free tier
                if (cfg.provider === 'openrouter') {
                    const newCount = storage.incrementOrRequests();
                    setRequestsUsed(newCount);
                }

                setStatus('');
                setError('');
            } catch (err) {
                setError(err.message || 'Something went wrong. Please try again.');
                setStatus('');
            } finally {
                if (!isRegen) setLoading(false);
                else setRegenLoading((r) => ({ ...r, [platform]: false }));
            }
        },
        [providerConfig, linkedin, x]
    );

    function handleGenerate() {
        const targetUrl = url.trim();
        if (!targetUrl) return;
        generate(targetUrl);
    }

    const hasOutput = tldr || linkedin || x;

    return (
        <div className="app">
            <Header onSettingsClick={() => setShowSettings(true)} />

            {/* Provider Selector (always visible) */}
            <ProviderSelector
                config={providerConfig}
                onChange={(newConfig) => {
                    setProviderConfig(newConfig);
                    setError('');
                }}
                requestsUsed={requestsUsed}
                onRequestsUsedChange={setRequestsUsed}
            />

            {/* URL Input */}
            <div className="input-section">
                <div className="input-wrapper">
                    <input
                        type="url"
                        className="url-input"
                        placeholder="Paste an arXiv, GitHub, or article URL…"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !loading && handleGenerate()}
                        autoComplete="off"
                        spellCheck={false}
                        aria-label="URL to generate post from"
                    />
                    <button
                        className="btn-generate"
                        onClick={handleGenerate}
                        disabled={loading}
                        aria-label="Generate posts"
                    >
                        {loading ? <span className="spinner" /> : '✦'}{' '}
                        {loading ? 'Generating…' : 'Generate Posts'}
                    </button>
                </div>
            </div>

            {/* Status */}
            {status && (
                <div className="status-bar">
                    <span
                        className="spinner"
                        style={{ borderColor: 'rgba(124,110,247,0.3)', borderTopColor: 'var(--accent)' }}
                    />
                    {status}
                </div>
            )}

            {/* Error */}
            <ErrorBanner message={error} />

            {/* Output */}
            {hasOutput && (
                <div className="output">
                    {tldr && <TldrCard tldr={tldr} takeaways={takeaways} />}
                    {linkedin && (
                        <PostCard
                            platform="linkedin"
                            content={linkedin}
                            original={linkedinOriginal}
                            onContentChange={setLinkedin}
                            onRegenerate={() =>
                                generate(currentUrl, { platform: 'linkedin', angle: linkedin, isRegen: true })
                            }
                            isRegenerating={regenLoading.linkedin}
                            history={linkedinHistory}
                            onRestoreHistory={(text) => { setLinkedin(text); setLinkedinOriginal(text); }}
                            currentUrl={currentUrl}
                        />
                    )}
                    {x && (
                        <PostCard
                            platform="x"
                            content={x}
                            original={xOriginal}
                            onContentChange={setX}
                            onRegenerate={() =>
                                generate(currentUrl, { platform: 'x', angle: x, isRegen: true })
                            }
                            isRegenerating={regenLoading.x}
                            history={xHistory}
                            onRestoreHistory={(text) => { setX(text); setXOriginal(text); }}
                            currentUrl={currentUrl}
                        />
                    )}
                </div>
            )}

            {/* Link History */}
            <HistorySection
                history={linkHistory}
                onSelect={(selectedUrl) => { setUrl(selectedUrl); generate(selectedUrl); }}
            />

            {/* Settings Modal */}
            {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
        </div>
    );
}
