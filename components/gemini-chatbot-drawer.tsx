'use client';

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
import type { Workspace } from '../lib/workspace';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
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
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.8-flash');
  const [activeRole, setActiveRole] = useState<'advisor' | 'quick' | 'strategy'>('advisor');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const getSystemInstruction = () => {
    const businessContext = `Current business name: "${data.brand.business || 'Unnamed'}", Industry: "${
      data.brand.industry || 'SMME'
    }", Tone: "${data.brand.tone || 'Professional & friendly'}". Active projects count: ${data.jobs.length}.`;

    if (activeRole === 'quick') {
      return `You are a rapid response task and operations coordinator for this business. Keep answers under 3 punchy bullet points. ${businessContext}`;
    }
    if (activeRole === 'strategy') {
      return `You are an executive brand strategist and commercial advisor. Provide high-level, rigorous business guidance on pricing, proposals, growth, and cash flow. ${businessContext}`;
    }
    return `You are Sima AI, a warm, professional everyday business partner for an SMME owner. Help them draft copy, prioritize tasks, refine customer communications, and plan project milestones. ${businessContext}`;
  };

  const handleSend = async (customPrompt?: string) => {
    const promptToSend = customPrompt || input.trim();
    if (!promptToSend || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: promptToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    if (!customPrompt) setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          model: selectedModel,
          systemInstruction: getSystemInstruction(),
        }),
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error || 'Failed to generate response.');
      }

      const botMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: json.text || 'I have reviewed your request. Let me know if you would like me to adjust or expand upon this.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errMsg: Message = {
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
    if (role === 'quick') {
      setSelectedModel('gemini-3.1-flash-lite');
    } else if (role === 'strategy') {
      setSelectedModel('gemini-4-argon');
    } else {
      setSelectedModel('gemini-3.8-flash');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[450px] bg-white shadow-2xl border-l border-[#e9e4ee] flex flex-col animate-in slide-in-from-right duration-200">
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
            Advisor (Flash)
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
            Fast (Lite)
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
            Strategy (Argon)
          </button>
        </div>

        <span className="text-[10px] text-[#746c7f] font-mono">{selectedModel}</span>
      </div>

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
            <span>Thinking with {selectedModel}…</span>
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
            placeholder={`Ask Sima AI (${activeRole})…`}
            disabled={loading}
            className="w-full pl-3.5 pr-10 py-2.5 text-xs bg-[#f6f5f8] border border-gray-200 rounded-xl focus:bg-white focus:border-[#70558e] focus:outline-none transition-colors"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="absolute right-2 p-1.5 rounded-lg bg-[#70558e] text-white hover:bg-[#513b68] disabled:opacity-40 transition-colors"
          >
            <CornerDownLeft size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
