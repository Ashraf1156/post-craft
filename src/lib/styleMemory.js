// Style memory: diff original vs edited text and infer user preferences

export function extractStyleDelta(original, edited) {
    if (!original || !edited) return null;
    const delta = {};

    const origLen = original.length;
    const editLen = edited.length;
    if (editLen < origLen * 0.8) delta.preferred_length = 'shorter than AI default';
    else if (editLen > origLen * 1.2) delta.preferred_length = 'longer than AI default';

    const origEmojis = (original.match(/[\u{1F300}-\u{1FFFF}]/gu) || []).length;
    const editEmojis = (edited.match(/[\u{1F300}-\u{1FFFF}]/gu) || []).length;
    if (editEmojis === 0 && origEmojis > 2) delta.emoji_usage = 'none — user removes emojis';
    else if (editEmojis < origEmojis * 0.5) delta.emoji_usage = 'minimal — less than AI default';

    const origHashtags = (original.match(/#\w+/g) || []).length;
    const editHashtags = (edited.match(/#\w+/g) || []).length;
    if (editHashtags < origHashtags) {
        delta.hashtag_style = `${editHashtags}–${editHashtags + 1} hashtags, fewer than AI default`;
    }

    const boilerplate = ['Excited to share', 'Game-changer', 'game changer', 'excited to share'];
    const removed = boilerplate.filter(
        (p) =>
            original.toLowerCase().includes(p.toLowerCase()) &&
            !edited.toLowerCase().includes(p.toLowerCase())
    );
    if (removed.length) delta.avoids = `phrases like: ${removed.map((r) => `"${r}"`).join(', ')}`;

    return Object.keys(delta).length > 0 ? delta : null;
}

export function buildStylePrompt(style) {
    if (!style || style.editCount < 3 || !style.rules || Object.keys(style.rules).length === 0)
        return '';
    const rules = Object.entries(style.rules)
        .map(([k, v]) => `- ${k.replace(/_/g, ' ')}: ${v}`)
        .join('\n');
    return `\nUser's personal writing style preferences — apply these faithfully:\n${rules}\n`;
}

export function styleSummaryText(style) {
    if (!style || !style.rules || Object.keys(style.rules).length === 0) return null;
    const r = style.rules;
    const parts = [];
    if (r.preferred_length) parts.push(`you prefer ${r.preferred_length}`);
    if (r.emoji_usage) parts.push(`emoji usage: ${r.emoji_usage}`);
    if (r.hashtag_style) parts.push(r.hashtag_style);
    if (r.avoids) parts.push(`avoid ${r.avoids}`);
    return parts.length ? parts.join('. ') + '.' : null;
}
