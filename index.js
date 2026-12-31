const path = require('path');
const fs = require('fs');

const candidates = [
  path.resolve(__dirname, 'server/dist/app.js'),
  path.resolve(__dirname, '../server/dist/app.js'),
  path.resolve(process.cwd(), 'server/dist/app.js')
];

const appPath = candidates.find((p) => fs.existsSync(p));
if (!appPath) {
  throw new Error('No se encontro server/dist/app.js en: ' + candidates.join(', '));
}

const serverDir = path.resolve(path.dirname(appPath), '..');
process.chdir(serverDir);
require(appPath);