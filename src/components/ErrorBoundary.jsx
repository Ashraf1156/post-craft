import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, info) {
        console.error('[PostCraft] Uncaught error:', error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'center', minHeight: '100vh',
                    fontFamily: 'Inter, system-ui, sans-serif', color: '#e8e8f0',
                    background: '#0a0a0f', padding: '40px 20px', textAlign: 'center',
                }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>⚠</div>
                    <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Something went wrong</h2>
                    <p style={{ color: '#7a7a96', fontSize: 14, maxWidth: 420, marginBottom: 24 }}>
                        PostCraft hit an unexpected error. Your settings (API key, style memory) are safe in your browser storage.
                    </p>
                    <button
                        onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
                        style={{
                            background: '#7c6ef7', color: '#fff', border: 'none',
                            borderRadius: 10, padding: '10px 24px', fontSize: 14,
                            fontWeight: 600, cursor: 'pointer',
                        }}
                    >
                        Reload App
                    </button>
                    {import.meta.env.DEV && (
                        <pre style={{
                            marginTop: 24, padding: 16, background: '#111118',
                            border: '1px solid rgba(231,76,60,0.3)', borderRadius: 8,
                            fontSize: 12, color: '#f1948a', textAlign: 'left',
                            maxWidth: 600, overflow: 'auto', whiteSpace: 'pre-wrap',
                        }}>
                            {this.state.error?.toString()}
                        </pre>
                    )}
                </div>
            );
        }
        return this.props.children;
    }
}
