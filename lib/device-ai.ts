type Availability = 'available'|'downloadable'|'downloading'|'unavailable';
type ModelOptions = {expectedInputs:{type:string;languages:string[]}[];expectedOutputs:{type:string;languages:string[]}[]};
type Session = {prompt(text:string, options:{signal:AbortSignal}):Promise<string>;destroy():void};
type Model = {
  availability(options:ModelOptions):Promise<Availability>;
  create(options:ModelOptions & {initialPrompts:{role:'system';content:string}[];signal:AbortSignal;monitor:(target:EventTarget)=>void}):Promise<Session>;
};
const options = {expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
function deviceModel() {return (globalThis as typeof globalThis & {LanguageModel?:Model}).LanguageModel;}
export async function deviceAIAvailability():Promise<Availability> {
  try {return await deviceModel()?.availability(options) || 'unavailable';}
  catch {return 'unavailable';}
}
export async function deviceReply(instruction:string, input:string, signal:AbortSignal, onProgress?:(percent:number)=>void) {
  const model = deviceModel();
  if (!model) throw Error('On-device AI is unavailable in this browser.');
  // Begin session creation directly from the user gesture so the browser can authorize its model download.
  const session = await model.create({...options,signal,initialPrompts:[{role:'system',content:instruction}],monitor(target) {
    target.addEventListener('downloadprogress',event=>onProgress?.(Math.round((event as Event & {loaded:number}).loaded*100)));
  }});
  try {
    const reply = (await session.prompt(input,{signal})).trim();
    if (!reply) throw Error('The on-device model returned an empty response.');
    return reply;
  } finally {session.destroy();}
}
