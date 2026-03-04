export default function Header({ onSettingsClick }) {
    return (
        <header className="header">
            <div className="header-inner">
                <div className="logo">
                    <div className="logo-icon">✦</div>
                    <div className="logo-text">PostCraft</div>
                </div>
                <p className="tagline">Drop a link. Get a post worth sharing — for LinkedIn and X, in seconds.</p>
                <div className="interest-pills">
                    <span className="pill">AI/ML Research</span>
                    <span className="pill">Open Source</span>
                    <span className="pill">arXiv · GitHub · HuggingFace</span>
                    <span className="pill">Dev Tools</span>
                </div>
                <div className="header-actions">
                    <button className="icon-btn" onClick={onSettingsClick} title="Writing style settings" aria-label="Style settings">
                        ⚙
                    </button>
                </div>
            </div>
        </header>
    );
}
