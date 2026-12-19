// ─────────────────────────────────────────────────────────────
//  veil · music/commands · remove
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');
const { safeTitle } = require('../engine/helpers');

module.exports = command({
    name: 'remove',
    aliases: ['rm'],
    description: 'Remove a song from the queue',
    options: [{ name: 'position', type: 'integer', description: 'Position in the queue', required: true, min: 1 }],
    guard: { player: true, control: true },
    async run(ctx, { position }, player) {
        if (position > player.queue.length) return ctx.fail(`invalid position! Queue has **${player.queue.length}** tracks.`);
        const [removed] = player.queue.remove(position - 1);
        return ctx.status(`${E.p(E.trash)}removed **[${safeTitle(removed.info.title)}](${removed.info.uri})** from position ${position}.`);
    },
});
