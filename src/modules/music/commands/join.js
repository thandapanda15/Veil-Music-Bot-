// ─────────────────────────────────────────────────────────────
//  veil · music/commands · join
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const { ensurePlayer } = require('../engine/session');

module.exports = command({
    name: 'join',
    aliases: ['summon', 'connect'],
    description: 'Make the bot join your voice channel',
    guard: {},
    async run(ctx) {
        const player = await ensurePlayer(ctx);
        if (!player) return undefined;
        return ctx.ok(`joined ${ctx.member.voice.channel}`);
    },
});
