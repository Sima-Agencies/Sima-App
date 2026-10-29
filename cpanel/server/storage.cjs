const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');
const root=path.resolve(process.env.SIMA_DATA_DIR||path.join(process.cwd(),'private-data'));
fs.mkdirSync(root,{recursive:true,mode:0o700});
if(process.platform!=='win32')fs.chmodSync(root,0o700);
let connection;
function sqlite(){if(connection)return connection;const Database=require('better-sqlite3');connection=new Database(path.join(root,'sima.sqlite'));connection.pragma('journal_mode = WAL');connection.pragma('foreign_keys = ON');connection.pragma('busy_timeout = 10000');return connection;}
function statement(sql,params=[]){return {sql,params,bind(...values){return statement(sql,values);},async all(){const s=sqlite().prepare(sql),results=s.reader?s.all(...params):[];if(!s.reader)s.run(...params);return {success:true,results,meta:{}};},async run(){const s=sqlite().prepare(sql);if(s.reader)return {success:true,results:s.all(...params),meta:{}};const r=s.run(...params);return {success:true,results:[],meta:{changes:r.changes,last_row_id:Number(r.lastInsertRowid)}};},async raw(){return sqlite().prepare(sql).raw().all(...params);},async first(column){const row=sqlite().prepare(sql).get(...params);return column?row?.[column]??null:row??null;}};}
const DB={prepare:statement,async batch(items){const run=sqlite().transaction(()=>items.map(item=>{const s=sqlite().prepare(item.sql);if(s.reader)return {success:true,results:s.all(...item.params),meta:{}};const r=s.run(...item.params);return {success:true,results:[],meta:{changes:r.changes}};}));return run();},async exec(sql){sqlite().exec(sql);return {count:1,duration:0};}};
function filePath(key){if(!/^vault\/[a-f0-9-]{36}$/.test(key))throw Error('Invalid file identifier.');return path.join(root,'files',key.slice(6));}
const BUCKET={async put(key,bytes){const target=filePath(key);fs.mkdirSync(path.dirname(target),{recursive:true,mode:0o700});const data=bytes instanceof ArrayBuffer?Buffer.from(bytes):Buffer.from(bytes);fs.writeFileSync(target,data,{mode:0o600});return {};},async get(key){try{const data=fs.readFileSync(filePath(key));return {body:new Uint8Array(data),arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};}catch(e){if(e.code==='ENOENT')return null;throw e;}},async delete(key){try{fs.unlinkSync(filePath(key));}catch(e){if(e.code!=='ENOENT')throw e;}}};
module.exports={DB,BUCKET,sqlite,root};
