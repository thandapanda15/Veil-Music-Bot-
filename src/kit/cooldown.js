// ─────────────────────────────────────────────────────────────
//  veil · kit · cooldown
//  One short cooldown per person for every command, so nobody can flood the bot (or Discord's API) with commands.
// ─────────────────────────────────────────────────────────────

const COOLDOWN_MS = 1200;
const last = new Map();   // userId -> time of their last command

/** true when the person may run a command now (and starts their cooldown), false while they are still cooling down */
function take(userId) {
    const now = Date.now();
    if (now - (last.get(userId) || 0) < COOLDOWN_MS) return false;
    last.set(userId, now);
    if (last.size > 5000) for (const [id, t] of last) if (now - t > COOLDOWN_MS) last.delete(id);
    return true;
}

module.exports = { take };
