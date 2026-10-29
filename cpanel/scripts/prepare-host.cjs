const fs=require('node:fs'),path=require('node:path');
const packageRoot=path.dirname(fs.realpathSync(require.resolve('better-sqlite3/package.json')));
if(!process.env.npm_execpath)throw Error('Run through npm run host:prepare.');
const gyp=require.resolve('node-gyp/bin/node-gyp.js');
if(fs.statSync(gyp).size<500)throw Error('The installed compiler is a placeholder. Install application dependencies first.');
const node=require('../server/node-path.cjs');
console.log('Compiling the installed database driver in this maintenance process.');
process.chdir(packageRoot);process.argv=[node,gyp,'rebuild','--release'];
require(gyp);
