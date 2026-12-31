const { execSync } = require('child_process');
const path = require('path');

console.log('Iniciando sistema Codigo de Integridad Gobernacion del Quindio...');
require('./server/node_modules/tsx/cjs').register();
require('./server/src/app.ts');