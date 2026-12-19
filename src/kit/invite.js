// ─────────────────────────────────────────────────────────────
//  veil · kit · invite
//  the invite link (INVITE_URL in .env, otherwise built from the bot's id)
// ─────────────────────────────────────────────────────────────

const { PermissionsBitField } = require('discord.js');
const config = require('../core/config');

const inviteUrl = (client) => config.INVITE_URL || `https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=${new PermissionsBitField([
    'ViewChannel', 'SendMessages', 'EmbedLinks', 'ReadMessageHistory', 'UseExternalEmojis', 'Connect', 'Speak', 'UseVAD', 'ManageRoles',
]).bitfield}`;

module.exports = { inviteUrl };
