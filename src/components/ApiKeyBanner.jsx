import { useState, useRef } from 'react';
import { storage } from '../lib/storage.js';

export default function ApiKeyBanner({ onKeySaved }) {
    const [value, setValue] = useState('');
    const inputRef = useRef(null);

    function handleSave() {
        const key = value.trim();
        if (!key) return;
        storage.setApiKey(key);
        setValue('');
        onKeySaved(key);
    }

    return (
        <div className="api-banner">
            <label htmlFor="api-key-input">🔑 Mistral API Key</label>
            <input
                id="api-key-input"
                ref={inputRef}
                type="password"
                className="api-key-input"
                placeholder="Enter your key from console.mistral.ai"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                autoComplete="off"
                spellCheck={false}
            />
            <button className="btn-save" onClick={handleSave}>Save</button>
        </div>
    );
}
