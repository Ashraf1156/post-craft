import { useState } from 'react';

export default function TldrCard({ tldr, takeaways }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="card">
            <div className={`card-header tldr-header`}>
                <div className="card-title">
                    <span>📋</span>
                    What this is about
                </div>
                {takeaways.length > 0 && (
                    <button
                        className="takeaways-toggle"
                        onClick={() => setOpen((o) => !o)}
                        aria-expanded={open}
                    >
                        Key Takeaways
                        <span className={`toggle-arrow ${open ? 'open' : ''}`}>▾</span>
                    </button>
                )}
            </div>
            <div className="card-body">
                <p className="tldr-text">{tldr}</p>
            </div>
            {open && takeaways.length > 0 && (
                <ul className="takeaways-list" aria-label="Key takeaways">
                    {takeaways.map((item, i) => (
                        <li key={i} className="takeaway-item">{item}</li>
                    ))}
                </ul>
            )}
        </div>
    );
}
