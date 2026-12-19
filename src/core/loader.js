// ─────────────────────────────────────────────────────────────
//  veil · core · loader
//  Finds every command and event on disk and plugs it into the client.
//
//    src/modules/<feature>/commands/*.js     one file per command
//    src/events/*.js                         one file per gateway event
// ─────────────────────────────────────────────────────────────

const fs = require('fs');
const path = require('path');
const { printError } = require('./logger');

const SRC = path.join(__dirname, '..');
const MODULES = path.join(SRC, 'modules');
const EVENTS = path.join(SRC, 'events');

const jsFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => path.join(dir, f)) : []);

/** Every file in modules/<feature>/commands that exports { name, execute } becomes a command. */
function loadCommands(client) {
    const features = fs.readdirSync(MODULES, { withFileTypes: true }).filter((e) => e.isDirectory());

    for (const feature of features) {
        for (const file of jsFiles(path.join(MODULES, feature.name, 'commands'))) {
            const cmd = require(file);
            if (!cmd?.name || typeof cmd.execute !== 'function') continue;
            client.commands.set(cmd.name, cmd);
            for (const alias of cmd.aliases || []) client.aliases.set(alias, cmd.name);
        }
    }
}

/** Every file in events/ exports { name, once?, execute }. A failing handler is logged, never thrown. */
function loadEvents(client) {
    for (const file of jsFiles(EVENTS)) {
        const event = require(file);
        const run = (...args) => Promise.resolve(event.execute(...args)).catch((e) => printError(`${event.name}: ${e.stack || e.message}`));
        client[event.once ? 'once' : 'on'](event.name, run);
    }
}

module.exports = { loadCommands, loadEvents };
