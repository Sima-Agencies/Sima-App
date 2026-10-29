const fs=require('node:fs'),path=require('node:path');
const {sqlite}=require('../server/storage.cjs');
const db=sqlite();db.exec('CREATE TABLE IF NOT EXISTS sima_schema_migrations(name TEXT PRIMARY KEY,applied_at TEXT NOT NULL)');
for(const name of fs.readdirSync(path.join(__dirname,'../drizzle')).filter(n=>n.endsWith('.sql')).sort()){
 if(db.prepare('SELECT name FROM sima_schema_migrations WHERE name=?').get(name))continue;
 db.transaction(()=>{db.exec(fs.readFileSync(path.join(__dirname,'../drizzle',name),'utf8'));db.prepare('INSERT INTO sima_schema_migrations VALUES(?,?)').run(name,new Date().toISOString());})();
 console.log('Applied schema:',name);
}
