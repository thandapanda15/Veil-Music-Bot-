// ─────────────────────────────────────────────────────────────
//  veil · events · voiceStateUpdate
// ─────────────────────────────────────────────────────────────

const { printError } = require('../core/logger');

module.exports = {
    name: 'voiceStateUpdate',
    async execute(oldState, newState) {
        try { await require('../modules/music/engine/voice').onVoiceState(oldState, newState); } catch (e) { printError(`voice state: ${e.message}`); }
    },
};
