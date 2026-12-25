'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            key="chat-fab"
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={() => onToggleOpen(true)}
            aria-label="Open Safar Saathi AI Assistant"
            className="safar-card-3d fixed right-5 bottom-[68px] z-[550] hidden items-center gap-2 rounded-full border border-accent/60 bg-elevated/95 px-4 py-2.5 text-xs font-semibold text-ink backdrop-blur-md transition-colors duration-150 hover:border-accent hover:bg-accent-tint lg:flex"
          >
            <Sparkles className="h-4 w-4 text-accent" />
            <span className="whitespace-nowrap">Ask AI in Urdu / Roman Urdu</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.section
            key="chat-panel"
            aria-label="Safar Saathi AI Chat Assistant"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="safar-card-3d fixed inset-x-0 bottom-0 z-[700] flex h-[78vh] flex-col rounded-t-2xl border border-border-main bg-card lg:inset-auto lg:right-5 lg:bottom-[68px] lg:h-[580px] lg:w-[400px] lg:rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border-main px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/40 bg-accent-tint">
                  <MessageSquareText className="h-4 w-4 text-accent" />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm text-ink">
                    Safar Saathi AI Assistant
                  </h3>
                  <p className="text-xs text-ink-muted">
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleOpen(false)}
                  aria-label="Close AI chat drawer"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Quick prompt chips */}
            <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border-main px-4 py-2.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q)}
                  disabled={sending}
                  className="shrink-0 whitespace-nowrap rounded-full border border-border-main bg-elevated px-2.5 py-1 text-xs text-accent-text transition-colors hover:border-accent hover:bg-accent-tint disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Message stream */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {messages.length === 0 && (
                <div className="safar-well-3d rounded-xl border border-border-main bg-panel p-4 text-xs leading-relaxed text-ink-muted">
                  <p className="font-medium text-ink">
                    Ask for the fastest or cheapest route across Karachi.
                  </p>
                  <p className="mt-1">
                    Try <span className="text-accent-text">&quot;Nazimabad se Saddar sabse sasta tareeqa kya hai?&quot;</span> or Urdu script — recommended routes highlight automatically on the map.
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
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      dir={msg.isRtl ? 'rtl' : 'ltr'}
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm ${
                        msg.isRtl ? 'font-urdu text-right leading-loose' : 'leading-relaxed'
                      } ${
                        isUser
                          ? 'border border-accent/40 bg-accent-tint text-ink'
                          : 'border border-border-main bg-elevated text-ink'
                      }`}
                    >
                      {msg.text}

                      {!isUser && msg.source === 'cached_preview' && (
                        <div className="mt-2 flex items-center" dir="ltr">
                          <span className="rounded-full border border-warn/40 bg-warn-tint px-2 py-0.5 text-[11px] font-medium text-warn-text">
                            Cached preview
                          </span>
                        </div>
                      )}
                    </div>

                    {hasRouteAction && (
                      <div className="mt-1.5 flex w-[88%] items-center justify-between gap-2 rounded-lg border border-accent/35 bg-panel px-3 py-2 text-xs">
                        <div className="flex min-w-0 items-center gap-1.5 text-ink-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                          <span className="truncate text-ink">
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
                          className="safar-btn-primary-3d shrink-0 whitespace-nowrap rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90"
                        >
                          View Route
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {sending && (
                <div className="flex items-start">
                  <div className="flex items-center gap-1.5 rounded-xl border border-border-main bg-elevated px-3.5 py-2.5 text-xs text-ink-muted">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" />
                    <span className="ml-1">Finding corridor...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-bad-text" role="alert">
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
              className="flex items-end gap-2 border-t border-border-main p-3"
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
                className="max-h-24 flex-1 resize-none rounded-lg border border-border-main bg-panel px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="safar-btn-primary-3d flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
