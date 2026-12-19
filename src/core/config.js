// ─────────────────────────────────────────────────────────────
//  veil · core · config
//  configuration, read from .env (see .env.example)
// ─────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');

// Read .env from the project folder itself (not from wherever the process was started).
// Real environment variables, like the Startup variables of a hosting panel, always win over the file.
const ENV_FILE = path.join(__dirname, '..', '..', '.env');
const envFileFound = fs.existsSync(ENV_FILE);
if (envFileFound) require('dotenv').config({ path: ENV_FILE });

// Several names are accepted for the same setting, quotes and spaces around the value are ignored.
const env = (keys, fallback = '') => {
    for (const key of [].concat(keys)) {
        const v = process.env[key];
        if (v !== undefined && String(v).trim() !== '') return String(v).trim().replace(/^["']|["']$/g, '').trim();
    }
    return fallback;
};

module.exports = {
    ENV_FILE,
    ENV_FILE_FOUND: envFileFound,
    TOKEN: env('DISCORD_TOKEN'),
    PREFIX: env('PREFIX', ','),
    // your Discord user ID(s), comma separated: allows the premium owner commands
    OWNER_IDS: env('OWNER_IDS').split(',').map((s) => s.trim()).filter(Boolean),
    // optional: register slash commands in this server only (instant) instead of globally (up to an hour)
    DEV_GUILD_ID: env('DEV_GUILD_ID'),
    // upload the pictures in /emojis to the bot on start-up when some are still missing
    EMOJI_AUTO_UPLOAD: env('EMOJI_AUTO_UPLOAD', 'true') !== 'false',
    // prefix (text) commands need the Message Content intent; set to false to run with slash commands only
    MESSAGE_CONTENT: env('MESSAGE_CONTENT', 'true') !== 'false',
    // empty = SQLite file in ./data, otherwise a postgres:// URL
    DATABASE_URL: env('DATABASE_URL'),

    LAVALINK: {
        HOSTS: env(['LAVALINK_HOSTS', 'LAVALINK_HOST']),
        PORTS: env(['LAVALINK_PORTS', 'LAVALINK_PORT'], '2333'),
        PASSWORDS: env(['LAVALINK_PASSWORDS', 'LAVALINK_PASSWORD'], 'youshallnotpass'),
        SECURES: env(['LAVALINK_SECURES', 'LAVALINK_SECURE'], 'false'),
    },
    MUSIC: {
        // ytsearch | ytmsearch | scsearch | spsearch ... (spotify needs the lavasrc plugin on your node)
        DEFAULT_PLATFORM: env('DEFAULT_PLATFORM', 'ytsearch'),
        AUTOCOMPLETE_LIMIT: 10,
        PLAYLIST_LIMIT: 10,
    },
    // The custom status shown under the bot's name. Separate several with | and they rotate.
    // Variables: {servers} {playing} {prefix}
    STATUS: {
        LINES: env('STATUS', '/play to start the music | /help for all commands | music in {servers} servers').split('|').map((s) => s.trim()).filter(Boolean),
        EVERY: Math.max(15, parseInt(env('STATUS_EVERY', '60'), 10) || 60),
        PRESENCE: ['online', 'idle', 'dnd', 'invisible'].includes(env('STATUS_PRESENCE', 'online')) ? env('STATUS_PRESENCE', 'online') : 'online',
    },
    // optional: your own invite link for the Invite button on /help (otherwise one is built from the bot's id)
    INVITE_URL: env('INVITE_URL'),
    // optional: shows a Support button on /stats
    SUPPORT_URL: env('SUPPORT_URL'),
    GENIUS: { API_KEY: env('GENIUS_API_KEY') },
};
