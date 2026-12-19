import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { motion } from 'motion/react';
import {
  ExternalLink,
  Inbox,
  LogOut,
  Mail,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { fetchGmailMessages, GmailAuthError } from '../../core/gmailClient';
import type { ParsedGmailMessage } from '../../core/gmailParser';
import { clearCachedGmailToken, getCachedGmailToken } from '../../core/googleAuth';
import { GoogleSignInButton } from '../GoogleSignInButton';

type MailFolder = 'INBOX' | 'STARRED' | 'SENT' | 'ALL';

const FOLDERS: Array<{ id: MailFolder; label: string; icon: typeof Inbox }> = [
  { id: 'INBOX', label: 'Doručená pošta', icon: Inbox },
  { id: 'STARRED', label: 'S hvězdičkou', icon: Star },
  { id: 'SENT', label: 'Odeslané', icon: Send },
  { id: 'ALL', label: 'Všechny zprávy', icon: Mail },
];

interface RavenMailAppProps {
  authChecking: boolean;
  user: User | null;
  hasGmailToken: boolean;
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<string | null>;
  onConnectGmail?: () => Promise<string | null>;
  onSignOut: () => Promise<void>;
}

export function RavenMailApp({
  authChecking,
  user,
  hasGmailToken,
  isSigningIn,
  authError,
  onSignIn,
  onConnectGmail,
  onSignOut,
}: RavenMailAppProps) {
  const [folder, setFolder] = useState<MailFolder>('INBOX');
  const [searchDraft, setSearchDraft] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [messages, setMessages] = useState<ParsedGmailMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);

  const loadInbox = useCallback(
    async (explicitToken?: string | null) => {
      const token = explicitToken ?? getCachedGmailToken();
      if (!token) {
        setNeedsReauth(true);
        setMessages([]);
        setSelectedId(null);
        return;
      }

      setLoading(true);
      setLoadError(null);
      setNeedsReauth(false);
      try {
        const result = await fetchGmailMessages(token, {
          labelId: folder,
          query: activeQuery,
          maxResults: 25,
        });
        setMessages(result.messages);
        setSelectedId((prev) =>
          prev && result.messages.some((m) => m.id === prev)
            ? prev
            : result.messages[0]?.id ?? null
        );
      } catch (err) {
        if (err instanceof GmailAuthError) {
          clearCachedGmailToken();
          setNeedsReauth(true);
          setMessages([]);
          setSelectedId(null);
          setLoadError(err.message);
        } else {
          setLoadError(err instanceof Error ? err.message : 'Nepodařilo se načíst zprávy.');
        }
      } finally {
        setLoading(false);
      }
    },
    [folder, activeQuery]
  );

  useEffect(() => {
    if (authChecking) return;
    if (!user) {
      setMessages([]);
      setSelectedId(null);
      setNeedsReauth(false);
      return;
    }
    if (!hasGmailToken) {
      setNeedsReauth(true);
      return;
    }
    loadInbox();
  }, [authChecking, user, hasGmailToken, loadInbox]);

  const handleConnect = async () => {
    setLoadError(null);
    const token = await (onConnectGmail ? onConnectGmail() : onSignIn());
    if (token) {
      await loadInbox(token);
    }
  };

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  if (authChecking) {
    return (
      <main className="flex-1 flex items-center justify-center bg-[#F6F8FC] dark:bg-[#1B1C1D] text-[#5F6368] dark:text-[#9AA0A6]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 rounded-full border-2 border-[#DADCE0] dark:border-[#3C4043] border-t-[#1A73E8] dark:border-t-[#8AB4F8] animate-spin" />
          <p className="text-sm font-medium">Kontroluji přihlášení k účtu Raven…</p>
        </div>
      </main>
    );
  }

  if (!user || needsReauth || !hasGmailToken) {
    return (
      <main className="flex-1 flex items-center justify-center p-6 bg-[#F6F8FC] dark:bg-[#1B1C1D] text-[#202124] dark:text-[#E8EAED] overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
          className="w-full max-w-[460px] p-8 rounded-[28px] bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-lg"
        >
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[20px] font-medium leading-tight">Gmail</h1>
              <p className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] mt-0.5 truncate">
                {user
                  ? `Přihlášen účet ${user.email}`
                  : 'Připojte účet Google a čtěte poštu přímo v Ravenu'}
              </p>
            </div>
          </div>

          <p className="text-[14px] text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
            {user
              ? 'Váš účet Raven je úspěšně přihlášen bez přístupu k e-mailům. Pokud chcete číst doručenou poštu přímo zde, můžete volitelně povolit přístup ke službě Gmail (pouze ke čtení) — nebo rovnou otevřít webovou verzi Gmailu.'
              : 'Po přihlášení přes Google zůstanete v Ravenu trvale přihlášení. Přístup ke čtení e-mailů v Gmailu je zcela volitelný a můžete ho povolit později.'}
          </p>

          <ul className="mt-5 space-y-2.5 text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Přístup pouze ke čtení — Raven nikdy nemění ani nemaže e-maily
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Trvalé přihlášení v desktopové verzi pro Windows
            </li>
          </ul>

          <p className="mt-4 rounded-2xl bg-amber-500/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-amber-800 dark:text-amber-200">
            Poznámka: Přímé čtení schránky přes Gmail API je v testovacím režimu Googlu dostupné jen pro schválené testovací účty. Pokud Google zobrazí chybu 403, použijte tlačítko „Otevřít web“.
          </p>

          {(authError || loadError) && (
            <div
              role="alert"
              className="mt-4 px-4 py-2.5 rounded-2xl bg-rose-500/10 text-[12.5px] text-rose-600 dark:text-rose-300"
            >
              {authError || loadError}
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <GoogleSignInButton
              onClick={handleConnect}
              disabled={isSigningIn}
              label={
                isSigningIn
                  ? 'Připojuji…'
                  : user
                    ? 'Povolit čtení Gmailu'
                    : 'Připojit Gmail přes Google'
              }
              className="flex-1"
            />
            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-full bg-[#F1F3F4] hover:bg-[#E4E7EC] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              Otevřít web
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {user && (
            <div className="mt-5 pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] flex justify-end">
              <button
                type="button"
                onClick={() => onSignOut()}
                className="text-xs text-[#5F6368] hover:text-rose-600 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Odhlásit účet
              </button>
            </div>
          )}
        </motion.div>
      </main>
    );
  }

  return (
    <main className="flex-1 min-h-0 flex flex-col bg-[#F6F8FC] dark:bg-[#1B1C1D] text-[#202124] dark:text-[#E8EAED] overflow-hidden">
      {/* Gmail Top Pill Search Bar */}
      <header className="h-16 px-4 sm:px-5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 w-[200px] shrink-0">
          <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#292A2D] shadow-xs flex items-center justify-center text-[#EA4335]">
            <Mail className="w-5 h-5" />
          </div>
          <h1 className="text-[20px] font-normal tracking-[-0.015em]">Gmail</h1>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveQuery(searchDraft.trim());
          }}
          className="flex-1 max-w-[680px] flex items-center gap-3 h-11 px-4 rounded-full bg-[#EAF1FB] dark:bg-[#282A2C] focus-within:bg-white dark:focus-within:bg-[#303134] focus-within:shadow-md transition"
        >
          <Search className="w-4 h-4 text-[#5F6368] shrink-0" />
          <input
            type="search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Hledat v poště"
            aria-label="Hledat v e-mailech"
            className="flex-1 min-w-0 bg-transparent text-[14.5px] focus:outline-none"
          />
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadInbox()}
            disabled={loading}
            aria-label="Obnovit poštu"
            title="Obnovit poštu"
            className="w-9 h-9 rounded-full hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center justify-center text-[#5F6368] dark:text-[#9AA0A6] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            <span className="w-8 h-8 rounded-full bg-[#1A73E8] text-white text-xs font-semibold inline-flex items-center justify-center">
              {(user.displayName || user.email || 'U')[0].toUpperCase()}
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 min-h-0 flex px-2 sm:px-3 pb-3 gap-2 sm:gap-3 overflow-hidden">
        {/* Left Gmail Folder Rail */}
        <aside className="hidden md:flex w-[220px] shrink-0 flex-col py-1 pr-2">
          <nav aria-label="Složky Gmail" className="space-y-0.5 flex-1">
            {FOLDERS.map((item) => {
              const Icon = item.icon;
              const active = folder === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFolder(item.id)}
                  className={`w-full px-4 py-2 rounded-r-full text-[13.5px] flex items-center gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D3E3FD] dark:bg-[#004A77] text-[#041E49] dark:text-[#C2E7FF] font-semibold'
                      : 'text-[#444746] dark:text-[#C4C7C5] hover:bg-[#E1E5EA]/70 dark:hover:bg-[#2D2F31]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 space-y-1 px-2">
            <a
              href="https://mail.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-3 py-2 rounded-full text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between"
            >
              <span>mail.google.com</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
            <button
              type="button"
              onClick={() => onSignOut()}
              className="w-full px-3 py-2 rounded-full text-[12.5px] text-[#5F6368] hover:text-rose-600 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Odhlásit se
            </button>
          </div>
        </aside>

        {/* Rounded Workspace: List + Reading Pane */}
        <div className="flex-1 min-w-0 flex rounded-3xl bg-white dark:bg-[#202124] border border-[#E8EAED] dark:border-[#303134] overflow-hidden">
          <section className="w-full md:w-[340px] lg:w-[380px] shrink-0 flex flex-col border-r border-[#E8EAED] dark:border-[#303134] min-h-0">
            {/* Mobile Folder Tabs */}
            <div className="flex md:hidden items-center gap-1 px-3 border-b border-[#E8EAED] dark:border-[#303134] overflow-x-auto no-scrollbar">
              {FOLDERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFolder(item.id)}
                  className={`px-2.5 py-2.5 text-[12px] font-medium whitespace-nowrap border-b-2 -mb-px cursor-pointer ${
                    folder === item.id
                      ? 'border-[#1A73E8] text-[#1A73E8] dark:text-[#8AB4F8]'
                      : 'border-transparent text-[#5F6368] dark:text-[#9AA0A6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#F1F3F4] dark:divide-[#303134]">
              {loadError && (
                <div className="p-4 text-xs text-rose-600 dark:text-rose-300 bg-rose-500/10">
                  {loadError}
                </div>
              )}

              {loading ? (
                <div className="p-4 space-y-4" aria-label="Načítám zprávy">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="space-y-2">
                      <div className="h-3.5 w-2/3 rounded-full bg-[#F1F3F4] dark:bg-[#303134] raven-shimmer" />
                      <div className="h-3 w-full rounded-full bg-[#F1F3F4] dark:bg-[#282A2C] raven-shimmer" />
                    </div>
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div className="p-10 text-center text-[#5F6368] dark:text-[#9AA0A6]">
                  <Inbox className="w-8 h-8 mx-auto mb-2.5 opacity-40" />
                  <p className="text-sm font-medium">Žádné zprávy</p>
                  <p className="text-xs mt-1">
                    {activeQuery
                      ? 'Vyhledávání neodpovídá žádný e-mail.'
                      : 'V této složce nejsou žádné zprávy.'}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const selected = msg.id === selectedId;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedId(msg.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E8F0FE] dark:bg-[#8AB4F8]/12'
                          : 'hover:bg-[#F8F9FA] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[13px] truncate flex items-center gap-1.5 ${
                            msg.isUnread
                              ? 'font-bold text-[#202124] dark:text-white'
                              : 'font-medium text-[#444746] dark:text-[#C4C7C5]'
                          }`}
                        >
                          {msg.isUnread && (
                            <span className="w-2 h-2 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] shrink-0" />
                          )}
                          {msg.senderName}
                        </span>
                        <span className="text-[11px] text-[#5F6368] font-mono-tabular shrink-0">
                          {msg.dateLabel}
                        </span>
                      </div>
                      <div
                        className={`mt-1 text-[13px] truncate ${
                          msg.isUnread
                            ? 'font-semibold text-[#202124] dark:text-[#E8EAED]'
                            : 'text-[#5F6368] dark:text-[#B3B9C4]'
                        }`}
                      >
                        {msg.subject}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-1">
                        {msg.snippet}
                      </div>
                      {(msg.hasAttachments || msg.isStarred) && (
                        <div className="mt-1.5 flex items-center gap-2 text-[10.5px] text-[#5F6368]">
                          {msg.isStarred && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                          {msg.hasAttachments && (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="w-3 h-3" />
                              Příloha
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Airy Gmail Reading Pane */}
          <article className="hidden md:flex flex-1 min-w-0 flex-col overflow-y-auto bg-white dark:bg-[#202124]">
            {selectedMessage ? (
              <motion.div
                key={selectedMessage.id}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.16 }}
                className="max-w-[760px] w-full p-7 sm:p-9"
              >
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E8EAED] dark:border-[#303134]">
                  <div className="min-w-0">
                    <h1 className="text-[22px] font-normal leading-snug">
                      {selectedMessage.subject}
                    </h1>
                    <div className="mt-3 flex items-center gap-2 text-[13px] text-[#5F6368] dark:text-[#9AA0A6]">
                      <span className="w-8 h-8 rounded-full bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] text-xs font-semibold inline-flex items-center justify-center shrink-0">
                        {(selectedMessage.senderName || 'U')[0].toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate">
                          <span className="font-semibold text-[#202124] dark:text-white">
                            {selectedMessage.senderName}
                          </span>
                          {selectedMessage.senderEmail && (
                            <span className="ml-1.5">&lt;{selectedMessage.senderEmail}&gt;</span>
                          )}
                        </div>
                        {selectedMessage.to && (
                          <div className="text-[11.5px] truncate">Komu: {selectedMessage.to}</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="text-[12px] text-[#5F6368] font-mono-tabular">
                      {selectedMessage.dateLabel}
                    </span>
                    <a
                      href={`https://mail.google.com/mail/u/0/#all/${encodeURIComponent(selectedMessage.threadId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-1.5 rounded-full border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-[12px] font-medium inline-flex items-center gap-1.5 transition"
                    >
                      Odpovědět v Gmailu
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="mt-6 text-[14.5px] leading-[1.7] text-[#202124] dark:text-[#E8EAED] whitespace-pre-wrap break-words">
                  {selectedMessage.bodyText}
                </div>
              </motion.div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-[#5F6368]">
                <Mail className="w-10 h-10 mb-3 opacity-30" />
                <p className="text-sm">Vyberte e-mail ze seznamu</p>
              </div>
            )}
          </article>
        </div>
      </div>
    </main>
  );
}
