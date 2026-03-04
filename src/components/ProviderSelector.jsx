import { useState, useEffect, useRef } from 'react';
import { storage, FREE_DAILY_LIMIT } from '../lib/storage.js';
import { fetchOpenRouterModels } from '../lib/api.js';

const DEFAULT_MODELS = [
    { id: 'meta-llama/llama-3.1-8b-instruct:free', name: 'Llama 3.1 8B Instruct', isFree: true },
    { id: 'meta-llama/llama-3.2-3b-instruct:free', name: 'Llama 3.2 3B Instruct', isFree: true },
    { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B Instruct', isFree: true },
    { id: 'google/gemma-2-9b-it:free', name: 'Gemma 2 9B IT', isFree: true },
    { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1', isFree: true },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', isFree: false },
    { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', isFree: false },
    { id: 'openai/gpt-4o', name: 'GPT-4o', isFree: false },
    { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', isFree: false },
    { id: 'google/gemini-pro-1.5', name: 'Gemini Pro 1.5', isFree: false },
    { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat', isFree: false },
    { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', isFree: false },
];

function getCounterState(left) {
    if (left <= 0) return 'exhausted';
    if (left <= 10) return 'critical';
    if (left <= 20) return 'warning';
    return 'ok';
}

export default function ProviderSelector({ config, onChange, requestsUsed }) {
    const { provider, apiKey, openrouterModel, ollamaHost, ollamaModel } = config;

    // Key state
    const [keyValue, setKeyValue] = useState('');
    const [keySaved, setKeySaved] = useState(!!apiKey);
    const [orModels, setOrModels] = useState(DEFAULT_MODELS);
    const [orFetchState, setOrFetchState] = useState('idle');

    // Dropdown + filter state
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [freeOnly, setFreeOnly] = useState(false);
    const dropdownRef = useRef(null);
    const searchRef = useRef(null);

    // Ollama state
    const [ollamaModels, setOllamaModels] = useState([]);
    const [ollamaFetchState, setOllamaFetchState] = useState('idle');

    // Close dropdown on outside click
    useEffect(() => {
        function handler(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        }
        if (dropdownOpen) {
            document.addEventListener('mousedown', handler);
            // Auto-focus search when opening
            setTimeout(() => searchRef.current?.focus(), 50);
        }
        return () => document.removeEventListener('mousedown', handler);
    }, [dropdownOpen]);

    useEffect(() => {
        if (provider !== 'ollama') return;
        fetchOllamaModels(ollamaHost);
    }, [provider, ollamaHost]);

    useEffect(() => {
        if (provider !== 'openrouter' || !apiKey) return;
        loadOpenRouterModels(apiKey);
    }, [provider, apiKey]);

    async function loadOpenRouterModels(key) {
        setOrFetchState('loading');
        try {
            const models = await fetchOpenRouterModels(key);
            const sorted = models.sort((a, b) => {
                if (a.isFree && !b.isFree) return -1;
                if (!a.isFree && b.isFree) return 1;
                return a.id.localeCompare(b.id);
            });
            setOrModels(sorted.length > 0 ? sorted : DEFAULT_MODELS);
            setOrFetchState(sorted.length > 0 ? 'done' : 'error');
        } catch {
            setOrModels(DEFAULT_MODELS);
            setOrFetchState('error');
        }
    }

    async function fetchOllamaModels(host) {
        setOllamaFetchState('loading');
        try {
            const base = (host || 'http://localhost:11434').replace(/\/$/, '');
            const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(4000) });
            if (!res.ok) throw new Error();
            const data = await res.json();
            const models = (data.models || []).map((m) => m.name).sort();
            setOllamaModels(models);
            setOllamaFetchState(models.length > 0 ? 'done' : 'empty');
            if (models.length > 0 && !models.includes(ollamaModel)) {
                const first = models[0];
                storage.setOllamaModel(first);
                onChange({ ...config, ollamaHost: host, ollamaModel: first });
            }
        } catch {
            setOllamaModels([]);
            setOllamaFetchState('error');
        }
    }

    function handleProviderSwitch(p) {
        storage.setProvider(p);
        onChange({ ...config, provider: p });
    }

    function handleSaveKey() {
        const k = keyValue.trim();
        if (!k) return;
        storage.setApiKey(k);
        setKeySaved(true);
        setKeyValue('');
        onChange({ ...config, apiKey: k });
        loadOpenRouterModels(k);
    }

    function handleChangeKey() {
        setKeySaved(false);
        setKeyValue('');
        setOrModels(DEFAULT_MODELS);
        setOrFetchState('idle');
    }

    function handleSelectModel(id) {
        storage.setOpenRouterModel(id);
        onChange({ ...config, openrouterModel: id });
        setDropdownOpen(false);
        setSearch('');
    }

    function handleOllamaHostChange(val) {
        storage.setOllamaHost(val);
        onChange({ ...config, ollamaHost: val });
    }

    function handleOllamaModelChange(val) {
        storage.setOllamaModel(val);
        onChange({ ...config, ollamaModel: val });
    }

    // Filtered models
    let filteredModels = freeOnly ? orModels.filter((m) => m.isFree) : orModels;
    if (search.trim()) {
        const q = search.toLowerCase();
        filteredModels = filteredModels.filter(
            (m) => m.id.toLowerCase().includes(q) || (m.name || '').toLowerCase().includes(q)
        );
    }

    // Selected model info
    const selectedModel = orModels.find((m) => m.id === openrouterModel);
    const isFreeModel = openrouterModel?.includes(':free');
    const selectedDisplayName = selectedModel?.name || openrouterModel?.split('/').pop() || 'Select model';
    const freeCount = orModels.filter((m) => m.isFree).length;

    // Rate limit
    const requestsLeft = Math.max(0, FREE_DAILY_LIMIT - requestsUsed);
    const counterState = getCounterState(requestsLeft);
    const progressPct = (requestsLeft / FREE_DAILY_LIMIT) * 100;

    return (
        <div className="provider-selector">
            {/* ── Tabs ── */}
            <div className="provider-tabs">
                <button
                    className={`provider-tab ${provider === 'openrouter' ? 'active' : ''}`}
                    onClick={() => handleProviderSwitch('openrouter')}
                >
                    ☁ OpenRouter
                </button>
                <button
                    className={`provider-tab ${provider === 'ollama' ? 'active' : ''}`}
                    onClick={() => handleProviderSwitch('ollama')}
                >
                    🦙 Ollama Local
                </button>
            </div>

            {/* ── OpenRouter ── */}
            {provider === 'openrouter' && (
                <div className="provider-config">

                    {/* API Key row */}
                    {keySaved ? (
                        <div className="key-saved-row">
                            <span className="key-saved-label">🔑 OpenRouter key saved</span>
                            <button className="btn-change-key" onClick={handleChangeKey}>Change</button>
                            {orFetchState === 'loading' && <span className="or-fetch-hint">Loading models…</span>}
                            {orFetchState === 'done' && (
                                <span className="or-fetch-hint">{orModels.length} models · {freeCount} free ✦</span>
                            )}
                            {orFetchState === 'error' && (
                                <span className="or-fetch-hint or-fetch-hint-err">Couldn't load model list</span>
                            )}
                        </div>
                    ) : (
                        <div className="key-input-row">
                            <label htmlFor="api-key-input">🔑 API Key</label>
                            <input
                                id="api-key-input"
                                type="password"
                                className="api-key-input"
                                placeholder="Get free key at openrouter.ai/keys"
                                value={keyValue}
                                onChange={(e) => setKeyValue(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveKey()}
                                autoComplete="off"
                                spellCheck={false}
                            />
                            <button className="btn-save" onClick={handleSaveKey}>Save</button>
                        </div>
                    )}

                    {/* ── Selected model + dropdown trigger ── */}
                    <div className="model-row" ref={dropdownRef}>
                        {/* Selected model chip */}
                        <div className="selected-model-chip">
                            {isFreeModel && <span className="free-badge">FREE</span>}
                            <span className="selected-model-name" title={openrouterModel}>
                                {selectedDisplayName}
                            </span>
                            <span className="selected-model-sub">{openrouterModel}</span>
                        </div>

                        {/* Dropdown trigger */}
                        <button
                            className={`btn-model-dropdown ${dropdownOpen ? 'open' : ''}`}
                            onClick={() => setDropdownOpen((o) => !o)}
                            aria-haspopup="listbox"
                            aria-expanded={dropdownOpen}
                        >
                            Change model <span className="dropdown-caret">{dropdownOpen ? '▲' : '▼'}</span>
                        </button>

                        {/* ── Dropdown Panel ── */}
                        {dropdownOpen && (
                            <div className="model-dropdown-panel" role="dialog" aria-label="Select a model">
                                {/* Search + Free filter */}
                                <div className="model-dropdown-toolbar">
                                    <div className="model-search-input-wrap">
                                        <span className="model-search-icon">⌕</span>
                                        <input
                                            ref={searchRef}
                                            type="text"
                                            className="model-search-input"
                                            placeholder={`Search ${orModels.length} models…`}
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            spellCheck={false}
                                        />
                                        {search && (
                                            <button className="model-search-clear" onClick={() => setSearch('')}>✕</button>
                                        )}
                                    </div>
                                    <button
                                        className={`btn-free-filter ${freeOnly ? 'active' : ''}`}
                                        onClick={() => setFreeOnly((f) => !f)}
                                        title="Free models only"
                                    >
                                        ✦ Free
                                    </button>
                                </div>

                                {/* Model count */}
                                <div className="model-dropdown-meta">
                                    {filteredModels.length === 0
                                        ? `No results for "${search}"`
                                        : `${filteredModels.length} model${filteredModels.length !== 1 ? 's' : ''}${freeOnly ? ' (free)' : ''}`}
                                </div>

                                {/* Model list */}
                                <div className="model-list-wrap">
                                    {filteredModels.length === 0 ? (
                                        <div className="model-list-empty">No models match "{search}"</div>
                                    ) : (
                                        <div className="model-list" role="listbox">
                                            {filteredModels.map((m) => {
                                                const isSelected = openrouterModel === m.id;
                                                return (
                                                    <button
                                                        key={m.id}
                                                        role="option"
                                                        aria-selected={isSelected}
                                                        className={`model-item ${isSelected ? 'selected' : ''}`}
                                                        onClick={() => handleSelectModel(m.id)}
                                                    >
                                                        <span className="model-item-name">
                                                            {m.isFree && <span className="free-badge">FREE</span>}
                                                            {m.name || m.id.split('/').pop()}
                                                        </span>
                                                        <span className="model-item-id">{m.id}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ── Rate limit counter (only for free models) ── */}
                    {isFreeModel && (
                        <div className={`rate-counter rate-counter-${counterState}`}>
                            <div className="rate-counter-top">
                                <span className="rate-counter-label">
                                    {counterState === 'exhausted'
                                        ? '⛔ Daily limit reached — resets at midnight'
                                        : `🔢 ${requestsLeft} / ${FREE_DAILY_LIMIT} free requests left today`}
                                </span>
                                <span className="rate-counter-reset">resets at midnight</span>
                            </div>
                            <div className="rate-bar">
                                <div className="rate-bar-fill" style={{ width: `${progressPct}%` }} />
                            </div>
                            {counterState === 'critical' && requestsLeft > 0 && (
                                <p className="rate-counter-warn">⚠ Almost out — switch to paid or wait for reset</p>
                            )}
                            {counterState === 'exhausted' && (
                                <p className="rate-counter-warn">Select a paid model or wait until midnight.</p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ── Ollama ── */}
            {provider === 'ollama' && (
                <div className="provider-config ollama-config">
                    <div className="ollama-fields">
                        <div className="ollama-field">
                            <label htmlFor="ollama-host">Host</label>
                            <input
                                id="ollama-host"
                                type="text"
                                className="api-key-input"
                                placeholder="http://localhost:11434"
                                value={ollamaHost}
                                onChange={(e) => handleOllamaHostChange(e.target.value)}
                                onBlur={() => fetchOllamaModels(ollamaHost)}
                                spellCheck={false}
                            />
                        </div>
                        <div className="ollama-field">
                            <label htmlFor="ollama-model">Model</label>
                            {ollamaFetchState === 'done' && ollamaModels.length > 0 ? (
                                <select
                                    id="ollama-model"
                                    className="api-key-input model-select"
                                    value={ollamaModel}
                                    onChange={(e) => handleOllamaModelChange(e.target.value)}
                                >
                                    {ollamaModels.map((m) => (
                                        <option key={m} value={m}>{m}</option>
                                    ))}
                                </select>
                            ) : (
                                <input
                                    id="ollama-model"
                                    type="text"
                                    className="api-key-input"
                                    placeholder="llama3.2"
                                    value={ollamaModel}
                                    onChange={(e) => handleOllamaModelChange(e.target.value)}
                                    spellCheck={false}
                                />
                            )}
                            <button
                                className={`btn-refresh-models ${ollamaFetchState === 'loading' ? 'spinning' : ''}`}
                                onClick={() => fetchOllamaModels(ollamaHost)}
                                title="Refresh model list"
                            >↻</button>
                        </div>
                    </div>
                    {ollamaFetchState === 'error' && (
                        <p className="ollama-hint ollama-hint-error">
                            ⚠ Cannot reach Ollama. Run: <code>OLLAMA_ORIGINS="*" ollama serve</code>
                        </p>
                    )}
                    {ollamaFetchState === 'empty' && (
                        <p className="ollama-hint">No models found. Run: <code>ollama pull llama3.2</code></p>
                    )}
                    {ollamaFetchState === 'done' && (
                        <p className="ollama-hint">{ollamaModels.length} model{ollamaModels.length !== 1 ? 's' : ''} available locally</p>
                    )}
                    {ollamaFetchState === 'idle' && (
                        <p className="ollama-hint">Run: <code>OLLAMA_ORIGINS="*" ollama serve</code></p>
                    )}
                </div>
            )}
        </div>
    );
}
