// ─────────────────────────────────────────────────────────────
//  veil · music/commands · disconnect
//  ported from AeroX Music (Aether Development), rebuilt for veil
// ─────────────────────────────────────────────────────────────

const { command } = require('../engine/kit');
const E = require('../engine/emojis');

const { hasControlPermission } = require('../engine/helpers');
const { MSG } = require('../engine/kit');
const stay = require('../engine/stay');
const { stopCollectors } = require('../engine/events');

// `leave` is already taken by the farewell / owner commands, so it is not an alias here
module.exports = command({
    name: 'disconnect',
    aliases: ['dc', 'dis'],
    description: 'Disconnect the bot from the voice channel',
    guard: {},
    async run(ctx) {
        const player = ctx.player;
        const botChannel = ctx.guild.members.me?.voice?.channel;
        const vc = ctx.member.voice.channel;
        if (!player && !botChannel) return ctx.fail("I'm not connected to any voice channel");
        if (vc.id !== (player?.voiceChannel || botChannel.id)) return ctx.fail(MSG.sameChannel);
        if (player && !hasControlPermission(ctx.src, player)) return ctx.fail(MSG.noControl);
        if (stay.isOn(ctx.guild.id)) {
            if (player) { player.queue.clear(); if (typeof player.stop === 'function') await player.stop(); stay.setStatus(ctx.client, ctx.guild.id, 'idle', player); }
            return ctx.status(`${E.p(E.stop)}24/7 mode is on, so I'm staying in the voice channel. Use ${require('../../../kit/slash').ref(ctx.client, '247')} to let me leave.`);
        }
        if (player) { stopCollectors(player, 'disconnect'); player.destroy(); } else botChannel.guild.members.me.voice.disconnect();
        return ctx.status(`${E.p(E.stop)}disconnected from the voice channel.`);
    },
});
