// joins the source files into one page: node build.js
const fs = require('fs'), path = require('path'), d = __dirname;
const js = fs.readdirSync(d).filter(f => /^\d_.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('\n');
new Function(js); const out = fs.readFileSync(path.join(d, 'shell.html'), 'utf8').replace('/*CODE*/', () => js);
fs.writeFileSync(path.join(d, '..', 'sundown-station.html'), out); console.log('built', out.length);
