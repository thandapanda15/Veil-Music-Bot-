// ─────────────────────────────────────────────────────────────
//  veil · core · logger
// ─────────────────────────────────────────────────────────────

const c = { reset: '\x1b[0m', dim: '\x1b[2m', red: '\x1b[91m', green: '\x1b[92m', yellow: '\x1b[93m', cyan: '\x1b[96m', white: '\x1b[97m' };
const stamp = () => new Date().toLocaleTimeString('en-GB');
const line = (color, tag, msg) => console.log(`${c.dim}${stamp()}${c.reset} ${color}${tag.padEnd(7)}${c.reset} ${msg}`);

module.exports = {
    printInfo: (m) => line(c.cyan, 'info', m),
    printSuccess: (m) => line(c.green, 'ok', m),
    printWarn: (m) => line(c.yellow, 'warn', m),
    printError: (m) => line(c.red, 'error', m),
};
