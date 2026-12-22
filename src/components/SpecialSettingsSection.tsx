import { useState } from 'react';
import {
  Activity,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  FileDown,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  clearRavenTransientCaches,
  computeBrowserHealthScore,
  estimateLocalStorageUsageKb,
  sanitizeStartupUrl,
} from '../core/startupSession';
import { pushToast } from '../core/toastBus';
import type {
  BrowserSettings,
  BrowserTab,
  PrivacyStats,
  StartupBehavior,
} from '../core/types';
import { getFriendlyTitleForUrl } from '../core/urlUtils';

interface SpecialSettingsSectionProps {
  settings: BrowserSettings;
  privacyStats: PrivacyStats;
  tabs?: BrowserTab[];
  bookmarksCount: number;
  historyCount: number;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onTriggerPanicShield?: () => void;
  onExportDiagnostics?: () => void;
}

function SpecialToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 py-3.5 cursor-pointer">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-[#202124] dark:text-[#E8EAED]">{title}</span>
        <span className="block mt-0.5 text-xs text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[#1A73E8] rounded shrink-0 cursor-pointer"
      />
    </label>
  );
}

const STARTUP_MODES: Array<{
  id: StartupBehavior;
  title: string;
  description: string;
}> = [
  {
    id: 'restore-last',
    title: 'Pokračovat, kde jste skončili',
    description: 'Po restartu automaticky obnoví všechny otevřené panely (kromě anonymních) včetně aktivní karty.',
  },
  {
    id: 'home',
    title: 'Otevřít novou kartu',
    description: 'Při spuštění otevře čistou domovskou stránku Raven s vašimi widgety.',
  },
  {
    id: 'specific-pages',
    title: 'Otevřít konkrétní stránku nebo sadu stránek',
    description: 'Po spuštění automaticky otevře váš vlastní seznam oblíbených webů nebo aplikací Raven.',
  },
  {
    id: 'raven-ai',
    title: 'Otevřít přímo Raven AI',
    description: 'Začne každou relaci přímo v asistentovi Raven AI.',
  },
];

export function SpecialSettingsSection({
  settings,
  privacyStats,
  tabs = [],
  bookmarksCount,
  historyCount,
  onUpdateSettings,
  onTriggerPanicShield,
  onExportDiagnostics,
}: SpecialSettingsSectionProps) {
  const [startupUrlInput, setStartupUrlInput] = useState('');
  const [startupUrlError, setStartupUrlError] = useState<string | null>(null);
  const [storageKb, setStorageKb] = useState<number>(() => estimateLocalStorageUsageKb());

  const health = computeBrowserHealthScore(settings, privacyStats);
  const startupMode: StartupBehavior = settings.startupBehavior || 'restore-last';
  const startupUrls = settings.startupUrls || [];
  const restorableTabs = tabs.filter((t) => !t.isAnonymous);
  const pinnedCount = restorableTabs.filter((t) => t.pinned).length;
  const blueLight = settings.blueLightFilter ?? 0;

  const handleAddStartupUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = sanitizeStartupUrl(startupUrlInput);
    if (!valid) {
      setStartupUrlError('Zadejte platnou adresu (např. https://seznam.cz nebo raven://maps).');
      return;
    }
    if (startupUrls.includes(valid)) {
      setStartupUrlError('Tato stránka už v seznamu je.');
      return;
    }
    onUpdateSettings({
      startupUrls: [...startupUrls, valid],
      startupBehavior: 'specific-pages',
    });
    setStartupUrlInput('');
    setStartupUrlError(null);
  };

  const handleOptimizeAll = () => {
    onUpdateSettings({
      startupBehavior: 'restore-last',
      restorePinnedTabsAlways: true,
      blockAds: true,
      adBlockMode: 'standard',
      blockTrackers: true,
      stripTrackingParams: true,
      phishingProtection: true,
      httpsOnly: true,
      cookiesPolicy: 'block-third-party',
      memorySaver: true,
      tabSleepMinutes: settings.tabSleepMinutes || 30,
    });
    pushToast({
      title: 'Raven optimalizován na 100 %',
      description: 'Aktivováno obnovení relace, ochrana soukromí i úspora paměti.',
      kind: 'success',
      durationMs: 2800,
    });
  };

  const handleClearCaches = () => {
    const removed = clearRavenTransientCaches();
    setStorageKb(estimateLocalStorageUsageKb());
    pushToast({
      title: removed > 0 ? `Vymazáno ${removed} položek mezipaměti` : 'Mezipaměť je už čistá',
      description: 'Záložky, nastavení ani otevřené panely nebyly dotčeny.',
      kind: 'info',
      durationMs: 2600,
    });
  };

  const scoreColor =
    health.score >= 90
      ? 'text-emerald-600 dark:text-emerald-400'
      : health.score >= 70
        ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
        : 'text-amber-600 dark:text-amber-400';

  const barColor =
    health.score >= 90
      ? 'bg-emerald-500'
      : health.score >= 70
        ? 'bg-[#1A73E8]'
        : 'bg-amber-500';

  return (
    <section aria-labelledby="sec-special" className="space-y-5">
      <div>
        <h1 id="sec-special" className="text-2xl font-semibold tracking-[-0.01em] flex items-center gap-2.5">
          <Sparkles className="w-6 h-6 text-[#1A73E8] dark:text-[#8AB4F8]" />
          Speciální funkce a po spuštění
        </h1>
        <p className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
          Pokračování tam, kde jste skončili po restartu, komfort pro oči, správa karet, rychlé uzamčení i diagnostika.
        </p>
      </div>

      {/* Browser Health & Privacy Score */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F0FE] dark:bg-[#1A73E8]/15 flex items-center justify-center shrink-0">
              <ShieldCheck className={`w-6 h-6 ${scoreColor}`} />
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                Skóre kondice a ochrany Raven
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className={`text-2xl font-bold font-mono-tabular ${scoreColor}`}>
                  {health.score}/100
                </span>
                <span className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                  · {health.label}
                </span>
              </div>
            </div>
          </div>

          {health.score < 100 ? (
            <button
              type="button"
              onClick={handleOptimizeAll}
              className="h-9 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              Optimalizovat jedním klikem
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Vše nastaveno optimálně
            </span>
          )}
        </div>

        <div className="mt-4 h-2 rounded-full bg-[#E8EAED] dark:bg-[#3C4043] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${health.score}%` }}
          />
        </div>

        {health.tips.length > 0 && (
          <ul className="mt-3.5 space-y-1 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
            {health.tips.map((tip) => (
              <li key={tip}>• {tip}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Startup Behavior: Continue Where You Left Off */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
              Po spuštění a restartu
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
              Aktuálně připraveno k obnovení:{' '}
              <strong className="font-mono-tabular text-[#202124] dark:text-[#E8EAED]">
                {restorableTabs.length} {restorableTabs.length === 1 ? 'panel' : restorableTabs.length < 5 ? 'panely' : 'panelů'}
              </strong>
              {pinnedCount > 0 ? ` (z toho ${pinnedCount} připnutých)` : ''}. Anonymní panely se nikdy neukládají.
            </p>
          </div>
        </div>

        <div className="space-y-2" role="radiogroup" aria-label="Chování po spuštění">
          {STARTUP_MODES.map((mode) => {
            const active = startupMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onUpdateSettings({ startupBehavior: mode.id })}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'border-[#1A73E8] dark:border-[#8AB4F8] bg-[#E8F0FE]/70 dark:bg-[#1A73E8]/15'
                    : 'border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F8F9FA] dark:hover:bg-[#303134]'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                    active ? 'border-[#1A73E8] dark:border-[#8AB4F8]' : 'border-[#9AA0A6]'
                  }`}
                >
                  {active && <span className="w-2 h-2 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8]" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#202124] dark:text-[#E8EAED]">
                    {mode.title}
                  </span>
                  <span className="block mt-0.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    {mode.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {startupMode === 'specific-pages' && (
          <div className="pt-3 border-t border-[#E8EAED] dark:border-[#3C4043] space-y-3">
            <form onSubmit={handleAddStartupUrl} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={startupUrlInput}
                onChange={(e) => {
                  setStartupUrlInput(e.target.value);
                  setStartupUrlError(null);
                }}
                placeholder="https://www.seznam.cz nebo raven://maps"
                className="flex-1 h-9 px-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs focus:outline-none focus:border-[#1A73E8]"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Přidat stránku
              </button>
            </form>
            {startupUrlError && (
              <p className="text-xs text-red-600 dark:text-red-400">{startupUrlError}</p>
            )}
            {startupUrls.length > 0 ? (
              <ul className="divide-y divide-[#E8EAED] dark:divide-[#3C4043] border border-[#DADCE0] dark:border-[#3C4043] rounded-lg overflow-hidden">
                {startupUrls.map((url) => (
                  <li
                    key={url}
                    className="px-3 py-2 flex items-center justify-between gap-3 bg-[#F8F9FA]/60 dark:bg-[#202124]/60 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{getFriendlyTitleForUrl(url)}</div>
                      <div className="text-[#5F6368] dark:text-[#9AA0A6] truncate font-mono-tabular">
                        {url}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Odebrat ${url}`}
                      onClick={() =>
                        onUpdateSettings({ startupUrls: startupUrls.filter((u) => u !== url) })
                      }
                      className="p-1.5 rounded-lg text-[#5F6368] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                Zatím jste nepřidali žádnou stránku. Bez záznamů se při startu otevře domovská stránka Raven.
              </p>
            )}
          </div>
        )}

        <div className="pt-1 border-t border-[#E8EAED] dark:border-[#3C4043]">
          <SpecialToggle
            title="Vždy obnovovat připnuté panely"
            description="I když jako chování po spuštění zvolíte novou kartu nebo konkrétní stránky, vaše připnuté panely zůstanou zachovány."
            checked={settings.restorePinnedTabsAlways !== false}
            onChange={(v) => onUpdateSettings({ restorePinnedTabsAlways: v })}
          />
        </div>
      </div>

      {/* Eye Comfort & Accessibility */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
          Komfort pro oči a čitelnost
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <label className="block">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-[#202124] dark:text-[#E8EAED]">
                Filtr modrého světla (noční čtení)
              </span>
              <span className="font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
                {blueLight} %
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={blueLight}
              onChange={(e) => onUpdateSettings({ blueLightFilter: Number(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6] mt-1">
              <span>Vypnuto</span>
              <span>Teplé večerní světlo</span>
            </div>
          </label>

          <label className="block">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-[#202124] dark:text-[#E8EAED]">
                Globální přiblížení (Zoom)
              </span>
              <span className="font-mono-tabular text-[#5F6368] dark:text-[#9AA0A6]">
                {settings.zoomLevel || 100} %
              </span>
            </div>
            <input
              type="range"
              min={75}
              max={140}
              step={5}
              value={settings.zoomLevel || 100}
              onChange={(e) => onUpdateSettings({ zoomLevel: Number(e.target.value) })}
              className="w-full accent-[#1A73E8] cursor-pointer"
            />
            <div className="flex justify-between text-[10.5px] text-[#5F6368] dark:text-[#9AA0A6] mt-1">
              <span>75 %</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ zoomLevel: 100 })}
                className="underline cursor-pointer hover:text-[#1A73E8]"
              >
                Reset na 100 %
              </button>
              <span>140 %</span>
            </div>
          </label>
        </div>

        <div className="divide-y divide-[#E8EAED] dark:divide-[#3C4043] border-t border-[#E8EAED] dark:border-[#3C4043]">
          <SpecialToggle
            title="Vysoký kontrast pro lepší čitelnost"
            description="Zvýší kontrast písma a prvků na všech interních stránkách a panelech Raven."
            checked={Boolean(settings.highContrast)}
            onChange={(v) => onUpdateSettings({ highContrast: v })}
          />
          <SpecialToggle
            title="Zen / Klidný režim prohlížení"
            description="Jemně ztlumí horní lištu a postranní panel, když se chcete soustředit jen na obsah."
            checked={Boolean(settings.focusDimInactive)}
            onChange={(v) => onUpdateSettings({ focusDimInactive: v })}
          />
          <SpecialToggle
            title="Horní lišta průběhu a aktivity"
            description="Zobrazí tenký akcentní proužek na horním okraji okna při přepínání a načítání stránek."
            checked={settings.showReadingProgressBar !== false}
            onChange={(v) => onUpdateSettings({ showReadingProgressBar: v })}
          />
        </div>
      </div>

      {/* Power Tab & Memory Management */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] divide-y divide-[#E8EAED] dark:divide-[#3C4043]">
        <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <BookmarkCheck className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
              Chytrá správa karet a paměti
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
              Nastavte uspávání neaktivních panelů a užitečná vylepšení každodenního ovládání.
            </p>
          </div>
          <select
            aria-label="Automatické uspávání karet"
            value={settings.tabSleepMinutes ?? 30}
            onChange={(e) => onUpdateSettings({ tabSleepMinutes: Number(e.target.value) })}
            className="h-9 px-3 rounded-lg bg-[#F1F3F4] dark:bg-[#202124] border border-[#DADCE0] dark:border-[#3C4043] text-xs shrink-0"
          >
            <option value={0}>Neuspávat karty</option>
            <option value={15}>Uspat po 15 minutách</option>
            <option value={30}>Uspat po 30 minutách</option>
            <option value={60}>Uspat po 60 minutách</option>
          </select>
        </div>

        <SpecialToggle
          title="Zobrazovat počet otevřených panelů"
          description="Přidá přehledné počítadlo aktivních karet přímo do horní lišty vedle tlačítka +."
          checked={Boolean(settings.showTabCountBadge)}
          onChange={(v) => onUpdateSettings({ showTabCountBadge: v })}
        />
        <SpecialToggle
          title="Automaticky označit adresní řádek na nové kartě"
          description="Při otevření nové karty můžete rovnou psát adresu nebo vyhledávací dotaz."
          checked={Boolean(settings.autoFocusOmniboxOnNewTab)}
          onChange={(v) => onUpdateSettings({ autoFocusOmniboxOnNewTab: v })}
        />
        <SpecialToggle
          title="Potvrzovat hromadné zavření panelů"
          description="Chrání před omylem zavřenými kartami při použití akce „Zavřít ostatní panely“."
          checked={Boolean(settings.confirmCloseMultipleTabs)}
          onChange={(v) => onUpdateSettings({ confirmCloseMultipleTabs: v })}
        />
      </div>

      {/* Panic Shield (Boss Key) */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
              Rychlý štít soukromí (zkratka Alt + Shift + H)
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
              Okamžitě zakryje celou obrazovku Raven neutrální zamykací obrazovkou, když odejdete od počítače.
            </p>
          </div>
          {onTriggerPanicShield && (
            <button
              type="button"
              onClick={onTriggerPanicShield}
              disabled={settings.panicShieldEnabled === false}
              className="h-9 px-4 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] disabled:opacity-45 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Vyzkoušet štít
            </button>
          )}
        </div>
        <div className="border-t border-[#E8EAED] dark:border-[#3C4043]">
          <SpecialToggle
            title="Povolit klávesovou zkratku Alt + Shift + H"
            description="Rychle skryje obsah oken bez zavírání karet a bez ztráty rozpracované práce."
            checked={settings.panicShieldEnabled !== false}
            onChange={(v) => onUpdateSettings({ panicShieldEnabled: v })}
          />
        </div>
      </div>

      {/* Developer Mode & Diagnostics */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
              Režim vývojáře a diagnostika
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
              Odemkne statistiky paměti, čištění mezipaměti a export technické zprávy o stavu Raven.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.developerMode)}
              onChange={(e) => {
                onUpdateSettings({ developerMode: e.target.checked });
                if (e.target.checked) setStorageKb(estimateLocalStorageUsageKb());
              }}
              className="h-4 w-4 accent-[#1A73E8] rounded cursor-pointer"
            />
            Aktivní
          </label>
        </div>

        {settings.developerMode && (
          <div className="pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                <div className="text-[#5F6368] dark:text-[#9AA0A6]">Otevřené panely</div>
                <div className="mt-1 font-bold text-sm font-mono-tabular">{tabs.length}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                <div className="text-[#5F6368] dark:text-[#9AA0A6]">Záložky / Historie</div>
                <div className="mt-1 font-bold text-sm font-mono-tabular">
                  {bookmarksCount} / {historyCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                <div className="text-[#5F6368] dark:text-[#9AA0A6]">Využití úložiště</div>
                <div className="mt-1 font-bold text-sm font-mono-tabular">{storageKb} KB</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#202124]">
                <div className="text-[#5F6368] dark:text-[#9AA0A6]">Zablokováno celkem</div>
                <div className="mt-1 font-bold text-sm font-mono-tabular">
                  {privacyStats.trackersBlocked + (privacyStats.adsBlocked ?? 0)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleClearCaches}
                className="h-9 px-3.5 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
                Vyčistit mezipaměť widgetů
              </button>
              {onExportDiagnostics && (
                <button
                  type="button"
                  onClick={onExportDiagnostics}
                  className="h-9 px-3.5 rounded-lg bg-[#F1F3F4] hover:bg-[#E8EAED] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Exportovat diagnostiku (.json)
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    title: 'Diagnostický test OK',
                    description: `Úložiště zabírá ${estimateLocalStorageUsageKb()} KB.`,
                    kind: 'success',
                    durationMs: 2200,
                  })
                }
                className="h-9 px-3.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-xs font-medium cursor-pointer"
              >
                Test oznámení
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
