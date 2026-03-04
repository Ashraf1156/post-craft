import { storage } from '../lib/storage.js';
import { styleSummaryText } from '../lib/styleMemory.js';

export default function SettingsModal({ onClose }) {
    const style = storage.getStyle();
    const editCount = style.editCount || 0;
    const rules = style.rules || {};
    const ruleKeys = Object.keys(rules);
    const summary = styleSummaryText(style);

    function handleDeleteRule(key) {
        const s = storage.getStyle();
        delete s.rules[key];
        storage.setStyle(s);
        // Force re-render via parent close/open (simplest approach)
        onClose();
    }

    function handleReset() {
        if (!confirm('Reset all style memory? This cannot be undone.')) return;
        storage.resetStyle();
        onClose();
    }

    return (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
                <div className="modal-header">
                    <div className="modal-title" id="modal-title">✦ Your Writing Style</div>
                    <button className="modal-close" onClick={onClose} aria-label="Close settings">✕</button>
                </div>

                <p className="style-edit-count">
                    {editCount} post{editCount !== 1 ? 's' : ''} edited —{' '}
                    {editCount >= 3
                        ? 'style memory active ✓'
                        : `builds after ${3 - editCount} more edit${3 - editCount !== 1 ? 's' : ''}`}
                </p>

                <div className="style-summary">
                    {summary || 'No style preferences learned yet. Edit a generated post before copying it — PostCraft will learn your preferred tone, length, hashtag style, and more.'}
                </div>

                {ruleKeys.length > 0 ? (
                    <div className="style-rules">
                        {ruleKeys.map((key) => (
                            <div key={key} className="style-rule">
                                <div>
                                    <div className="style-rule-key">{key.replace(/_/g, ' ')}</div>
                                    <div className="style-rule-val">{rules[key]}</div>
                                </div>
                                <button
                                    className="delete-rule-btn"
                                    onClick={() => handleDeleteRule(key)}
                                    aria-label={`Delete rule: ${key}`}
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="style-empty">Edit and copy posts to build your style profile.</div>
                )}

                <div className="modal-footer">
                    <button className="btn btn-danger" onClick={handleReset}>
                        Reset Style Memory
                    </button>
                </div>
            </div>
        </div>
    );
}
