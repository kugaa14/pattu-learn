// www/images/pictures.js must list the picture files. If this fails: npm run pictures
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, '..', 'tools', 'make-pictures.js'), '--check'], { stdio: 'inherit' });
