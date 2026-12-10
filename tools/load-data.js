// Loads the data files from www/data/ in Node (for tests and tools).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
module.exports = function loadData() {
  const window = {};
  const ctx = vm.createContext({ window, console });
  for (const f of ['config', 'flow', 'phrases', 'content', 'skills', 'strokes']) {
    const file = path.join(__dirname, '..', 'www', 'data', f + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  }
  return window;
};
