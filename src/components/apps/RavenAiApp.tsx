import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUp,
  Check,
  Copy,
  MessageSquare,
  Plus,
  RefreshCw,
  Sparkles,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { streamRavenAiChat, type RavenAiChatMode } from '../../core/desktopBridge';
import { RavenLogo } from '../RavenLogo';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

interface RavenAiAppProps {
  initialQuery?: string;
  onGoHome: () => void;
}

const STORAGE_KEY = 'raven_ai_sessions_v1';

const STARTER_PROMPTS = [
  {
    title: 'Napsat e-mail',
    prompt: 'Pomoz mi napsat stručný a zdvořilý e-mail se žádostí o schůzku příští týden.',
  },
  {
    title: 'Vysvětlit jednoduše',
    prompt: 'Vysvětli jednoduše a lidsky, jak funguje kvantový počítač a k čemu je dobrý.',
  },
  {
    title: 'Naplánovat víkend',
    prompt: 'Navrhni konkrétní dvoudenní itinerář na víkend v Českém Švýcarsku včetně praktických tipů.',
  },
  {
    title: 'Kdo tě vytvořil?',
    prompt: 'Kdo tě vytvořil a co všechno v prohlížeči Raven umíš?',
  },
];

function createEmptySession(): ChatSession {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Nová konverzace',
    updatedAt: Date.now(),
    messages: [],
  };
}

function FormattedAiText({ text }: { text: string }) {
  const [copiedBlock, setCopiedBlock] = useState<number | null>(null);
  const segments = text.split(/(```[\s\S]*?```)/g);

  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-[#202124] dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="px-1.5 py-0.5 rounded-md bg-[#F1F3F4] dark:bg-[#303134] text-[13px] font-mono-tabular"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-3 text-[15px] leading-[1.72] text-[#202124] dark:text-[#E8EAED]">
      {segments.map((seg, segIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).trim();
          const firstNl = inner.indexOf('\n');
          const lang = firstNl > 0 && firstNl < 20 ? inner.slice(0, firstNl).trim() : '';
          const code = lang ? inner.slice(firstNl + 1) : inner;

          return (
            <div
              key={segIdx}
              className="rounded-2xl overflow-hidden bg-[#1E1F22] text-[#E8EAED] border border-[#3C4043] my-3"
            >
              <div className="px-4 py-2 bg-[#292A2D] border-b border-[#3C4043] flex items-center justify-between text-[11.5px] text-[#9AA0A6]">
                <span className="font-mono-tabular">{lang || 'kód'}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(code).catch(() => {});
                    setCopiedBlock(segIdx);
                    setTimeout(() => setCopiedBlock(null), 1600);
                  }}
                  className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                >
                  {copiedBlock === segIdx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Zkopírováno
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Kopírovat
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-[12.5px] font-mono-tabular leading-relaxed">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.split('\n');
        return (
          <div key={segIdx} className="space-y-1.5">
            {lines.map((rawLine, lineIdx) => {
              const line = rawLine.trim();
              if (!line) return <div key={lineIdx} className="h-1" />;

              if (/^#{1,3}\s+/.test(line)) {
                return (
                  <h3 key={lineIdx} className="text-[16px] font-semibold pt-2">
                    {renderInline(line.replace(/^#{1,3}\s+/, ''))}
                  </h3>
                );
              }
              if (/^[-*•]\s+/.test(line)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                    <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] shrink-0" />
                    <span>{renderInline(line.replace(/^[-*•]\s+/, ''))}</span>
                  </div>
                );
              }
              if (/^\d+[.)]\s+/.test(line)) {
                const num = line.match(/^(\d+[.)])\s+/)?.[1] || '1.';
                return (
                  <div key={lineIdx} className="flex items-start gap-2.5 pl-1">
                    <span className="font-medium text-[#1A73E8] dark:text-[#8AB4F8] shrink-0 font-mono-tabular">
                      {num}
                    </span>
                    <span>{renderInline(line.replace(/^\d+[.)]\s+/, ''))}</span>
                  </div>
                );
              }
              return <p key={lineIdx}>{renderInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export function RavenAiApp({ initialQuery, onGoHome }: RavenAiAppProps) {
  const consumedInitialRef = useRef<string>('');
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [createEmptySession()];
  });
  const [activeId, setActiveId] = useState<string>(() => sessions[0]?.id || '');
  const [aiMode, setAiMode] = useState<RavenAiChatMode>('fast');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [sessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, sending]);

  const handleNewChat = () => {
    const fresh = createEmptySession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setError(null);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        const fresh = createEmptySession();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) {
        setActiveId(filtered[0].id);
      }
      return filtered;
    });
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending || !activeSession) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: Date.now(),
    };

    const nextMessages = [...activeSession.messages, userMsg];
    const nextTitle =
      activeSession.messages.length === 0
        ? trimmed.length > 38
          ? `${trimmed.slice(0, 38)}…`
          : trimmed
        : activeSession.title;

    const aiMsgId = `a-${Date.now()}`;
    const placeholderMsg: ChatMessage = {
      id: aiMsgId,
      role: 'assistant',
      text: '',
      createdAt: Date.now(),
    };

    const controller = new AbortController();
    streamAbortRef.current?.abort();
    streamAbortRef.current = controller;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: nextTitle, updatedAt: Date.now(), messages: [...nextMessages, placeholderMsg] }
          : s
      )
    );
    setInput('');
    setError(null);
    setSending(true);

    try {
      const finalReply = await streamRavenAiChat(
        nextMessages.map((m) => ({ role: m.role, text: m.text })),
        aiMode,
        (chunk) => {
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSession.id
                ? {
                    ...s,
                    updatedAt: Date.now(),
                    messages: s.messages.map((m) =>
                      m.id === aiMsgId ? { ...m, text: m.text + chunk } : m
                    ),
                  }
                : s
            )
          );
        },
        controller.signal
      );

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? {
                ...s,
                updatedAt: Date.now(),
                messages: s.messages.map((m) =>
                  m.id === aiMsgId ? { ...m, text: finalReply } : m
                ),
              }
            : s
        )
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, messages: s.messages.filter((m) => m.id !== aiMsgId || m.text.trim().length > 0) }
            : s
        )
      );
      setError(err instanceof Error ? err.message : 'Raven AI momentálně neodpovídá.');
    } finally {
      if (streamAbortRef.current === controller) streamAbortRef.current = null;
      setSending(false);
    }
  };

  useEffect(() => {
    const q = (initialQuery || '').trim();
    if (!q || consumedInitialRef.current === q) return;
    consumedInitialRef.current = q;
    void sendMessage(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const hasMessages = activeSession.messages.length > 0;

  return (
    <div className="flex-1 flex min-h-0 bg-white dark:bg-[#1B1C1D] text-[#202124] dark:text-[#E8EAED] overflow-hidden">
      {/* Gemini-style Sidebar */}
      <aside className="hidden md:flex w-[264px] shrink-0 flex-col bg-[#F0F4F9] dark:bg-[#202124] px-3 py-4">
        <div className="flex items-center justify-between px-2 mb-5">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2 cursor-pointer"
          >
            <RavenLogo className="w-5 h-5 text-[#1A73E8] dark:text-[#8AB4F8]" />
            <span className="text-[17px] font-medium tracking-[-0.015em]">Raven AI</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="mb-5 w-fit inline-flex items-center gap-2.5 h-10 px-4 rounded-full bg-[#DDE3EA] hover:bg-[#D0D7E0] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-[13.5px] font-medium text-[#202124] dark:text-[#E8EAED] transition cursor-pointer"
        >
          <SquarePen className="w-4 h-4" />
          Nový chat
        </button>

        <div className="px-2.5 mb-2 text-[12px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
          Nedávné
        </div>

        <div className="flex-1 overflow-y-auto space-y-0.5">
          {sessions.map((s) => {
            const active = s.id === activeSession?.id;
            return (
              <div
                key={s.id}
                className={`group flex items-center gap-2 px-3 py-2 rounded-full text-[13px] transition ${
                  active
                    ? 'bg-[#D3E3FD] dark:bg-[#004A77]/70 text-[#041E49] dark:text-[#C2E7FF] font-medium'
                    : 'text-[#444746] dark:text-[#C4C7C5] hover:bg-[#E1E5EA] dark:hover:bg-[#2D2E30]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span className="truncate">{s.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSession(s.id)}
                  aria-label={`Smazat chat ${s.title}`}
                  className="opacity-0 group-hover:opacity-100 p-1 text-[#5F6368] hover:text-rose-600 rounded-full cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-3 mt-2 px-2.5 text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
          Vyvinuto Týmem ze společnosti Raven
        </div>
      </aside>

      {/* Main Borderless Canvas */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Mobile Header */}
        <div className="md:hidden px-4 py-3 flex items-center justify-between border-b border-[#E8EAED] dark:border-[#303134]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
            <span className="font-medium text-sm">Raven AI</span>
          </div>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F0F4F9] dark:bg-[#303134] text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nový
          </button>
        </div>

        {/* Scroll Region */}
        <div className={`flex-1 overflow-y-auto px-4 sm:px-8 ${hasMessages ? 'py-6' : 'flex items-center justify-center py-8'}`}>
          <div className="w-full max-w-[760px] mx-auto">
            {!hasMessages ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
                className="flex flex-col items-center text-center"
              >
                <div className="mb-4 inline-flex items-center gap-2 text-[#1A73E8] dark:text-[#8AB4F8]">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h1 className="text-[34px] sm:text-[42px] font-normal tracking-[-0.025em] leading-[1.15] text-[#202124] dark:text-[#E8EAED]">
                  Dobrý den
                </h1>
                <p className="mt-2 text-[18px] sm:text-[21px] font-normal text-[#5F6368] dark:text-[#9AA0A6]">
                  S čím vám mohu dnes pomoci?
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 max-w-[640px]">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => void sendMessage(item.prompt)}
                      className="px-4 py-2.5 rounded-full bg-[#F0F4F9] hover:bg-[#E1E7F0] dark:bg-[#282A2C] dark:hover:bg-[#333537] text-[13.5px] text-[#202124] dark:text-[#E8EAED] transition cursor-pointer"
                    >
                      {item.title}
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <div className="space-y-7 pb-6">
                {activeSession.messages
                  .filter((msg) => msg.role === 'user' || msg.text.length > 0)
                  .map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'user' ? (
                        <div className="max-w-[78%] px-5 py-3 rounded-[24px] rounded-tr-md bg-[#F0F4F9] dark:bg-[#2D2F31] text-[#202124] dark:text-[#E8EAED] text-[15px] leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </div>
                      ) : (
                        <div className="flex items-start gap-3.5 max-w-full w-full">
                          <div className="mt-1 w-7 h-7 rounded-full bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <FormattedAiText text={msg.text} />
                            <div className="mt-2.5 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(msg.text).catch(() => {});
                                  setCopiedId(msg.id);
                                  setTimeout(() => setCopiedId(null), 1500);
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-[#F0F4F9] dark:text-[#9AA0A6] dark:hover:bg-[#303134] transition cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    Zkopírováno
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Kopírovat
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}

                {sending &&
                  !activeSession.messages[activeSession.messages.length - 1]?.text && (
                    <div className="flex items-center gap-3.5">
                      <div className="w-7 h-7 rounded-full bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 animate-pulse" />
                      </div>
                      <div className="flex items-center gap-1.5 text-[13px] text-[#5F6368] dark:text-[#9AA0A6]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] animate-bounce [animation-delay:120ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] animate-bounce [animation-delay:240ms]" />
                      </div>
                    </div>
                  )}

                {error && (
                  <div
                    role="alert"
                    className="p-4 rounded-2xl bg-rose-500/10 text-[13px] text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3"
                  >
                    <span>{error}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const lastUser = [...activeSession.messages]
                          .reverse()
                          .find((m) => m.role === 'user');
                        if (lastUser) void sendMessage(lastUser.text);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-600 text-white text-xs font-medium shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Zkusit znovu
                    </button>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </div>

        {/* Floating Gemini Composer */}
        <div className="px-4 sm:px-8 pb-5 pt-2">
          <form
            onSubmit={handleSubmit}
            className="max-w-[760px] mx-auto rounded-[28px] bg-[#F0F4F9] dark:bg-[#282A2C] border border-transparent focus-within:border-[#DADCE0] dark:focus-within:border-[#444746] focus-within:bg-white dark:focus-within:bg-[#2D2F31] px-5 pt-3.5 pb-2.5 shadow-sm transition"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              placeholder="Zeptejte se Raven AI"
              aria-label="Zpráva pro Raven AI"
              className="w-full max-h-[160px] bg-transparent text-[15px] resize-none focus:outline-none text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6]"
            />
            <div className="mt-2 flex items-center justify-between">
              <div
                role="group"
                aria-label="Režim Raven AI"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[12px]"
              >
                <button
                  type="button"
                  onClick={() => setAiMode('fast')}
                  className={`px-3 py-1 rounded-full font-medium transition cursor-pointer ${
                    aiMode === 'fast'
                      ? 'bg-white dark:bg-[#3C4043] text-[#202124] dark:text-white shadow-xs'
                      : 'text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                >
                  Rychlý
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('smart')}
                  className={`px-3 py-1 rounded-full font-medium transition cursor-pointer ${
                    aiMode === 'smart'
                      ? 'bg-white dark:bg-[#3C4043] text-[#202124] dark:text-white shadow-xs'
                      : 'text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                >
                  Hloubkový
                </button>
              </div>

              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Odeslat zprávu"
                className="w-9 h-9 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] disabled:bg-[#DADCE0] dark:bg-[#8AB4F8] dark:hover:bg-[#AECBFA] dark:disabled:bg-[#3C4043] text-white dark:text-[#202124] inline-flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </form>
          <p className="mt-2 text-center text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
            Raven AI byl vytvořen Týmem ze společnosti Raven a může se občas mýlit.
          </p>
        </div>
      </main>
    </div>
  );
}
