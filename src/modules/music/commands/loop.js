// ─────────────────────────────────────────────────────────────
//  veil · music/commands · loop
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

const MODES = [
    { name: 'Off', value: 'none' },
    { name: 'Track', value: 'track' },
    { name: 'Queue', value: 'queue' },
];

module.exports = command({
    name: 'loop',
    aliases: ['repeat'],
    description: 'Set the repeat mode (off, track or queue)',
    options: [{ name: 'mode', type: 'string', description: 'Repeat mode, leave empty to cycle', choices: MODES }],
    guard: { player: true, control: true },
    async run(ctx, { mode }, player) {
        if (!mode) mode = { NONE: 'track', TRACK: 'queue', QUEUE: 'none' }[player.loop] || 'track';
        if (mode === 'none') { player.setLoop('NONE'); return ctx.status(`${E.p(E.loop)}loop mode disabled.`); }
        if (mode === 'track') { player.setLoop('TRACK'); return ctx.status(`${E.p(E.loop)}loop track enabled.`); }
        player.setLoop('QUEUE');
        return ctx.status(`${E.p(E.loop)}queue repeat enabled.`);
    },
});
