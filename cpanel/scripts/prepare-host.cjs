const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const packageRoot=path.dirname(fs.realpathSync(require.resolve('better-sqlite3/package.json')));
if(!process.env.npm_execpath)throw Error('Run through npm run host:prepare.');
const result=spawnSync(process.execPath,[process.env.npm_execpath,'--prefix',packageRoot,'run','build-release'],{cwd:packageRoot,env:process.env,stdio:'inherit'});
if(result.error)throw result.error;if(result.status!==0)process.exit(result.status||1);
const Database=require('better-sqlite3'),db=new Database(':memory:');
if(db.prepare('SELECT 1 AS ready').get().ready!==1)throw Error('Database verification failed.');db.close();
console.log('Sima database driver compiled and verified for this host.');
