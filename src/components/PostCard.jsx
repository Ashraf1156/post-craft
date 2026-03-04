import { useState, useRef, useCallback } from 'react';
import { extractStyleDelta } from '../lib/styleMemory.js';
import { storage } from '../lib/storage.js';

const LIMITS = {
    linkedin: { warn: 2700, over: 3000 },
    x: { warn: 240, over: 280 },
};

function getCounterClass(len, platform) {
    const { warn, over } = LIMITS[platform];
    if (len > over) return 'char-counter over';
    if (len > warn) return 'char-counter warn';
    return 'char-counter';
}

export default function PostCard({
    platform,
    content,
    original,
    onContentChange,
    onRegenerate,
    isRegenerating,
    history,
    onRestoreHistory,
    currentUrl,
}) {
    const [copied, setCopied] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const isLinkedIn = platform === 'linkedin';

    const len = content.length;
    const counterClass = getCounterClass(len, platform);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            // Track style delta
            if (original && content !== original) {
                const delta = extractStyleDelta(original, content);
                if (delta) {
                    const style = storage.getStyle();
                    style.editCount = (style.editCount || 0) + 1;
                    Object.assign(style.rules, delta);
                    storage.setStyle(style);
                } else {
                    const style = storage.getStyle();
                    style.editCount = (style.editCount || 0) + 1;
                    storage.setStyle(style);
                }
            }
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    }

    function handleOpenPlatform() {
        if (isLinkedIn) {
            window.open(
                'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(currentUrl || ''),
                '_blank'
            );
        } else {
            const text = content.slice(0, 270);
            window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(text), '_blank');
        }
    }

    return (
        <div className="card">
            {/* Header */}
            <div className="card-header">
                <div className="platform-badge">
                    <div className={`platform-icon ${isLinkedIn ? 'linkedin-icon' : 'x-icon'}`}>
                        {isLinkedIn ? 'in' : '𝕏'}
                    </div>
                    {isLinkedIn ? 'LinkedIn Post' : 'X Post'}
                </div>
                <div className={counterClass}>{len.toLocaleString()}</div>
            </div>

            {/* Editable post */}
            <div className="card-body">
                <textarea
                    className="post-textarea"
                    value={content}
                    onChange={(e) => onContentChange(e.target.value)}
                    aria-label={`${isLinkedIn ? 'LinkedIn' : 'X'} post (editable)`}
                    spellCheck
                    placeholder={`Your ${isLinkedIn ? 'LinkedIn' : 'X'} post will appear here…`}
                />
            </div>

            {/* Footer actions */}
            <div className="post-footer">
                <div className="post-actions">
                    <button
                        className={`btn btn-ghost ${copied ? 'btn-copy-active' : ''}`}
                        onClick={handleCopy}
                        aria-label={`Copy ${isLinkedIn ? 'LinkedIn' : 'X'} post`}
                    >
                        {copied ? '✓ Copied!' : '📋 Copy'}
                    </button>
                    <button
                        className={`btn ${isLinkedIn ? 'btn-linkedin' : 'btn-x'}`}
                        onClick={handleOpenPlatform}
                        aria-label={`Open ${isLinkedIn ? 'LinkedIn' : 'X'}`}
                    >
                        {isLinkedIn ? '🔗 Open LinkedIn' : '𝕏 Open X'}
                    </button>
                </div>

                <div className="regen-group">
                    {history.length > 0 && (
                        <button
                            className="btn btn-ghost"
                            onClick={() => setShowHistory((s) => !s)}
                            aria-label="Show version history"
                        >
                            {showHistory ? '⏱ Hide' : '⏱ History'}
                        </button>
                    )}
                    <button
                        className="btn btn-regen"
                        onClick={onRegenerate}
                        disabled={isRegenerating}
                        aria-label={`Regenerate ${isLinkedIn ? 'LinkedIn' : 'X'} post`}
                    >
                        {isRegenerating ? <span className="spinner-sm" /> : '↻'} Regen
                    </button>
                </div>
            </div>

            {/* A/B History panel */}
            {showHistory && history.length > 0 && (
                <div className="history-panel">
                    <div className="history-panel-label">Previous versions — click to restore</div>
                    {history.map((text, i) => (
                        <div
                            key={i}
                            className="history-version"
                            onClick={() => onRestoreHistory(text)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => e.key === 'Enter' && onRestoreHistory(text)}
                        >
                            <div className="history-version-label">Version {history.length - i}</div>
                            {text.slice(0, 280)}{text.length > 280 ? '…' : ''}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
