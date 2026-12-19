// ─────────────────────────────────────────────────────────────
//  veil · music/commands · 247
//  music · 24/7 (premium)
//    247 enable    stay in your current voice channel around the clock   (Manage Server)
//    247 disable   let the bot leave again                               (Manage Server)
//    247 status    show the current setting
// ─────────────────────────────────────────────────────────────

const { PermissionFlagsBits } = require('discord.js');
const { command } = require('../engine/kit');
const ui = require('../engine/ui');
const stay = require('../engine/stay');
const premium = require('../../premium/store');

module.exports = command({
    name: '247',
    aliases: ['24/7', 'stay'],
    description: 'Keep the bot in a voice channel 24/7 (premium)',
    options: [{ name: 'action', type: 'string', description: 'enable, disable or status', choices: [{ name: 'enable', value: 'enable' }, { name: 'disable', value: 'disable' }, { name: 'status', value: 'status' }] }],
    guard: { voice: false },
    async run(ctx, { action }) {
        const cfg = stay.get(ctx.guild.id);
        const word = action || 'status';

        if (word === 'status') {
            const ch = cfg && ctx.guild.channels.cache.get(cfg.voiceChannelId);
            return ctx.respond(ui.statusPayload(cfg ? `24/7 mode is on in ${ch ? `<#${ch.id}>` : 'a deleted channel'}` : '24/7 mode is off'));
        }

        const m = ctx.member;
        if (!m.permissions.has(PermissionFlagsBits.ManageGuild)) return ctx.fail('you need the Manage Server permission for that');

        if (word === 'disable') {
            if (!cfg) return ctx.fail('24/7 mode is already off');
            const player = ctx.player;
            await stay.disable(ctx.guild.id);            // first, so the player leaving isn't treated as a drop
            if (player) { player.queue.clear(); player.destroy(); } else await stay.clearStatus(ctx.client, cfg.voiceChannelId);
            return ctx.ok('24/7 mode is off');
        }

        if (word === 'enable') {
            if (!premium.has(ctx.guild.id)) return ctx.respond(ui.warn(`24/7 mode is part of premium, see ${require('../../../kit/slash').ref(ctx.client, 'premium')}`));
            const vc = m.voice?.channel;
            if (!vc) return ctx.fail('join the voice channel you want me to stay in first');
            const perms = vc.permissionsFor(ctx.guild.members.me);
            if (!perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak])) return ctx.fail(`i need view channel, connect and speak in ${vc}`);
            const current = ctx.player;
            if (current && current.voiceChannel !== vc.id && current.currentTrack) return ctx.fail('i am playing in another voice channel, join that one or stop the music first');

            await stay.enable(ctx.guild.id, vc.id, ctx.channel.id, ctx.user.id);
            await stay.join(ctx.client, ctx.guild.id);
            return ctx.ok(`24/7 mode is on, i will stay in ${vc}`);
        }
        return ctx.fail('use enable, disable or status');
    },
});
