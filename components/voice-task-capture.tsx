'use client';
import {useEffect,useRef,useState} from 'react';
import {Mic,Square,Upload} from 'lucide-react';
import type {Workspace} from '../lib/workspace';
import {appendTasks} from '../lib/task-actions';
import {operatingRecordSchema} from '../lib/business-records';

type Draft={transcript:string;translation:string;language:string;tasks:{title:string;due:string}[]};
const accepted=['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/m4a','audio/aac'];

export function VoiceTaskCapture({data,workspace,projectId,save,readOnly}:{data:Workspace;workspace:string;projectId:string;save:(next:Workspace)=>Promise<boolean>;readOnly:boolean}){
 const [recording,setRecording]=useState(false),[file,setFile]=useState<File|null>(null),[draft,setDraft]=useState<Draft|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);if(recorder.current?.state==='recording')recorder.current.stop();stream.current?.getTracks().forEach(track=>track.stop())},[]);
 async function start(){
  setMessage('');setDraft(null);
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setMessage('Recording is unavailable in this browser. Upload an audio file instead.');return}
  try{
   const opened=await navigator.mediaDevices.getUserMedia({audio:true});stream.current=opened;
   const mime=accepted.find(type=>MediaRecorder.isTypeSupported(type))||'';
   const media=new MediaRecorder(opened,mime?{mimeType:mime}:undefined),parts:BlobPart[]=[];
   recorder.current=media;
   media.ondataavailable=event=>{if(event.data.size)parts.push(event.data)};
   media.onstop=()=>{if(timer.current)clearTimeout(timer.current);opened.getTracks().forEach(track=>track.stop());stream.current=null;setRecording(false);const suffix=media.mimeType.includes('mp4')?'m4a':media.mimeType.includes('ogg')?'ogg':'webm',clip=new File(parts,'voice-task.'+suffix,{type:media.mimeType});if(clip.size>3_000_000)setMessage('Recording exceeds 3 MB. Try a shorter note.');else setFile(clip)};
   media.start(500);setRecording(true);timer.current=setTimeout(()=>media.state==='recording'&&media.stop(),45_000);
  }catch{setMessage('Microphone access was not granted. Upload an audio file instead.')}
 }
 function stop(){if(recorder.current?.state==='recording')recorder.current.stop()}
 async function interpret(){
  if(!file)return;
  setBusy(true);setMessage('');setDraft(null);
  try{
   const form=new FormData();form.append('audio',file);
   const response=await fetch('/api/ai/voice-task?workspace='+encodeURIComponent(workspace),{method:'POST',body:form});
   const result=await response.json() as {error?:string;draft?:Draft};
   if(!response.ok||!result.draft)throw Error(result.error||'The voice note could not be read.');
   setDraft(result.draft);
  }catch(error){setMessage(error instanceof Error?error.message:'The voice note could not be read.')}finally{setBusy(false)}
 }
 async function approve(){
  if(!draft||busy||readOnly)return;
  setBusy(true);setMessage('');
  try{
   const id=crypto.randomUUID(),at=new Date().toISOString();
   const tasks=draft.tasks.filter(task=>task.title.trim()).map(task=>({title:task.title.trim(),done:false,assignee:'',start:'',due:task.due,stage:'todo' as const,priority:'medium' as const,source:{category:'record' as const,id,view:'operations' as const,rule:'voice-task-approved'}}));
   const withTasks=appendTasks(data,projectId,tasks);
   const linkedProject=projectId||withTasks.jobs[0]?.id||'';
   const note=operatingRecordSchema.parse({id,kind:'note',title:'Voice task request',body:`Transcript (${draft.language||'language unknown'}): ${draft.transcript}${draft.translation?`\nEnglish translation: ${draft.translation}`:''}`,projectId:linkedProject,date:at.slice(0,10),status:'active',createdAt:at});
   const next={...withTasks,operatingRecords:[...(data.operatingRecords||[]),note]};
   if(!await save(next))throw Error('The tasks could not be saved. Please try again.');
   setDraft(null);setFile(null);setMessage(`${tasks.length} reviewed task${tasks.length===1?'':'s'} saved to this job. The transcript is in the business records.`);
  }catch(error){setMessage(error instanceof Error?error.message:'The tasks could not be saved.')}finally{setBusy(false)}
 }
 return <section className="voice-task-capture" aria-label="Create tasks from a voice note">
  <div><span className="eyebrow">VOICE TO TASKS</span><h3>Tell SIMA what needs doing</h3><p className="muted">Record up to 45 seconds or upload a voice note. Review the transcript and tasks before saving anything.</p></div>
  <div className="button-row"><button type="button" className="btn" disabled={readOnly||busy} onClick={recording?stop:()=>void start()}>{recording?<><Square size={15}/>Stop recording</>:<><Mic size={15}/>Record voice note</>}</button><label className="btn voice-upload"><Upload size={15}/>Upload audio<input type="file" accept="audio/*" disabled={readOnly||busy||recording} onChange={event=>{const chosen=event.target.files?.[0];if(!chosen)return;if(chosen.size>3_000_000||!accepted.includes(chosen.type.split(';')[0])){setMessage('Choose WebM, OGG, MP4, MP3, WAV, M4A or AAC audio under 3 MB.');return}setFile(chosen);setDraft(null);setMessage('')}}/></label></div>
  {file&&<div className="voice-file"><span>{file.name} · {Math.round(file.size/1024)} KB</span><button className="btn" type="button" disabled={busy||readOnly} onClick={()=>void interpret()}>{busy?'Interpreting…':'Transcribe and suggest tasks'}</button></div>}
  {draft&&<div className="voice-review"><label className="field"><span>Original transcript · {draft.language||'language unknown'}</span><textarea rows={3} maxLength={4000} value={draft.transcript} onChange={event=>setDraft({...draft,transcript:event.target.value})}/></label>{draft.translation&&<label className="field"><span>English translation</span><textarea rows={3} maxLength={4000} value={draft.translation} onChange={event=>setDraft({...draft,translation:event.target.value})}/></label>}<p><b>Review the proposed tasks</b></p>{draft.tasks.map((task,index)=><div className="voice-task-row" key={index}><label className="field"><span>Task {index+1}</span><input maxLength={240} value={task.title} onChange={event=>setDraft({...draft,tasks:draft.tasks.map((item,i)=>i===index?{...item,title:event.target.value}:item)})}/></label><label className="field"><span>Due date, if known</span><input type="date" value={task.due} onChange={event=>setDraft({...draft,tasks:draft.tasks.map((item,i)=>i===index?{...item,due:event.target.value}:item)})}/></label></div>)}<div className="button-row"><button type="button" className="btn primary" disabled={busy||readOnly||!draft.tasks.some(task=>task.title.trim())} onClick={()=>void approve()}>Save reviewed tasks</button><button type="button" className="btn" onClick={()=>setDraft(null)}>Discard suggestions</button></div><p className="muted">SIMA stores the approved transcript and links it to the new tasks. The audio recording is not saved.</p></div>}
  {message&&<p role="status">{message}</p>}
 </section>
}
