import { relativeTime } from '../lib/storage.js';

export default function HistorySection({ history, onSelect }) {
    if (!history.length) return null;
    return (
        <div className="history-section">
            <div className="history-section-title">Recent Links</div>
            <div className="history-grid">
                {history.map((item, i) => (
                    <div
                        key={i}
                        className="history-item"
                        onClick={() => onSelect(item.url)}
                        role="button"
                        tabIndex={0}
                        aria-label={`Regenerate from ${item.url}`}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(item.url)}
                    >
                        <span className="history-url">{item.url}</span>
                        <span className="history-time">{relativeTime(item.ts)}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
