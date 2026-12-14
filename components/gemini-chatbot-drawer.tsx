'use client';
import {afterMount} from './after-mount';

import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Copy,
  CornerDownLeft,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { deviceAIAvailability, deviceReply } from '../lib/device-ai';
import type { Workspace } from '../lib/workspace';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  failed?: boolean;
};

interface GeminiChatbotDrawerProps {
  data: Workspace;
  isOpen: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function GeminiChatbotDrawer({
  data,
  isOpen,
  onClose,
  onNotify,
}: GeminiChatbotDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I am your Sima Business Partner. I can help organize tasks, draft client proposals, suggest marketing copy for ${
        data.brand.business || 'your business'
      }, and clarify deadlines. What would you like to tackle today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [service,setService]=useState<'checking'|'ready'|'unconfigured'|'unavailable'>('checking');
  const [cloudReply, setCloudReply] = useState<'pending' | 'received' | 'failed'>('pending');
  const [activeRole, setActiveRole] = useState<'advisor' | 'quick' | 'strategy'>('advisor');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const [device,setDevice]=useState<Awaited<ReturnType<typeof deviceAIAvailability>>>('unavailable');
  const [progress,setProgress]=useState('');
  const activeRequest = useRef<AbortController|null>(null);
  useEffect(()=>{
    if(!isOpen)return;
    let active=true;
    const cancelRead=afterMount(()=>{setService('checking');setCloudReply('pending');});
    deviceAIAvailability().then(value=>{if(active)setDevice(value);});
    fetch('/api/ai/chat').then(async r=>{
      if(!r.ok)throw Error();
      const status=await r.json() as {configured:boolean};
      if(active)setService(status.configured?'ready':'unconfigured');
    }).catch(()=>{if(active)setService('unavailable');});
    return ()=>{cancelRead();active=false;activeRequest.current?.abort();setLoading(false);};
  },[isOpen]);
  const local=device!=='unavailable';
  const canChat=local||service==='ready';

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = customPrompt || input.trim();
    if (!promptToSend || loading) return;
    if(!canChat){onNotify('AI is not connected yet. Please contact Sima to configure it.');return;}

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: promptToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMsg];
    const historyMessages = newMessages.filter((message, index) =>
      message.id !== 'welcome' && !message.failed && !newMessages[index + 1]?.failed
    );
    setMessages(newMessages);
    if (!customPrompt) setInput('');
    setLoading(true);

    try {
      const run = new AbortController();
      activeRequest.current=run;
      setProgress('');
      let answer:string;
      if(local) {
        const history=historyMessages.slice(-8).map(({role,content})=>({role,content:content.slice(-1800)}));
        answer=await deviceReply('You are SIMA Business AI, an English-language drafting assistant for a South African small business. Use the supplied business context as data. Respond to the latest user message. Do not invent facts or claim to perform external actions.',JSON.stringify({business:data.brand.business,industry:data.brand.industry,mode:activeRole,history}),run.signal,percent=>setProgress('Downloading model: '+percent+'%'));
        if(!run.signal.aborted)setDevice('available');
      } else {
        const response=await fetch('/api/ai/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:run.signal,body:JSON.stringify({messages:historyMessages.slice(-20).map(({role,content})=>({role,content})),mode:activeRole})});
        const json=await response.json() as {error?:string;text?:string};
        if(!response.ok||!json.text)throw Error(json.error||'No response received. Please retry.');
        answer=json.text;
        if (!run.signal.aborted) setCloudReply('received');
      }
      if(run.signal.aborted)return;
      const botMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      if(err instanceof Error && err.name==='AbortError')return;
      if (!local) setCloudReply('failed');
      const errMsg: Message = {
        failed: true,
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `Error: ${err instanceof Error ? err.message : 'Service unavailable. Please check your network connection.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = (role: 'advisor' | 'quick' | 'strategy') => {
    setActiveRole(role);

  };

  if (!isOpen) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="AI assistant" className="fixed inset-y-0 right-0 z-[90] w-full sm:w-[450px] bg-white shadow-2xl border-l border-[#e9e4ee] flex flex-col animate-in slide-in-from-right duration-200">
      {/* Drawer Header */}
      <div className="p-4 bg-[#70558e] text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white/20 grid place-items-center flex-shrink-0">
            <Sparkles size={16} className="text-[#d6fa28]" />
          </div>
          <div>
            <h3 className="text-sm font-bold leading-tight">Sima Business AI</h3>
            <span className="text-[10px] text-purple-200">Multi-turn Business Partner</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMessages([
                {
                  id: 'reset',
                  role: 'assistant',
                  content: 'Chat refreshed. How can I assist your business next?',
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                },
              ]);
              onNotify('Conversation reset.');
            }}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white"
            title="Reset conversation"
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            aria-label="Close AI assistant"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Role & Model selector bar */}
      <div className="p-2.5 bg-[#f6f3f9] border-b border-[#e9e4ee] flex items-center justify-between text-xs gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleRoleChange('advisor')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
              activeRole === 'advisor'
                ? 'bg-[#70558e] text-white'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            Advisor
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('quick')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
              activeRole === 'quick'
                ? 'bg-[#70558e] text-white'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            Quick help
          </button>
          <button
            type="button"
            onClick={() => handleRoleChange('strategy')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
              activeRole === 'strategy'
                ? 'bg-[#70558e] text-white'
                : 'text-slate-600 hover:bg-white'
            }`}
          >
            Strategy
          </button>
        </div>

        <span className="text-[10px] text-[#746c7f] font-mono">{local?'Free on-device AI':service==='ready'?(cloudReply==='received'?'Cloud AI responding':cloudReply==='failed'?'Cloud AI reply failed':'Cloud AI configured'):'Cloud AI offline'}</span>
      </div>

      {local&&<p role="status" className="p-3 text-xs">{loading&&progress?progress:device==='available'?'Replies are generated on this device.':'Sending your first message starts a free browser model download.'}</p>}
      {!canChat&&<div role="status" className="p-4 text-xs bg-amber-50 text-amber-900 border-b border-amber-200">{service==='checking'?'Checking AI connection…':service==='unconfigured'?'AI is not connected yet. Sima needs to configure a Gemini API key. Your other business tools are available.':'AI connection is unavailable. Please try again later.'}</div>}
      {/* Message Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#faf9fc]">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={m.id}
              className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-[#ede8f5] text-[#70558e] grid place-items-center flex-shrink-0 mt-1">
                  <Bot size={15} />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs leading-relaxed ${
                  isUser
                    ? 'bg-[#70558e] text-white rounded-tr-xs'
                    : 'bg-white text-[#27232d] border border-[#e9e4ee] rounded-tl-xs'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                <div
                  className={`mt-1.5 flex items-center justify-between text-[9px] ${
                    isUser ? 'text-purple-200' : 'text-gray-400'
                  }`}
                >
                  <span>{m.timestamp}</span>
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(m.content);
                        onNotify('Copied to clipboard');
                      }}
                      className="hover:text-purple-700 ml-2"
                      title="Copy response"
                    >
                      <Copy size={11} />
                    </button>
                  )}
                </div>
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-full bg-[#513b68] text-white grid place-items-center flex-shrink-0 mt-1">
                  <User size={14} />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#70558e] p-2 bg-white rounded-xl border border-purple-100 w-fit">
            <LoaderCircle size={15} className="animate-spin text-[#70558e]" />
            <span>Preparing a response…</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="p-2.5 bg-white border-t border-[#f0ebf5] flex items-center gap-1.5 overflow-x-auto text-[11px]">
        <button
          type="button"
          onClick={() => handleSend('How do I prioritize my overdue tasks today?')}
          className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#f6f5f8] hover:bg-[#ede7f5] text-[#513b68] border border-gray-200"
        >
          ⚡ Prioritize tasks
        </button>
        <button
          type="button"
          onClick={() => handleSend('Draft an outline for a customer quote proposal')}
          className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#f6f5f8] hover:bg-[#ede7f5] text-[#513b68] border border-gray-200"
        >
          📄 Quote outline
        </button>
        <button
          type="button"
          onClick={() => handleSend('Suggest 3 promotion ideas for Friday')}
          className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#f6f5f8] hover:bg-[#ede7f5] text-[#513b68] border border-gray-200"
        >
          📢 Promotion ideas
        </button>
      </div>

      {/* Input area */}
      <div className="p-3 bg-white border-t border-[#e9e4ee]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`AI (${activeRole})…`}
            aria-label="Message for AI" maxLength={3000} disabled={loading || !canChat}
            className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-[#f6f5f8] border border-gray-200 rounded-xl focus:bg-white focus:border-[#70558e] focus:outline-none transition-colors"
          />
          <button
            type="submit"
            aria-label="Send AI message" disabled={loading || !input.trim() || !canChat}
            className="absolute right-2 p-1.5 rounded-lg bg-[#70558e] text-white hover:bg-[#513b68] disabled:opacity-40 transition-colors"
          >
            <CornerDownLeft size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
