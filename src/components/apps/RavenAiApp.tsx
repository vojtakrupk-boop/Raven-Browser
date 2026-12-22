import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  BookmarkPlus,
  Check,
  Code2,
  Copy,
  Download,
  FileDown,
  Image as ImageIcon,
  KeyRound,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  Volume2,
  Wand2,
  Wrench,
} from 'lucide-react';
import {
  deleteGeneratedImage,
  loadGeneratedImages,
  saveGeneratedImage,
  type StoredGeneratedImage,
} from '../../core/aiImageStore';
import {
  analyzeImageWithRavenAiClient,
  generateRavenAiImage,
  getRavenApiBase,
  runRavenAiToolClient,
  streamRavenAiChat,
  type RavenAiChatMode,
} from '../../core/desktopBridge';
import {
  analyzeTextStats,
  buildQrSvgString,
  computeSha256Hex,
  decodeBase64Utf8,
  encodeBase64Utf8,
  formatJsonSafe,
  generateSecurePassword,
  parseUnixTimestamp,
} from '../../core/smartTools';
import { createNote, loadNotes, saveNotes } from '../../core/notesStore';
import { pushToast, triggerAnimatedDownloadToast } from '../../core/toastBus';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';
import { RavenLogo } from '../RavenLogo';

type RavenAiSection = 'chat' | 'images' | 'tools' | 'utils';
type AiToolId = 'summarize' | 'rewrite' | 'email' | 'code' | 'eli5' | 'brainstorm' | 'quiz' | 'vision';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  imageId?: string;
  imagePrompt?: string;
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

interface RavenAiAppProps {
  initialQuery?: string;
  currentPageUrl?: string;
  onRecordDownload?: (filename: string, sizeBytes: number, mimeType: string) => void;
  onGoHome: () => void;
}

const STORAGE_KEY = 'raven_ai_sessions_v1';

const STARTER_PROMPTS = [
  {
    title: 'Vytvořit obrázek',
    prompt: '/obrazek minimalistický krkavec letící nad horským jezerem při západu slunce',
  },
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

const IMAGE_STYLES = [
  { id: 'realistic', label: 'Foto' },
  { id: 'illustration', label: 'Ilustrace' },
  { id: 'minimal', label: 'Minimal' },
  { id: '3d', label: '3D' },
  { id: 'watercolor', label: 'Akvarel' },
  { id: 'cyberpunk', label: 'Kyberpunk' },
  { id: 'logo', label: 'Logo' },
  { id: 'anime', label: 'Anime' },
] as const;

const ASPECT_RATIOS = ['1:1', '16:9', '9:16', '4:3', '3:4'] as const;

const AI_TOOLS: Array<{ id: AiToolId; label: string; desc: string; placeholder: string }> = [
  { id: 'summarize', label: 'Shrnutí textu', desc: 'Rychlý výtah v bodech', placeholder: 'Vložte článek, poznámky nebo delší text…' },
  { id: 'rewrite', label: 'Oprava a přepis', desc: 'Stylistika a gramatika', placeholder: 'Vložte text, který chcete vylepšit nebo opravit…' },
  { id: 'email', label: 'Napsat e-mail', desc: 'Hotová zpráva s předmětem', placeholder: 'Např.: Omluva za zpoždění o 10 minut a návrh nového času…' },
  { id: 'code', label: 'Pomoc s kódem', desc: 'Oprava chyb i nový kód', placeholder: 'Popište funkci nebo vložte chybu / kus kódu…' },
  { id: 'eli5', label: 'Vysvětlit jednoduše', desc: 'Bez odborného žargonu', placeholder: 'Např.: Jak funguje inflace nebo DNS?' },
  { id: 'brainstorm', label: 'Brainstorming', desc: '8 konkrétních nápadů', placeholder: 'Např.: Nápady na letní projekt nebo dárek pro kamaráda…' },
  { id: 'quiz', label: 'Studijní kvíz', desc: '5 otázek s odpověďmi', placeholder: 'Vložte téma nebo výpisky ze školy…' },
  { id: 'vision', label: 'Analýza obrázku / OCR', desc: 'Popis nebo přepis textu', placeholder: 'Volitelný dotaz k nahranému obrázku…' },
];

const REWRITE_TONES = ['přirozený', 'formální', 'přátelský', 'stručný', 'přesvědčivý'];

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
                    pushToast({ title: 'Kód zkopírován do schránky', kind: 'success', durationMs: 2000 });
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

function triggerBlobDownload(filename: string, content: string, mimeType: string, onRecord?: RavenAiAppProps['onRecordDownload']) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  const kb = `${Math.max(1, Math.round(blob.size / 1024))} KB`;
  triggerAnimatedDownloadToast(filename, kb);
  onRecord?.(filename, blob.size, mimeType);
}

function triggerDataUrlDownload(dataUrl: string, filename: string, mimeType: string, onRecord?: RavenAiAppProps['onRecordDownload']) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  const estBytes = Math.round((dataUrl.length * 3) / 4);
  const kb = `${Math.max(1, Math.round(estBytes / 1024))} KB`;
  triggerAnimatedDownloadToast(filename, kb);
  onRecord?.(filename, estBytes, mimeType);
}

function formatTimeHm(ts: number): string {
  return new Date(ts).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
}

export function RavenAiApp({ initialQuery, currentPageUrl, onRecordDownload, onGoHome }: RavenAiAppProps) {
  const consumedInitialRef = useRef<string>('');
  const [section, setSection] = useState<RavenAiSection>('chat');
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
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Image generator & gallery state (persisted safely in IndexedDB, never overflows localStorage!)
  const [gallery, setGallery] = useState<StoredGeneratedImage[]>([]);
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgStyle, setImgStyle] = useState<string>('realistic');
  const [imgRatio, setImgRatio] = useState<string>('1:1');
  const [imgEnhance, setImgEnhance] = useState(true);
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<StoredGeneratedImage | null>(null);

  // Smart AI Tools state
  const [activeTool, setActiveTool] = useState<AiToolId>('summarize');
  const [toolInput, setToolInput] = useState('');
  const [toolTone, setToolTone] = useState('přirozený');
  const [toolOutput, setToolOutput] = useState('');
  const [toolLoading, setToolLoading] = useState(false);
  const [toolError, setToolError] = useState<string | null>(null);
  const [visionFile, setVisionFile] = useState<{ dataUrl: string; base64: string; mime: string; name: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Offline Utilities state
  const [pwLen, setPwLen] = useState(20);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwNum, setPwNum] = useState(true);
  const [pwSym, setPwSym] = useState(true);
  const [pwResult, setPwResult] = useState(() =>
    generateSecurePassword({ length: 20, uppercase: true, lowercase: true, numbers: true, symbols: true })
  );
  const [qrInput, setQrInput] = useState(
    currentPageUrl && !currentPageUrl.startsWith('raven://') ? currentPageUrl : 'https://www.seznam.cz'
  );
  const [devInput, setDevInput] = useState('{"prohlizec":"Raven","zdarma":true,"ai":["chat","obrazky","nastroje"]}');
  const [devOutput, setDevOutput] = useState('');
  const [devError, setDevError] = useState<string | null>(null);
  const [statsInput, setStatsInput] = useState('');
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)));

  const galleryMap = useMemo(() => {
    const map = new Map<string, StoredGeneratedImage>();
    for (const item of gallery) map.set(item.id, item);
    return map;
  }, [gallery]);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0];

  const { isListening: listening, start: startVoice, stop: stopVoice, isSupported: voiceSupported } = useVoiceSearch({
    lang: 'cs-CZ',
    onTranscript: (transcript, isFinal) => {
      if (isFinal && transcript.trim()) {
        setInput((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      }
    },
  });

  useEffect(() => {
    loadGeneratedImages().then((items) => {
      setGallery(items);
      if (items[0]) setActiveImage(items[0]);
    });
  }, []);

  useEffect(() => {
    try {
      // Strictly strip any heavy binary fields before persisting to localStorage
      const safeSessions = sessions.slice(0, 30).map((s) => ({
        ...s,
        messages: s.messages.slice(-60).map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text.slice(0, 12000),
          createdAt: m.createdAt,
          imageId: m.imageId,
          imagePrompt: m.imagePrompt,
        })),
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeSessions));
    } catch {
      // ignore quota errors safely
    }
  }, [sessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, sending]);

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const stopGeneration = () => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setSending(false);
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession?.id
          ? { ...s, messages: s.messages.filter((m) => m.role === 'user' || m.text.trim().length > 0 || m.imageId) }
          : s
      )
    );
  };

  const handleNewChat = () => {
    stopGeneration();
    const fresh = createEmptySession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setError(null);
    setSection('chat');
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

  const handleExportChat = () => {
    if (!activeSession || activeSession.messages.length === 0) return;
    const md = [
      `# ${activeSession.title}`,
      `_Exportováno z Raven AI (${new Date().toLocaleString('cs-CZ')})_`,
      '',
      ...activeSession.messages.map((m) =>
        `### ${m.role === 'user' ? 'Vy' : 'Raven AI'} (${formatTimeHm(m.createdAt)})\n\n${m.text}\n`
      ),
    ].join('\n');
    const safeName = activeSession.title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'raven-chat';
    triggerBlobDownload(`${safeName}.md`, md, 'text/markdown;charset=utf-8', onRecordDownload);
  };

  const speakText = async (id: string, text: string) => {
    if (speakingId === id) {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
      setSpeakingId(null);
      return;
    }
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    const short = text.replace(/```[\s\S]*?```/g, '').replace(/[*#`]/g, '').trim().slice(0, 240);
    if (!short) return;
    setSpeakingId(id);
    try {
      const audio = new Audio(`${getRavenApiBase()}/api/tts?lang=cs&text=${encodeURIComponent(short)}`);
      audioRef.current = audio;
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => {
        if ('speechSynthesis' in window) {
          const u = new SpeechSynthesisUtterance(short);
          u.lang = 'cs-CZ';
          u.onend = () => setSpeakingId(null);
          u.onerror = () => setSpeakingId(null);
          window.speechSynthesis.speak(u);
        } else {
          setSpeakingId(null);
        }
      };
      await audio.play();
    } catch {
      setSpeakingId(null);
    }
  };

  const generateInlineImage = async (promptText: string) => {
    if (!activeSession) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: `/obrazek ${promptText}`,
      createdAt: Date.now(),
    };
    const nextTitle = activeSession.messages.length === 0 ? `Obrázek: ${promptText.slice(0, 28)}` : activeSession.title;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: nextTitle, updatedAt: Date.now(), messages: [...s.messages, userMsg] }
          : s
      )
    );
    setInput('');
    setError(null);
    setSending(true);
    try {
      const res = await generateRavenAiImage({
        prompt: promptText,
        style: imgStyle,
        aspectRatio: imgRatio,
        enhance: imgEnhance,
      });
      const entry: StoredGeneratedImage = {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        prompt: promptText,
        enhancedPrompt: res.enhancedPrompt,
        style: res.style,
        aspectRatio: res.aspectRatio,
        seed: res.seed,
        width: res.width,
        height: res.height,
        imageDataUrl: res.imageDataUrl,
        createdAt: Date.now(),
      };
      await saveGeneratedImage(entry);
      setGallery((prev) => [entry, ...prev]);
      setActiveImage(entry);
      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: `Obrázek byl zdarma vygenerován (${res.width}×${res.height}, styl ${res.style}).`,
        createdAt: Date.now(),
        imageId: entry.id,
        imagePrompt: promptText,
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id ? { ...s, updatedAt: Date.now(), messages: [...s.messages, aiMsg] } : s
        )
      );
      pushToast({ title: 'Obrázek vygenerován zdarma', kind: 'success', durationMs: 2500 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Obrázek se nepodařilo vygenerovat.');
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (textToSend: string, replaceLastAssistant = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending || !activeSession) return;

    const imgCmdMatch = trimmed.match(/^\/(obrazek|obrázek|image|img)\s+(.+)/i);
    if (imgCmdMatch && !replaceLastAssistant) {
      await generateInlineImage(imgCmdMatch[2].trim());
      return;
    }

    let baseMessages = activeSession.messages;
    if (replaceLastAssistant) {
      const lastUserIdx = [...baseMessages].reverse().findIndex((m) => m.role === 'user');
      if (lastUserIdx >= 0) {
        baseMessages = baseMessages.slice(0, baseMessages.length - lastUserIdx);
      }
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: Date.now(),
    };

    const nextMessages = replaceLastAssistant ? baseMessages : [...baseMessages, userMsg];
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
    if (!replaceLastAssistant) setInput('');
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

  const handleGenerateImage = async (customSeed?: number) => {
    const p = imgPrompt.trim();
    if (p.length < 2 || imgLoading) return;
    setImgLoading(true);
    setImgError(null);
    try {
      const res = await generateRavenAiImage({
        prompt: p,
        style: imgStyle,
        aspectRatio: imgRatio,
        seed: customSeed,
        enhance: imgEnhance,
      });
      const entry: StoredGeneratedImage = {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        prompt: p,
        enhancedPrompt: res.enhancedPrompt,
        style: res.style,
        aspectRatio: res.aspectRatio,
        seed: res.seed,
        width: res.width,
        height: res.height,
        imageDataUrl: res.imageDataUrl,
        createdAt: Date.now(),
      };
      await saveGeneratedImage(entry);
      setGallery((prev) => [entry, ...prev]);
      setActiveImage(entry);
      pushToast({ title: 'Obrázek je hotový', description: `${res.width}×${res.height} · zdarma`, kind: 'success', durationMs: 2500 });
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Nepodařilo se vygenerovat obrázek.');
    } finally {
      setImgLoading(false);
    }
  };

  const handleRunTool = async () => {
    if (toolLoading) return;
    setToolLoading(true);
    setToolError(null);
    setToolOutput('');
    try {
      if (activeTool === 'vision') {
        if (!visionFile) {
          throw new Error('Nejdříve vyberte nebo nahrajte obrázek.');
        }
        const res = await analyzeImageWithRavenAiClient({
          imageBase64: visionFile.base64,
          mimeType: visionFile.mime,
          question: toolInput.trim() || undefined,
        });
        setToolOutput(res.reply);
      } else {
        if (!toolInput.trim()) {
          throw new Error('Zadejte prosím text nebo zadání.');
        }
        const res = await runRavenAiToolClient({
          tool: activeTool,
          text: toolInput,
          tone: toolTone,
        });
        setToolOutput(res.output);
      }
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Nástroj momentálně neodpovídá.');
    } finally {
      setToolLoading(false);
    }
  };

  const handleVisionUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setToolError('Vyberte prosím obrázek menší než 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      setVisionFile({ dataUrl, base64, mime: file.type || 'image/png', name: file.name });
      setToolError(null);
    };
    reader.readAsDataURL(file);
  };

  const qrSvg = useMemo(() => buildQrSvgString(qrInput.trim() || 'https://raven.local', 8, 3), [qrInput]);
  const textStats = useMemo(() => analyzeTextStats(statsInput), [statsInput]);
  const parsedTs = useMemo(() => parseUnixTimestamp(tsInput), [tsInput]);

  const hasMessages = activeSession.messages.length > 0;
  const activeToolMeta = AI_TOOLS.find((t) => t.id === activeTool) || AI_TOOLS[0];

  const navItems: Array<{ id: RavenAiSection; label: string; icon: typeof MessageSquare }> = [
    { id: 'chat', label: 'AI Chat', icon: MessageSquare },
    { id: 'images', label: 'Generátor obrázků', icon: ImageIcon },
    { id: 'tools', label: 'Chytré nástroje', icon: Wand2 },
    { id: 'utils', label: 'Offline utility', icon: Wrench },
  ];

  return (
    <div className="flex-1 flex min-h-0 bg-white dark:bg-[#1B1C1D] text-[#202124] dark:text-[#E8EAED] overflow-hidden">
      {/* Sidebar */}
      <aside className="hidden md:flex w-[264px] shrink-0 flex-col bg-[#F0F4F9] dark:bg-[#202124] px-3 py-4">
        <div className="flex items-center justify-between px-2 mb-4">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2 cursor-pointer"
          >
            <RavenLogo className="w-5 h-5 text-[#1A73E8] dark:text-[#8AB4F8]" />
            <span className="text-[17px] font-medium tracking-[-0.015em]">Raven AI</span>
          </button>
        </div>

        {/* Mode Switcher */}
        <nav aria-label="Režimy Raven AI" className="space-y-0.5 mb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#1A73E8] text-white shadow-xs'
                    : 'text-[#444746] dark:text-[#C4C7C5] hover:bg-[#E1E5EA] dark:hover:bg-[#2D2E30]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleNewChat}
          className="mb-4 w-fit inline-flex items-center gap-2.5 h-9 px-4 rounded-full bg-[#DDE3EA] hover:bg-[#D0D7E0] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-[13px] font-medium text-[#202124] dark:text-[#E8EAED] transition cursor-pointer"
        >
          <SquarePen className="w-3.5 h-3.5" />
          Nový chat
        </button>

        <div className="px-2.5 mb-1.5 text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
          Nedávné konverzace
        </div>

        <div className="flex-1 overflow-y-auto space-y-0.5">
          {sessions.map((s) => {
            const active = section === 'chat' && s.id === activeSession?.id;
            return (
              <div
                key={s.id}
                className={`group flex items-center gap-2 px-3 py-1.5 rounded-full text-[12.5px] transition ${
                  active
                    ? 'bg-[#D3E3FD] dark:bg-[#004A77]/70 text-[#041E49] dark:text-[#C2E7FF] font-medium'
                    : 'text-[#444746] dark:text-[#C4C7C5] hover:bg-[#E1E5EA] dark:hover:bg-[#2D2E30]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(s.id);
                    setSection('chat');
                  }}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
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
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-3 mt-2 px-2.5 text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
          Vyvinuto Týmem ze společnosti Raven
        </div>
      </aside>

      {/* Main Canvas */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Mobile Header + Tabs */}
        <div className="md:hidden px-3 py-2.5 flex items-center justify-between gap-2 border-b border-[#E8EAED] dark:border-[#303134] overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap cursor-pointer ${
                    active ? 'bg-[#1A73E8] text-white' : 'bg-[#F0F4F9] dark:bg-[#303134] text-[#444746] dark:text-[#C4C7C5]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label.split(' ')[0]}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#F0F4F9] dark:bg-[#303134] text-xs font-medium shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {/* CHAT VIEW */}
          {section === 'chat' && (
            <motion.div
              key="section-chat"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="flex-1 flex flex-col min-h-0"
            >
              {hasMessages && (
                <div className="px-4 sm:px-8 py-2 border-b border-[#E8EAED] dark:border-[#2C2D30] flex items-center justify-between gap-3">
                  <span className="text-[12.5px] font-medium truncate text-[#5F6368] dark:text-[#9AA0A6]">
                    {activeSession.title} · {activeSession.messages.length}{' '}
                    {activeSession.messages.length === 1
                      ? 'zpráva'
                      : activeSession.messages.length >= 2 && activeSession.messages.length <= 4
                      ? 'zprávy'
                      : 'zpráv'}
                  </span>
                  <button
                    type="button"
                    onClick={handleExportChat}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-[#F0F4F9] dark:text-[#9AA0A6] dark:hover:bg-[#303134] cursor-pointer shrink-0"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Export (.md)
                  </button>
                </div>
              )}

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

                      <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 max-w-[660px]">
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
                        .filter((msg) => msg.role === 'user' || msg.text.length > 0 || msg.imageId)
                        .map((msg, idx, arr) => {
                          const img = msg.imageId ? galleryMap.get(msg.imageId) : undefined;
                          const isLastAssistant = msg.role === 'assistant' && idx === arr.length - 1;
                          return (
                            <motion.div
                              key={msg.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                              {msg.role === 'user' ? (
                                <div className="max-w-[78%]">
                                  <div className="px-5 py-3 rounded-[24px] rounded-tr-md bg-[#F0F4F9] dark:bg-[#2D2F31] text-[#202124] dark:text-[#E8EAED] text-[15px] leading-relaxed whitespace-pre-wrap">
                                    {msg.text}
                                  </div>
                                  <div className="mt-1 pr-2 text-right text-[10.5px] text-[#9AA0A6] font-mono-tabular">
                                    {formatTimeHm(msg.createdAt)}
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start gap-3.5 max-w-full w-full">
                                  <div className="mt-1 w-7 h-7 rounded-full bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
                                    <Sparkles className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <FormattedAiText text={msg.text} />
                                    {img && (
                                      <motion.div
                                        initial={{ opacity: 0, scale: 0.96 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.35 }}
                                        className="mt-3 max-w-[420px] rounded-2xl overflow-hidden border border-[#DADCE0] dark:border-[#3C4043] bg-[#F1F3F4] dark:bg-[#292A2D]"
                                      >
                                        <img
                                          src={img.imageDataUrl}
                                          alt={img.prompt}
                                          className="w-full h-auto block"
                                        />
                                        <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                                          <span className="truncate">{img.width}×{img.height} · {img.style}</span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              triggerDataUrlDownload(
                                                img.imageDataUrl,
                                                `raven-ai-${img.seed}.jpg`,
                                                'image/jpeg',
                                                onRecordDownload
                                              )
                                            }
                                            className="inline-flex items-center gap-1 font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer shrink-0"
                                          >
                                            <Download className="w-3.5 h-3.5" />
                                            Stáhnout
                                          </button>
                                        </div>
                                      </motion.div>
                                    )}
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          navigator.clipboard?.writeText(msg.text).catch(() => {});
                                          setCopiedId(msg.id);
                                          pushToast({ title: 'Odpověď zkopírována', kind: 'success', durationMs: 1800 });
                                          setTimeout(() => setCopiedId(null), 1500);
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-[#F0F4F9] dark:text-[#9AA0A6] dark:hover:bg-[#303134] transition cursor-pointer"
                                      >
                                        {copiedId === msg.id ? (
                                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                        {copiedId === msg.id ? 'Zkopírováno' : 'Kopírovat'}
                                      </button>
                                        <button
                                          type="button"
                                          onClick={() => void speakText(msg.id, msg.text)}
                                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] transition cursor-pointer ${
                                            speakingId === msg.id
                                              ? 'bg-[#E8F0FE] dark:bg-[#8AB4F8]/20 text-[#1A73E8] dark:text-[#8AB4F8]'
                                              : 'text-[#5F6368] hover:bg-[#F0F4F9] dark:text-[#9AA0A6] dark:hover:bg-[#303134]'
                                          }`}
                                        >
                                          <Volume2 className="w-3.5 h-3.5" />
                                          {speakingId === msg.id ? 'Zastavit' : 'Přečíst'}
                                        </button>
                                        {!msg.imageId && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const notes = loadNotes();
                                              const note = createNote({
                                                title: activeSession.title !== 'Nová konverzace' ? activeSession.title : 'Odpověď z Raven AI',
                                                content: msg.text,
                                                color: 'blue',
                                                tags: ['ai'],
                                              });
                                              saveNotes([note, ...notes]);
                                              pushToast({
                                                title: 'Uloženo do Raven Poznámek',
                                                kind: 'success',
                                                durationMs: 2200,
                                              });
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-[#F0F4F9] dark:text-[#9AA0A6] dark:hover:bg-[#303134] transition cursor-pointer"
                                          >
                                            <BookmarkPlus className="w-3.5 h-3.5" />
                                            Do poznámek
                                          </button>
                                        )}
                                        {isLastAssistant && !msg.imageId && !sending && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const lastUser = [...activeSession.messages]
                                                .reverse()
                                                .find((m) => m.role === 'user');
                                              if (lastUser) void sendMessage(lastUser.text, true);
                                            }}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-[#F0F4F9] dark:text-[#9AA0A6] dark:hover:bg-[#303134] transition cursor-pointer"
                                          >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            Znovu
                                          </button>
                                        )}
                                        <span className="ml-1 text-[10.5px] text-[#9AA0A6] font-mono-tabular">
                                          {formatTimeHm(msg.createdAt)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                              )}
                            </motion.div>
                          );
                        })}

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

              {/* Composer */}
              <div className="px-4 sm:px-8 pb-5 pt-2">
                {!sending && (
                  <div className="max-w-[760px] mx-auto mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    {[
                      { label: 'Shrnout', text: 'Shrň stručně v bodech: ' },
                      { label: 'Opravit češtinu', text: 'Oprav pravopis a stylistiku tohoto textu:\n' },
                      { label: 'Napsat e-mail', text: 'Napiš zdvořilý a stručný e-mail: ' },
                      { label: 'Vysvětlit jednoduše', text: 'Vysvětli jednoduše jako pro začátečníka: ' },
                      { label: 'Napsat kód', text: 'Napiš čistý a krátký kód pro: ' },
                      { label: 'Obrázek', text: '/obrazek ' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setInput(preset.text)}
                        className="px-2.5 py-1 rounded-full bg-[#F0F4F9] hover:bg-[#E1E7F0] dark:bg-[#282A2C] dark:hover:bg-[#333537] text-[11.5px] text-[#444746] dark:text-[#BDC1C6] whitespace-nowrap shrink-0 transition cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage(input);
                  }}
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
                    placeholder="Zeptejte se Raven AI nebo napište /obrazek <popis>"
                    aria-label="Zpráva pro Raven AI"
                    className="w-full max-h-[160px] bg-transparent text-[15px] resize-none focus:outline-none text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6]"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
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
                        type="button"
                        onClick={() => setSection('images')}
                        title="Otevřít generátor obrázků"
                        className="px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-black/5 dark:text-[#9AA0A6] dark:hover:bg-white/10 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Obrázek</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {voiceSupported && (
                        <button
                          type="button"
                          onClick={() => (listening ? stopVoice() : startVoice())}
                          aria-label={listening ? 'Zastavit diktování' : 'Hlasové diktování'}
                          title={listening ? 'Zastavit diktování' : 'Hlasové diktování'}
                          className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition cursor-pointer ${
                            listening
                              ? 'bg-rose-500 text-white animate-pulse'
                              : 'text-[#5F6368] hover:bg-black/5 dark:text-[#9AA0A6] dark:hover:bg-white/10'
                          }`}
                        >
                          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                      )}
                      {sending ? (
                        <button
                          type="button"
                          onClick={stopGeneration}
                          aria-label="Zastavit generování"
                          className="w-9 h-9 rounded-full bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center justify-center transition cursor-pointer shrink-0"
                        >
                          <Square className="w-3.5 h-3.5 fill-current" />
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={!input.trim()}
                          aria-label="Odeslat zprávu"
                          className="w-9 h-9 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] disabled:bg-[#DADCE0] dark:bg-[#8AB4F8] dark:hover:bg-[#AECBFA] dark:disabled:bg-[#3C4043] text-white dark:text-[#202124] inline-flex items-center justify-center transition cursor-pointer shrink-0"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </form>
                <p className="mt-2 text-center text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                  Raven AI byl vytvořen Týmem ze společnosti Raven a může se občas mýlit.
                </p>
              </div>
            </motion.div>
          )}

          {/* FREE IMAGE GENERATOR */}
          {section === 'images' && (
            <motion.div
              key="section-images"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex-1 overflow-y-auto px-4 sm:px-8 py-6"
            >
              <div className="max-w-[920px] mx-auto space-y-6">
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Generátor obrázků Raven AI</h1>
                  <p className="mt-1 text-[13.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Vytvářejte obrázky zcela zdarma z českého i anglického popisu. Výsledky se ukládají přímo do galerie v prohlížeči.
                  </p>
                </div>

                <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
                  <textarea
                    rows={3}
                    value={imgPrompt}
                    onChange={(e) => setImgPrompt(e.target.value)}
                    placeholder="Popište obrázek, např.: Futuristické nádraží v Praze za deště, odrazy neonů na mokré dlažbě, kinematografické světlo…"
                    className="w-full rounded-2xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] p-3.5 text-[14.5px] focus:outline-none focus:border-[#1A73E8] resize-none"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {IMAGE_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setImgStyle(st.id)}
                          className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition cursor-pointer ${
                            imgStyle === st.id
                              ? 'bg-[#1A73E8] text-white'
                              : 'bg-white dark:bg-[#303134] text-[#444746] dark:text-[#C4C7C5] border border-[#DADCE0] dark:border-[#3C4043]'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      {ASPECT_RATIOS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setImgRatio(r)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-mono-tabular transition cursor-pointer ${
                            imgRatio === r
                              ? 'bg-[#202124] dark:bg-white text-white dark:text-[#202124] font-semibold'
                              : 'bg-white dark:bg-[#303134] text-[#5F6368] dark:text-[#9AA0A6] border border-[#DADCE0] dark:border-[#3C4043]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-[12.5px] text-[#444746] dark:text-[#C4C7C5] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={imgEnhance}
                        onChange={(e) => setImgEnhance(e.target.checked)}
                        className="w-4 h-4 accent-[#1A73E8] rounded"
                      />
                      Automaticky přeložit a vylepšit popis pro vyšší kvalitu
                    </label>

                    <button
                      type="button"
                      disabled={imgLoading || imgPrompt.trim().length < 2}
                      onClick={() => void handleGenerateImage()}
                      className="h-10 px-5 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] disabled:opacity-50 text-white text-[13.5px] font-medium inline-flex items-center gap-2 cursor-pointer transition"
                    >
                      <Sparkles className={`w-4 h-4 ${imgLoading ? 'animate-spin' : ''}`} />
                      {imgLoading ? 'Generuji obrázek…' : 'Vygenerovat zdarma'}
                    </button>
                  </div>

                  {imgError && (
                    <div role="alert" className="p-3 rounded-xl bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
                      {imgError}
                    </div>
                  )}
                </div>

                {/* Preview Canvas */}
                {(imgLoading || activeImage) && (
                  <div className="rounded-3xl border border-[#DADCE0] dark:border-[#3C4043] bg-[#F8F9FA] dark:bg-[#202124] overflow-hidden">
                    {imgLoading ? (
                      <div className="h-[360px] flex flex-col items-center justify-center gap-3 raven-shimmer bg-[#EAECEF] dark:bg-[#292A2D]">
                        <Sparkles className="w-8 h-8 text-[#1A73E8] dark:text-[#8AB4F8] animate-pulse" />
                        <p className="text-[13.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                          Kreslím váš obrázek… obvykle 5–15 sekund
                        </p>
                      </div>
                    ) : activeImage ? (
                      <motion.div
                        key={activeImage.id}
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.35 }}
                      >
                        <div className="flex items-center justify-center bg-[#111318] p-3">
                          <img
                            src={activeImage.imageDataUrl}
                            alt={activeImage.prompt}
                            className="max-h-[400px] w-auto rounded-2xl object-contain"
                          />
                        </div>
                        <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-medium truncate">{activeImage.prompt}</p>
                            <p className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                              {activeImage.width}×{activeImage.height} · styl {activeImage.style} · seed {activeImage.seed}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setImgPrompt(activeImage.prompt);
                                void handleGenerateImage(Math.floor(Math.random() * 9999999));
                              }}
                              className="h-9 px-3.5 rounded-full border border-[#DADCE0] dark:border-[#3C4043] text-[12.5px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Nová varianta
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(activeImage.enhancedPrompt).catch(() => {});
                                pushToast({ title: 'Vylepšený prompt zkopírován', kind: 'success', durationMs: 2000 });
                              }}
                              className="h-9 px-3.5 rounded-full border border-[#DADCE0] dark:border-[#3C4043] text-[12.5px] inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Prompt
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                triggerDataUrlDownload(
                                  activeImage.imageDataUrl,
                                  `raven-ai-${activeImage.seed}.jpg`,
                                  'image/jpeg',
                                  onRecordDownload
                                )
                              }
                              className="h-9 px-4 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Stáhnout obrázek
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </div>
                )}

                {/* Gallery */}
                {gallery.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-[14px] font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                      Vaše galerie ({gallery.length})
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {gallery.map((item) => (
                        <div
                          key={item.id}
                          className={`group relative rounded-2xl overflow-hidden border transition cursor-pointer ${
                            activeImage?.id === item.id
                              ? 'border-[#1A73E8] ring-2 ring-[#1A73E8]/30'
                              : 'border-[#DADCE0] dark:border-[#3C4043]'
                          }`}
                        >
                          <img
                            src={item.imageDataUrl}
                            alt={item.prompt}
                            onClick={() => setActiveImage(item)}
                            className="w-full h-32 object-cover block"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteGeneratedImage(item.id);
                              setGallery((prev) => prev.filter((g) => g.id !== item.id));
                              if (activeImage?.id === item.id) setActiveImage(null);
                            }}
                            aria-label="Smazat obrázek"
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 inline-flex items-center justify-center transition cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SMART AI TOOLS */}
          {section === 'tools' && (
            <motion.div
              key="section-tools"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex-1 overflow-y-auto px-4 sm:px-8 py-6"
            >
              <div className="max-w-[920px] mx-auto space-y-6">
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Chytré AI nástroje</h1>
                  <p className="mt-1 text-[13.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Rychlé jednoúčelové nástroje na psaní, učení, kódování i čtení textu z nahraných obrázků.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {AI_TOOLS.map((t) => {
                    const active = activeTool === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveTool(t.id);
                          setToolError(null);
                        }}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                          active
                            ? 'border-[#1A73E8] bg-[#E8F0FE] dark:bg-[#1A73E8]/20 text-[#174EA6] dark:text-[#C2E7FF]'
                            : 'border-[#DADCE0] dark:border-[#3C4043] bg-white dark:bg-[#242528] hover:bg-[#F8F9FA] dark:hover:bg-[#2E3033]'
                        }`}
                      >
                        <div className="text-[13px] font-semibold">{t.label}</div>
                        <div className="text-[11px] opacity-75 mt-0.5">{t.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
                  {activeTool === 'vision' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleVisionUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-9 px-4 rounded-full bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
                      >
                        <ScanSearch className="w-4 h-4" />
                        {visionFile ? `Změnit: ${visionFile.name}` : 'Nahrát obrázek (max. 3 MB)'}
                      </button>
                      {visionFile && (
                        <img
                          src={visionFile.dataUrl}
                          alt="Náhled"
                          className="h-14 w-14 rounded-xl object-cover border border-[#DADCE0] dark:border-[#3C4043]"
                        />
                      )}
                    </div>
                  )}

                  {(activeTool === 'rewrite' || activeTool === 'email') && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] mr-1">Tón:</span>
                      {REWRITE_TONES.map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => setToolTone(tone)}
                          className={`px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer ${
                            toolTone === tone
                              ? 'bg-[#1A73E8] text-white'
                              : 'bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043]'
                          }`}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>
                  )}

                  <textarea
                    rows={4}
                    value={toolInput}
                    onChange={(e) => setToolInput(e.target.value)}
                    placeholder={activeToolMeta.placeholder}
                    className="w-full rounded-2xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] p-3.5 text-[14px] focus:outline-none focus:border-[#1A73E8] resize-y"
                  />

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={toolLoading}
                      onClick={() => void handleRunTool()}
                      className="h-10 px-5 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] disabled:opacity-50 text-white text-[13.5px] font-medium inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Wand2 className={`w-4 h-4 ${toolLoading ? 'animate-spin' : ''}`} />
                      {toolLoading ? 'Zpracovávám…' : `Spustit: ${activeToolMeta.label}`}
                    </button>
                  </div>

                  {toolError && (
                    <div role="alert" className="p-3 rounded-xl bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
                      {toolError}
                    </div>
                  )}
                </div>

                {toolOutput && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-5 rounded-3xl bg-white dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043]"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[12.5px] font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
                        Výsledek — {activeToolMeta.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(toolOutput).catch(() => {});
                          pushToast({ title: 'Výsledek zkopírován', kind: 'success', durationMs: 2000 });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] text-[#5F6368] hover:bg-[#F0F4F9] dark:hover:bg-[#303134] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Kopírovat
                      </button>
                    </div>
                    <FormattedAiText text={toolOutput} />
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {/* OFFLINE SMART UTILITIES */}
          {section === 'utils' && (
            <motion.div
              key="section-utils"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex-1 overflow-y-auto px-4 sm:px-8 py-6"
            >
              <div className="max-w-[920px] mx-auto space-y-5">
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Chytré offline utility</h1>
                  <p className="mt-1 text-[13.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Fungují okamžitě přímo ve vašem zařízení — žádná data se nikam neodesílají.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Password Generator */}
                  <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-3">
                    <div className="flex items-center gap-2 font-semibold text-[14.5px]">
                      <KeyRound className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                      Generátor bezpečných hesel
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular text-[13.5px] break-all flex items-center justify-between gap-2">
                      <span>{pwResult.password}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(pwResult.password).catch(() => {});
                          pushToast({ title: 'Heslo zkopírováno', kind: 'success', durationMs: 2000 });
                        }}
                        className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                        aria-label="Kopírovat heslo"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[#5F6368] dark:text-[#9AA0A6]">Délka: {pwLen} znaků</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {pwResult.strengthLabel} ({pwResult.entropyBits} bitů)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={48}
                      value={pwLen}
                      onChange={(e) => {
                        const len = Number(e.target.value);
                        setPwLen(len);
                        setPwResult(
                          generateSecurePassword({ length: len, uppercase: pwUpper, lowercase: true, numbers: pwNum, symbols: pwSym })
                        );
                      }}
                      className="w-full accent-[#1A73E8]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={pwUpper} onChange={(e) => setPwUpper(e.target.checked)} /> A–Z
                        </label>
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={pwNum} onChange={(e) => setPwNum(e.target.checked)} /> 0–9
                        </label>
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={pwSym} onChange={(e) => setPwSym(e.target.checked)} /> !@#
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPwResult(
                            generateSecurePassword({ length: pwLen, uppercase: pwUpper, lowercase: true, numbers: pwNum, symbols: pwSym })
                          )
                        }
                        className="px-3 py-1 rounded-full bg-[#1A73E8] text-white font-medium cursor-pointer"
                      >
                        Nové heslo
                      </button>
                    </div>
                  </div>

                  {/* Offline QR Code Generator */}
                  <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-3">
                    <div className="flex items-center gap-2 font-semibold text-[14.5px]">
                      <QrCode className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                      Offline QR kód
                    </div>
                    <input
                      type="text"
                      value={qrInput}
                      onChange={(e) => setQrInput(e.target.value)}
                      placeholder="https://... nebo krátký text"
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] text-[13px] focus:outline-none focus:border-[#1A73E8]"
                    />
                    <div className="flex items-center justify-between gap-4">
                      {qrSvg ? (
                        <img
                          src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}`}
                          alt="QR kód"
                          className="w-28 h-28 rounded-xl bg-white p-1 border border-[#DADCE0]"
                        />
                      ) : (
                        <div className="w-28 h-28 rounded-xl bg-white/60 dark:bg-black/20 flex items-center justify-center text-[11px] text-center p-2 text-[#5F6368]">
                          Max. 134 bajtů UTF-8
                        </div>
                      )}
                      <div className="flex-1 space-y-2">
                        <p className="text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                          Kód vzniká lokálně bez posílání odkazu na cizí server.
                        </p>
                        {qrSvg && (
                          <button
                            type="button"
                            onClick={() => triggerBlobDownload('raven-qr.svg', qrSvg, 'image/svg+xml', onRecordDownload)}
                            className="h-9 px-3.5 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Stáhnout SVG
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Dev Tools: JSON / Base64 / SHA-256 */}
                  <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-3 md:col-span-2">
                    <div className="flex items-center gap-2 font-semibold text-[14.5px]">
                      <Code2 className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                      Vývojářské převodníky (JSON · Base64 · SHA-256)
                    </div>
                    <textarea
                      rows={3}
                      value={devInput}
                      onChange={(e) => setDevInput(e.target.value)}
                      className="w-full rounded-xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] p-3 font-mono-tabular text-[12.5px] focus:outline-none focus:border-[#1A73E8]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const r = formatJsonSafe(devInput, false);
                          if (r.ok) { setDevOutput(r.output); setDevError(null); } else { setDevError(r.error); }
                        }}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] font-medium cursor-pointer"
                      >
                        Formátovat JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const r = formatJsonSafe(devInput, true);
                          if (r.ok) { setDevOutput(r.output); setDevError(null); } else { setDevError(r.error); }
                        }}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] font-medium cursor-pointer"
                      >
                        Minifikovat JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDevOutput(encodeBase64Utf8(devInput)); setDevError(null); }}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] font-medium cursor-pointer"
                      >
                        Base64 kódovat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const r = decodeBase64Utf8(devInput);
                          if (r.ok) { setDevOutput(r.output); setDevError(null); } else { setDevError(r.error); }
                        }}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] font-medium cursor-pointer"
                      >
                        Base64 dekódovat
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const hex = await computeSha256Hex(devInput);
                          setDevOutput(hex);
                          setDevError(null);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#1A73E8] text-white text-[12px] font-medium cursor-pointer"
                      >
                        SHA-256 hash
                      </button>
                    </div>
                    {devError && <div className="text-xs text-rose-600 dark:text-rose-400">{devError}</div>}
                    {devOutput && (
                      <pre className="p-3 rounded-xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] text-[12px] font-mono-tabular overflow-x-auto max-h-48">
                        {devOutput}
                      </pre>
                    )}
                  </div>

                  {/* Text Statistics */}
                  <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-3">
                    <div className="font-semibold text-[14.5px]">Statistika textu a doba čtení</div>
                    <textarea
                      rows={3}
                      value={statsInput}
                      onChange={(e) => setStatsInput(e.target.value)}
                      placeholder="Vložte text pro analýzu…"
                      className="w-full rounded-xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] p-3 text-[13px] focus:outline-none focus:border-[#1A73E8]"
                    />
                    <div className="grid grid-cols-3 gap-2 text-center text-[11.5px]">
                      <div className="p-2 rounded-xl bg-white dark:bg-[#1B1C1D]">
                        <div className="text-[16px] font-semibold font-mono-tabular">{textStats.words}</div>
                        <div className="text-[#5F6368]">Slov</div>
                      </div>
                      <div className="p-2 rounded-xl bg-white dark:bg-[#1B1C1D]">
                        <div className="text-[16px] font-semibold font-mono-tabular">{textStats.chars}</div>
                        <div className="text-[#5F6368]">Znaků</div>
                      </div>
                      <div className="p-2 rounded-xl bg-white dark:bg-[#1B1C1D]">
                        <div className="text-[16px] font-semibold font-mono-tabular">{textStats.readingTimeMinutes} m</div>
                        <div className="text-[#5F6368]">Čtení</div>
                      </div>
                    </div>
                  </div>

                  {/* Unix Timestamp Converter */}
                  <div className="p-5 rounded-3xl bg-[#F0F4F9] dark:bg-[#242528] border border-[#DADCE0] dark:border-[#3C4043] space-y-3">
                    <div className="font-semibold text-[14.5px]">Převodník Unix času</div>
                    <input
                      type="text"
                      value={tsInput}
                      onChange={(e) => setTsInput(e.target.value)}
                      placeholder="Např. 1735689600 nebo 2026-12-24"
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1B1C1D] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular text-[13px]"
                    />
                    {parsedTs.ok ? (
                      <div className="p-3 rounded-xl bg-white dark:bg-[#1B1C1D] text-[12px] space-y-1">
                        <div><strong>Datum:</strong> {parsedTs.czech}</div>
                        <div className="font-mono-tabular"><strong>ISO:</strong> {parsedTs.iso}</div>
                        <div className="font-mono-tabular"><strong>Sekundy:</strong> {parsedTs.unixSeconds}</div>
                      </div>
                    ) : (
                      <div className="text-xs text-rose-600">{parsedTs.error}</div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
