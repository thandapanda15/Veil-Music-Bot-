// ─────────────────────────────────────────────────────────────
//  veil · kit · emojiSync
//  Every picture in /emojis (named after its key, e.g. music_play.png) that has no tag in emojis/emojis.json yet is
//  uploaded to the bot as an application emoji, and the tag is written to emojis.json.
//  Runs on start-up (EMOJI_AUTO_UPLOAD=false turns that off) or by hand with `npm run emojis`.
// ─────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');
const config = require('../core/config');
const emojiMap = require('./emojiMap');
const { printInfo, printSuccess, printWarn, printError } = require('../core/logger');

const DIR = path.join(__dirname, '..', '..', 'emojis');
const EXT = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.gif': 'gif', '.webp': 'webp' };

const clientIdOf = (token) => {
    try { const id = Buffer.from(token.split('.')[0], 'base64').toString('utf8'); return /^\d{17,20}$/.test(id) ? id : null; } catch { return null; }
};
const read = () => { try { return JSON.parse(fs.readFileSync(emojiMap.FILE, 'utf8')); } catch { return {}; } };

/** Uploads what is missing. Returns how many emojis were added. */
async function run() {
    if (!fs.existsSync(DIR)) return 0;
    const current = read();
    const todo = fs.readdirSync(DIR).filter((f) => EXT[path.extname(f).toLowerCase()] && !emojiMap.TAG.test(current[path.basename(f, path.extname(f))] || ''));
    if (!todo.length) return 0;

    const appId = clientIdOf(config.TOKEN);
    if (!appId) { printError('Emoji upload skipped: DISCORD_TOKEN is missing or invalid'); return 0; }

    const rest = new REST({ version: '10' }).setToken(config.TOKEN);
    let existing = [];
    try { existing = (await rest.get(Routes.applicationEmojis(appId))).items || []; } catch (e) { printError(`Could not read the bot's emojis: ${e.message}`); return 0; }
    const byName = new Map(existing.map((e) => [e.name, e]));

    let added = 0;
    for (const file of todo) {
        const ext = path.extname(file).toLowerCase(), key = path.basename(file, ext);
        try {
            let e = byName.get(key);
            if (!e) {
                const image = `data:image/${EXT[ext]};base64,${fs.readFileSync(path.join(DIR, file)).toString('base64')}`;
                e = await rest.post(Routes.applicationEmojis(appId), { body: { name: key, image } });
                added++;
            }
            current[key] = `<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`;
        } catch (err) { printWarn(`Emoji "${key}" was not uploaded: ${err.message}`); }
    }
    fs.writeFileSync(emojiMap.FILE, `${JSON.stringify(current, null, 2)}\n`);
    emojiMap.reload();
    if (added) printSuccess(`Uploaded ${added} emoji${added === 1 ? '' : 's'} to the bot`);
    return added;
}

module.exports = { run };

if (require.main === module) run().then((n) => { if (!n) printInfo('Nothing to upload: every emoji in /emojis already has a tag.'); }).catch((e) => printError(e.message));
