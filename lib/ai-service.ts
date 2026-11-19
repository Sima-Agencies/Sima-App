import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { getChatGPTUser, type ChatGPTUser } from '../app/chatgpt-auth';
import { isSameOrigin, readBoundedJson } from './request-security';
import { reserveAIRequest } from './ai-quota';

const reply=(body:unknown,status=200,extra:Record<string,string>={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...extra}});
export const aiConfigured=()=>Boolean(env.GEMINI_API_KEY);

export async function handleAI<T>(request:Request,schema:z.ZodType<T>,action:(input:T,user:ChatGPTUser)=>Promise<unknown>,maxBodyBytes=30000) {
  const user=await getChatGPTUser();
  if(!user)return reply({error:'Sign in before using Sima AI.'},401);
  if(!isSameOrigin(request))return reply({error:'Use AI from your Sima workspace.'},403);
  try {
    const input=schema.safeParse(await readBoundedJson(request,maxBodyBytes));
    if(!input.success)return reply({error:'Check your request. Keep messages short and try again.'},400);
    if(!aiConfigured())return reply({error:'Sima AI is not connected yet. A Gemini API key must be configured by Sima before it can respond.'},503);
    if(!env.DB)throw Error('Database unavailable');
    // Atomic and persistent: concurrent requests share one per-user minute quota.
    const allowed=await reserveAIRequest(env.DB,user.userId);
    if(!allowed)return reply({error:'You have reached the AI request limit. Please try again in a minute.'},429,{'Retry-After':'60'});
    return reply(await action(input.data,user));
  }catch(error){
    if(error instanceof SyntaxError || (error instanceof Error&&error.message==='invalid_json'))return reply({error:'Invalid request format.'},400);
    if(error instanceof Error&&error.message==='payload_too_large')return reply({error:'This request is too large. Shorten it and try again.'},413);
    if(error instanceof AIServiceError)return reply({error:error.message},error.status);
    console.error('Sima AI request failed', error instanceof Error ? error.name : 'UnknownError');
    return reply({error:'Sima AI is unavailable. Your saved work has not changed. Please try again later.'},503);
  }
}

class AIServiceError extends Error {constructor(message:string,public status:number){super(message);}}

export async function generateGemini(contents:{role:string;parts:({text:string}|{inlineData:{mimeType:string;data:string}})[]}[],systemInstruction:string,generationConfig:Record<string,unknown>={}) {
  const model=env.GEMINI_MODEL||'gemini-3.8-flash';
  if(!/^gemini-[a-z0-9.-]+$/.test(model))throw new AIServiceError('Sima AI configuration needs attention.',503);
  // Official Gemini REST API. The key and model selection stay on the server.
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const body = JSON.stringify({
    contents,
    systemInstruction: { parts: [{ text: systemInstruction }] },
    generationConfig: { maxOutputTokens: 1600, ...generationConfig },
  });
  const requestReply = (timeoutMs: number) => fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY! },
    body,
    signal: AbortSignal.timeout(timeoutMs),
  });

  let response: Response | undefined;
  try {
    response = await requestReply(10000);
  } catch (error) {
    console.warn('Gemini request failed before headers', error instanceof Error ? error.name : 'UnknownError');
  }

  if (!response || [502, 503, 504].includes(response.status)) {
    if (response) {
      console.warn('Retrying Gemini after upstream status', response.status);
      await response.body?.cancel();
    }
    try {
      response = await requestReply(15000);
    } catch (error) {
      console.error('Gemini retry failed before headers', error instanceof Error ? error.name : 'UnknownError');
      throw new AIServiceError('Cloud AI is taking too long to respond. Please try again.', 504);
    }
  }
  if(!response.ok){
    console.error('Gemini returned status',response.status);
    throw new AIServiceError(response.status===429?'Sima AI is busy. Try again shortly.':'Sima AI could not respond. Please try again later.',response.status===429?429:503);
  }
  const result=await response.json() as {candidates?:{content?:{parts?:{text?:string;thought?:boolean}[]}}[]};
  const text=result.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
  if(!text)throw new AIServiceError('Sima AI could not produce a response. Please rephrase your request.',502);
  return text;
}
