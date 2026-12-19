// ─────────────────────────────────────────────────────────────
//  veil · info/commands · invite
//  Sends the invite link on its own, no container and no buttons.
// ─────────────────────────────────────────────────────────────

const { SlashCommandBuilder } = require('discord.js');
const { inviteUrl } = require('../../../kit/invite');

module.exports = {
    data: new SlashCommandBuilder().setName('invite').setDescription('Get the link to add veil to your server'),
    name: 'invite',
    aliases: ['inv'],
    description: 'Get the link to add veil to your server',
    category: 'general',

    // just the link, so Discord shows it as a plain message
    execute: (src) => src.reply({ content: inviteUrl(src.client), allowedMentions: { parse: [], repliedUser: false } }),
};
