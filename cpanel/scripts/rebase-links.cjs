const {sqlite}=require('../server/storage.cjs');
const db=sqlite(),origin=new URL(process.env.APP_ORIGIN).origin;
db.transaction(()=>{for(const row of db.prepare('SELECT user_id,data FROM sima_workspaces').all()){
  let workspace;try{workspace=JSON.parse(row.data);}catch{continue;}
  const profile=workspace.publicProfile;if(!profile?.publishedUrl||!profile.slug)continue;
  const url=origin+'/p/'+encodeURIComponent(profile.slug);if(profile.publishedUrl===url)continue;
  profile.publishedUrl=url;
  db.prepare('UPDATE sima_workspaces SET data=?,revision=revision+1,updated_at=? WHERE user_id=?').run(JSON.stringify(workspace),new Date().toISOString(),row.user_id);
}})();
