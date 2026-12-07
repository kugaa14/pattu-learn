// Runs every test file in tests/ (npm test).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let failed = 0;
for (const f of fs.readdirSync(__dirname).filter((f) => f !== 'run-all.js' && f.endsWith('.js'))) {
  try { execFileSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }); } catch (e) { failed++; }
}
if (failed) { console.log(failed + ' test file(s) failed'); process.exit(1); }
console.log('All tests passed');
