// The web version's offline file list (www/sw.js) must match the files in www/.
// If this fails: npm run sw
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, '..', 'tools', 'make-sw.js'), '--check'], { stdio: 'inherit' });
