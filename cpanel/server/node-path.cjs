const fs=require('node:fs'),path=require('node:path');
// Passenger can expose lsnode as execPath; child maintenance jobs need the real Node CLI.
const candidate=path.join(path.dirname(process.execPath),process.platform==='win32'?'node.exe':'node');
module.exports=fs.existsSync(candidate)?candidate:process.execPath;
