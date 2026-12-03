import React, { useEffect, useRef, useState } from 'react';
import { Bot, CheckCircle2, Loader2, RotateCcw, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MarkdownBlock } from '../ui/MarkdownBlock';

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  toolCalls?: Array<{ name: string; resultSummary: string }> | null;
}

const STARTER_PROMPTS = [
  'What should I learn next based on my current skills?',
  'Add a study task to review PostgreSQL indexing tomorrow',
  'Which portfolio project should I build next?',
  'Help me organize a realistic weekly study schedule',
];

export function AgentModule() {
  const { workspace, apiFetch, refreshWorkspace } = useAuth();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch<{ conversation: { id: string }; messages: ChatMessage[] }>(
          '/api/agent/conversation'
        );
        if (active) {
          setConversationId(res.conversation.id);
          setMessages(res.messages);
        }
      } catch (err: any) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoadingHistory(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiFetch]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (text: string, reset = false) => {
    const clean = text.trim();
    if (!clean || sending) return;
    setError(null);
    setSending(true);
    setInput('');

    const optimisticMsg: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content: clean,
    };
    setMessages((prev) => (reset ? [optimisticMsg] : [...prev, optimisticMsg]));

    try {
      const res = await apiFetch<{
        conversationId: string;
        message: ChatMessage;
        toolCalls: Array<{ name: string; resultSummary: string }>;
      }>('/api/agent/chat', {
        method: 'POST',
        body: JSON.stringify({ message: clean, conversationId, reset }),
      });
      setConversationId(res.conversationId);
      setMessages((prev) => [...prev, res.message]);
      if (res.toolCalls && res.toolCalls.length > 0) {
        await refreshWorkspace();
      }
    } catch (err: any) {
      setError(err.message || 'Agent could not respond right now.');
    } finally {
      setSending(false);
    }
  };

  const handleNewChat = () => {
    setConversationId(null);
    setMessages([]);
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col rounded-xl border border-white/10 bg-[#13151B]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 px-6 py-4">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/module_ai_agent_orb_1796327297833.jpg"
            alt="CareerOS AI Agent"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg border border-white/10 object-cover"
          />
          <div>
            <h1 className="font-display text-base font-bold text-white">08. Your AI Career Agent</h1>
            <p className="text-xs text-[#8E95A3]">
              Grounded in your live goal ({workspace?.profile.targetGoal || 'Undecided'}), skills, roadmap &amp; focus pace
            </p>
          </div>
        </div>

        <button
          onClick={handleNewChat}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-1.5 text-xs font-medium text-[#C7CAD3] hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>New Thread</span>
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loadingHistory ? (
          <div className="flex items-center justify-center py-12 text-xs text-[#8E95A3]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading conversation…
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-8 text-center">
            <Bot className="mx-auto h-9 w-9 text-[#FF7A33]" />
            <h2 className="mt-3 font-display text-lg font-semibold text-white">
              Ask anything about your roadmap, skills, or projects
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
              Your AI Career Agent can explain concepts, suggest projects, search verified docs, and add study tasks directly to your workspace. Note: Guidance is educational—never a substitute for human judgment or guaranteed outcomes.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-lg border border-white/10 bg-[#0B0C10] px-3.5 py-2.5 text-left text-xs text-[#D1D5DB] hover:border-[#FF7A33]/60 hover:text-white transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl border px-4 py-3 ${
                  msg.role === 'user'
                    ? 'border-[#FF7A33]/40 bg-[#FF7A33]/12 text-white'
                    : 'border-white/8 bg-[#0B0C10] text-[#E5E7EB]'
                }`}
              >
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="mb-2.5 space-y-1 border-b border-white/8 pb-2">
                    {msg.toolCalls.map((tc, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-[11px] text-[#10B981]">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>Action executed: {tc.resultSummary}</span>
                      </div>
                    ))}
                  </div>
                )}
                {msg.role === 'user' ? (
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                ) : (
                  <MarkdownBlock content={msg.content} />
                )}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-xl border border-white/8 bg-[#0B0C10] px-4 py-3 text-xs text-[#9CA3AF]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF7A33]" />
              <span>Thinking with your CareerOS context…</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-2.5 text-xs text-[#FFB3C1]">
            {error}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-3 border-t border-white/8 p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your AI Career Agent or ask it to add a task/project..."
          className="flex-1 rounded-lg border border-white/12 bg-[#0B0C10] px-4 py-2.5 text-sm text-white placeholder:text-[#6B7280] focus:border-[#FF7A33] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#FF4D6D] to-[#FF7A33] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
