// ─────────────────────────────────────────────────────────────
//  veil · info/commands · avatar
//  A member's avatar, with the server one when they have it
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ui = require('../../music/engine/ui');
const { send, fail, pickUser } = require('../../../kit/reply');

const links = (url) => new ActionRowBuilder().addComponents(
    ...['png', 'jpg', 'webp'].map((f) => new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(f.toUpperCase()).setURL(url.replace(/\.(webp|png|jpg|jpeg|gif)/, `.${f}`))),
);

module.exports = {
    data: new SlashCommandBuilder().setName('avatar').setDescription("Show someone's avatar")
        .addUserOption((o) => o.setName('user').setDescription('Whose avatar (you by default)')),
    name: 'avatar',
    aliases: ['av', 'pfp'],
    description: "Show someone's avatar",
    category: 'general',

    async execute(src, args = []) {
        const user = await pickUser(src, args[0]);
        if (!user) return fail(src, 'i could not find that user');

        const member = src.guild ? await src.guild.members.fetch(user.id).catch(() => null) : null;
        const global = user.displayAvatarURL({ size: 1024 });
        const local = member?.avatar ? member.displayAvatarURL({ size: 1024 }) : null;

        const c = ui.box().addTextDisplayComponents(ui.text(`### ${user.globalName || user.username}'s avatar${local ? '\n-# Server avatar below, global avatar underneath' : ''}`));
        const shown = local || global;
        c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(shown)));
        c.addActionRowComponents(links(shown));
        if (local) {
            c.addSeparatorComponents(ui.divider()).addTextDisplayComponents(ui.text('-# Global avatar'));
            c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(global)));
            c.addActionRowComponents(links(global));
        }
        return send(src, { components: [c], flags: ui.V2_FLAGS });
    },
};
