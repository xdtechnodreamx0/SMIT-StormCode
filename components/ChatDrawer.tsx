'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  MessageSquareText,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getStopById } from '@/data/karachi-routes';
import type {
  ChatMessage,
  ChatRouteResponse,
  HazardReport,
  TransitMode,
} from '@/types/transit';

const QUICK_PROMPTS = [
  'Nazimabad → Saddar?',
  'Gulshan → Clifton?',
  'اردو میں بتائیں',
];

interface ChatDrawerProps {
  open: boolean;
  onToggleOpen: (open: boolean) => void;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  originId: string;
  destinationId: string;
  hazards: HazardReport[];
  onApplyRoute: (params: {
    originStopId?: string | null;
    destinationStopId?: string | null;
    recommendedRouteId?: string | null;
    recommendedMode?: TransitMode | null;
  }) => void;
}

export function ChatDrawer({
  open,
  onToggleOpen,
  messages,
  onMessagesChange,
  originId,
  destinationId,
  hazards,
  onApplyRoute,
}: ChatDrawerProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending]);

  const idCounterRef = useRef(0);
  const nextMsgId = (prefix: 'u' | 'a') => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}-${messages.length}`;
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    setInput('');
    const userIsRtl = /[\u0600-\u06FF]/.test(trimmed);
    const userMsg: ChatMessage = {
      id: nextMsgId('u'),
      role: 'user',
      text: trimmed,
      isRtl: userIsRtl,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    onMessagesChange(nextMessages);
    setSending(true);

    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat_route',
          message: trimmed,
          currentOriginId: originId,
          currentDestinationId: destinationId,
          activeHazards: hazards.slice(0, 8).map((h) => ({
            category: h.category,
            severity: h.severity,
            locationLabel: h.locationLabel,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error('Could not reach route assistant.');
      }

      const data = (await res.json()) as ChatRouteResponse;
      // Only align RTL when reply actually contains Arabic/Urdu script characters
      const assistantIsRtl = /[\u0600-\u06FF]/.test(data.reply);

      const aiMsg: ChatMessage = {
        id: nextMsgId('a'),
        role: 'assistant',
        text: data.reply,
        isRtl: assistantIsRtl,
        language: data.language,
        originStopId: data.originStopId,
        destinationStopId: data.destinationStopId,
        recommendedRouteId: data.recommendedRouteId,
        recommendedMode: data.recommendedMode,
        source: data.source,
        timestamp: new Date().toISOString(),
      };

      onMessagesChange([...nextMessages, aiMsg]);

      // Auto-highlight route on map when structured IDs are returned
      if (data.originStopId || data.destinationStopId || data.recommendedRouteId) {
        onApplyRoute({
          originStopId: data.originStopId,
          destinationStopId: data.destinationStopId,
          recommendedRouteId: data.recommendedRouteId,
          recommendedMode: data.recommendedMode,
        });
      }
    } catch {
      setErrorMsg('Connection hiccup — please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onToggleOpen(true)}
        aria-label="Open Safar Saathi AI Assistant"
        className="fixed right-5 bottom-[68px] z-[550] hidden items-center gap-2 rounded-full border border-[#06b6d4]/60 bg-[#151b2b]/95 px-4 py-2.5 text-xs font-semibold text-[#eef0ff] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-150 hover:border-[#06b6d4] hover:bg-[#003640] lg:flex"
      >
        <Sparkles className="h-4 w-4 text-[#06b6d4]" />
        <span className="whitespace-nowrap">Ask AI in Urdu / Roman Urdu</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Safar Saathi AI Chat Assistant"
      className="fixed inset-x-0 bottom-0 z-[700] flex h-[78vh] flex-col rounded-t-2xl border border-[#2a3040] bg-[#111827] shadow-[0_16px_48px_rgba(0,0,0,0.65)] lg:inset-auto lg:right-5 lg:bottom-[68px] lg:h-[580px] lg:w-[400px] lg:rounded-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#2a3040] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#06b6d4]/40 bg-[#003640]">
            <MessageSquareText className="h-4 w-4 text-[#06b6d4]" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm text-[#eef0ff]">
              Safar Saathi AI Assistant
            </h3>
            <p className="text-xs text-[#a5abbf]">
              English · Roman Urdu · اردو
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => onMessagesChange([])}
              aria-label="Clear chat history"
              title="Clear chat history"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#a5abbf] transition-colors hover:bg-[#151b2b] hover:text-[#eef0ff]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleOpen(false)}
            aria-label="Close AI chat drawer"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#a5abbf] transition-colors hover:bg-[#151b2b] hover:text-[#eef0ff]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick prompt chips */}
      <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#2a3040] px-4 py-2.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendPrompt(q)}
            disabled={sending}
            className="shrink-0 whitespace-nowrap rounded-full border border-[#2a3040] bg-[#151b2b] px-2.5 py-1 text-xs text-[#acedff] transition-colors hover:border-[#06b6d4] hover:bg-[#003640] disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Message stream */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <div className="rounded-xl border border-[#2a3040] bg-[#0e1525] p-4 text-xs leading-relaxed text-[#a5abbf]">
            <p className="font-medium text-[#eef0ff]">
              Ask for the fastest or cheapest route across Karachi.
            </p>
            <p className="mt-1">
              Try <span className="text-[#acedff]">&quot;Nazimabad se Saddar sabse sasta tareeqa kya hai?&quot;</span> or Urdu script — recommended routes highlight automatically on the map.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const originStop = msg.originStopId ? getStopById(msg.originStopId) : undefined;
          const destStop = msg.destinationStopId ? getStopById(msg.destinationStopId) : undefined;
          const hasRouteAction =
            !isUser && (msg.originStopId || msg.destinationStopId || msg.recommendedRouteId);

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                dir={msg.isRtl ? 'rtl' : 'ltr'}
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm ${
                  msg.isRtl ? 'font-urdu text-right leading-loose' : 'leading-relaxed'
                } ${
                  isUser
                    ? 'border border-[#06b6d4]/40 bg-[#003640] text-[#eef0ff]'
                    : 'border border-[#2a3040] bg-[#151b2b] text-[#eef0ff]'
                }`}
              >
                {msg.text}

                {!isUser && msg.source === 'cached_preview' && (
                  <div className="mt-2 flex items-center" dir="ltr">
                    <span className="rounded-full border border-[#f59e0b]/40 bg-[#4b2800] px-2 py-0.5 text-[11px] font-medium text-[#ffdcbf]">
                      Cached preview
                    </span>
                  </div>
                )}
              </div>

              {hasRouteAction && (
                <div className="mt-1.5 flex w-[88%] items-center justify-between gap-2 rounded-lg border border-[#06b6d4]/35 bg-[#0e1525] px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5 text-[#a5abbf]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#06b6d4]" />
                    <span className="truncate text-[#eef0ff]">
                      {originStop && destStop
                        ? `${originStop.name.split('(')[0].trim()} → ${destStop.name.split('(')[0].trim()}`
                        : 'Highlighted on map'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyRoute({
                        originStopId: msg.originStopId,
                        destinationStopId: msg.destinationStopId,
                        recommendedRouteId: msg.recommendedRouteId,
                        recommendedMode: msg.recommendedMode,
                      });
                    }}
                    className="shrink-0 whitespace-nowrap rounded-md bg-[#06b6d4] px-2.5 py-1 text-xs font-semibold text-[#001f26] transition-colors hover:bg-[#22d3ee]"
                  >
                    View Route
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="flex items-start">
            <div className="rounded-xl border border-[#2a3040] bg-[#151b2b] px-3.5 py-2.5 text-xs text-[#a5abbf]">
              Finding the best Karachi corridor...
            </div>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs text-[#ffdad6]" role="alert">
            {errorMsg}
          </p>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="flex items-end gap-2 border-t border-[#2a3040] p-3"
      >
        <label htmlFor="chat-composer" className="sr-only">
          Ask Safar Saathi in English, Urdu, or Roman Urdu
        </label>
        <textarea
          id="chat-composer"
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void sendPrompt(input);
            }
          }}
          placeholder="Ask in English, Urdu, or Roman Urdu..."
          className="max-h-24 flex-1 resize-none rounded-lg border border-[#2a3040] bg-[#0e1525] px-3 py-2 text-sm text-[#eef0ff] placeholder:text-[#a5abbf]/70 focus:border-[#06b6d4] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#06b6d4] text-[#001f26] transition-colors hover:bg-[#22d3ee] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
