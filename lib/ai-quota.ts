export const AI_RATE_SQL=`INSERT INTO sima_ai_rate_limits (user_id,window_start,requests) VALUES (?, ?, 1)
  ON CONFLICT(user_id) DO UPDATE SET requests=CASE WHEN window_start=excluded.window_start THEN requests+1 ELSE 1 END,
  window_start=excluded.window_start WHERE window_start!=excluded.window_start OR requests<10 RETURNING requests`;
type QuotaDatabase={prepare:(query:string)=>{bind:(...values:(string|number)[])=>{first:()=>Promise<unknown>}}};
export async function reserveAIRequest(db:QuotaDatabase,userId:string,time=Date.now()){
  return Boolean(await db.prepare(AI_RATE_SQL).bind(userId,Math.floor(time/60000)).first());
}
