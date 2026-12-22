import { useMemo, useState } from 'react';
import { ArrowLeftRight, Calculator, Copy, Delete, History, Percent, Scale, Trash2 } from 'lucide-react';
import {
  calculateDiscount,
  calculateMonthlyLoanPayment,
  calculateVat,
  convertUnitValue,
  factorial,
  formatCalcNumber,
  UNIT_CATEGORIES,
  type UnitCategory,
} from '../../core/calcTools';
import { evaluateSafeMath } from '../../core/instantAnswers';
import { pushToast } from '../../core/toastBus';

type CalcTab = 'scientific' | 'units' | 'finance';

interface CalcHistoryEntry {
  expr: string;
  result: string;
}

export function RavenCalcApp() {
  const [tab, setTab] = useState<CalcTab>('scientific');

  // Scientific calculator state
  const [expr, setExpr] = useState('');
  const [lastResult, setLastResult] = useState('0');
  const [history, setHistory] = useState<CalcHistoryEntry[]>([]);

  // Unit converter state
  const [unitCat, setUnitCat] = useState<UnitCategory>('length');
  const [unitVal, setUnitVal] = useState('1');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('m');

  // Finance state
  const [discPrice, setDiscPrice] = useState('1990');
  const [discPct, setDiscPct] = useState('20');
  const [vatAmount, setVatAmount] = useState('1000');
  const [vatRate, setVatRate] = useState(21);
  const [vatMode, setVatMode] = useState<'add' | 'remove'>('add');
  const [loanAmount, setLoanAmount] = useState('2500000');
  const [loanRate, setLoanRate] = useState('4.9');
  const [loanYears, setLoanYears] = useState('25');

  const evaluateExpr = () => {
    const clean = expr.trim();
    if (!clean) return;
    const normalized = clean
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/,/g, '.')
      .replace(/π/g, String(Math.PI));
    const value = evaluateSafeMath(normalized);
    if (value === null || !Number.isFinite(value)) {
      setLastResult('Neplatný výraz');
      return;
    }
    const formatted = formatCalcNumber(value);
    setLastResult(formatted);
    setHistory((prev) => [{ expr: clean, result: formatted }, ...prev].slice(0, 15));
  };

  const applyUnary = (fn: (x: number) => number | null, label: string) => {
    const currentVal = evaluateSafeMath(
      (expr || lastResult).replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.').replace(/\s/g, '')
    );
    if (currentVal === null) return;
    const out = fn(currentVal);
    if (out === null || !Number.isFinite(out)) {
      setLastResult('Chyba');
      return;
    }
    const formatted = formatCalcNumber(out);
    setHistory((prev) => [{ expr: `${label}(${formatCalcNumber(currentVal)})`, result: formatted }, ...prev].slice(0, 15));
    setLastResult(formatted);
    setExpr(String(Number(out.toPrecision(10))));
  };

  const handleCategoryChange = (cat: UnitCategory) => {
    setUnitCat(cat);
    const units = UNIT_CATEGORIES[cat].units;
    setFromUnit(units[0].id);
    setToUnit(units[Math.min(1, units.length - 1)].id);
  };

  const convertedValue = useMemo(() => {
    const num = Number(unitVal.replace(',', '.'));
    return convertUnitValue(unitCat, num, fromUnit, toUnit);
  }, [unitCat, unitVal, fromUnit, toUnit]);

  const discRes = useMemo(
    () => calculateDiscount(Number(discPrice.replace(',', '.')), Number(discPct.replace(',', '.'))),
    [discPrice, discPct]
  );

  const vatRes = useMemo(
    () => calculateVat(Number(vatAmount.replace(',', '.')), vatRate, vatMode),
    [vatAmount, vatRate, vatMode]
  );

  const loanRes = useMemo(
    () =>
      calculateMonthlyLoanPayment(
        Number(loanAmount.replace(',', '.')),
        Number(loanRate.replace(',', '.')),
        Number(loanYears.replace(',', '.'))
      ),
    [loanAmount, loanRate, loanYears]
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F6FA] dark:bg-[#181A1F] text-[#202124] dark:text-[#E8EAED] p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-6 h-6 text-[#1A73E8] dark:text-[#8AB4F8]" />
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Raven Kalkulačka Pro</h1>
              <p className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                Vědecké výpočty, 8 kategorií jednotek, DPH, slevy a splátky — vše offline.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] text-[12.5px] font-medium">
            {([
              { id: 'scientific', label: 'Kalkulačka', icon: Calculator },
              { id: 'units', label: 'Jednotky', icon: Scale },
              { id: 'finance', label: 'Finance', icon: Percent },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition ${
                    tab === t.id
                      ? 'bg-[#1A73E8] text-white'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </header>

        {tab === 'scientific' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-5 space-y-4">
              <div className="rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] p-4 text-right space-y-1">
                <input
                  type="text"
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      evaluateExpr();
                    }
                  }}
                  placeholder="Např. (12 + 8) * 3"
                  aria-label="Výraz pro výpočet"
                  className="w-full bg-transparent text-right text-[15px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(lastResult).catch(() => {});
                      pushToast({ title: 'Výsledek zkopírován', kind: 'success', durationMs: 1600 });
                    }}
                    className="p-1.5 rounded-lg text-[#5F6368] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    aria-label="Kopírovat výsledek"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <div className="text-3xl sm:text-4xl font-semibold font-mono-tabular truncate">
                    {lastResult}
                  </div>
                </div>
              </div>

              {/* Scientific row */}
              <div className="grid grid-cols-5 gap-1.5 text-[12.5px] font-medium">
                <button type="button" onClick={() => applyUnary((x) => Math.sin((x * Math.PI) / 180), 'sin')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">sin°</button>
                <button type="button" onClick={() => applyUnary((x) => Math.cos((x * Math.PI) / 180), 'cos')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">cos°</button>
                <button type="button" onClick={() => applyUnary((x) => Math.sqrt(x), '√')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">√x</button>
                <button type="button" onClick={() => applyUnary((x) => x * x, 'sq')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">x²</button>
                <button type="button" onClick={() => applyUnary((x) => factorial(Math.round(x)), 'fact')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">n!</button>
                <button type="button" onClick={() => applyUnary((x) => Math.log10(x), 'log')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">log</button>
                <button type="button" onClick={() => applyUnary((x) => Math.log(x), 'ln')} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">ln</button>
                <button type="button" onClick={() => setExpr((e) => `${e}π`)} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">π</button>
                <button type="button" onClick={() => setExpr((e) => `${e}(`)} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">(</button>
                <button type="button" onClick={() => setExpr((e) => `${e})`)} className="h-10 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer">)</button>
              </div>

              {/* Standard keypad */}
              <div className="grid grid-cols-4 gap-2 text-[16px] font-medium">
                {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '=', '+'].map((key) => {
                  const isOp = ['÷', '×', '-', '+'].includes(key);
                  const isEq = key === '=';
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        if (isEq) evaluateExpr();
                        else setExpr((e) => e + key);
                      }}
                      className={`h-12 rounded-xl transition cursor-pointer font-mono-tabular ${
                        isEq
                          ? 'bg-[#1A73E8] hover:bg-[#1765CC] text-white'
                          : isOp
                          ? 'bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] hover:bg-[#D2E3FC]'
                          : 'bg-[#F8F9FA] dark:bg-[#282A2F] hover:bg-[#EBEEF2] dark:hover:bg-[#34373F]'
                      }`}
                    >
                      {key}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setExpr('');
                    setLastResult('0');
                  }}
                  className="col-span-2 h-11 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[13px] font-medium hover:bg-rose-500/20 cursor-pointer"
                >
                  Vymazat (AC)
                </button>
                <button
                  type="button"
                  onClick={() => setExpr((e) => e.slice(0, -1))}
                  className="col-span-2 h-11 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46] cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                  Smazat znak
                </button>
              </div>
            </div>

            <aside className="rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
                  <History className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                  Historie
                </span>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="text-[11px] text-[#5F6368] hover:text-rose-500 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Smazat
                  </button>
                )}
              </div>
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto">
                {history.length === 0 ? (
                  <p className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] py-6 text-center">
                    Zatím žádné výpočty.
                  </p>
                ) : (
                  history.map((item, idx) => (
                    <button
                      key={`${item.expr}-${idx}`}
                      type="button"
                      onClick={() => {
                        setExpr(item.expr);
                        setLastResult(item.result);
                      }}
                      className="w-full text-right p-2.5 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] hover:bg-[#E8F0FE] dark:hover:bg-[#2C2F35] cursor-pointer"
                    >
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular truncate">{item.expr}</div>
                      <div className="text-[14px] font-semibold font-mono-tabular">{item.result}</div>
                    </button>
                  ))
                )}
              </div>
            </aside>
          </div>
        )}

        {tab === 'units' && (
          <div className="rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-5 space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium cursor-pointer transition ${
                    unitCat === cat
                      ? 'bg-[#1A73E8] text-white'
                      : 'bg-[#F1F3F4] dark:bg-[#2C2F35] hover:bg-[#E1E7F0] dark:hover:bg-[#3A3E46]'
                  }`}
                >
                  {UNIT_CATEGORIES[cat].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">Hodnota</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={unitVal}
                    onChange={(e) => setUnitVal(e.target.value)}
                    className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular text-[15px] focus:outline-none focus:border-[#1A73E8]"
                  />
                  <select
                    value={fromUnit}
                    onChange={(e) => setFromUnit(e.target.value)}
                    aria-label="Z jednotky"
                    className="h-11 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] text-[13px]"
                  >
                    {UNIT_CATEGORIES[unitCat].units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                aria-label="Prohodit jednotky"
                onClick={() => {
                  const prev = fromUnit;
                  setFromUnit(toUnit);
                  setToUnit(prev);
                }}
                className="h-11 w-11 rounded-xl border border-[#DADCE0] dark:border-[#3C4043] inline-flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 mx-auto cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>

              <div className="space-y-1.5">
                <label className="text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">Výsledek</label>
                <div className="flex gap-2">
                  <div className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-[#E8F0FE]/60 dark:bg-[#8AB4F8]/10 border border-[#1A73E8]/30 flex items-center font-mono-tabular font-semibold text-[15px] truncate">
                    {convertedValue !== null ? formatCalcNumber(convertedValue) : '—'}
                  </div>
                  <select
                    value={toUnit}
                    onChange={(e) => setToUnit(e.target.value)}
                    aria-label="Na jednotku"
                    className="h-11 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] text-[13px]"
                  >
                    {UNIT_CATEGORIES[unitCat].units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'finance' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Discount */}
            <section className="rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Sleva</h2>
              <div className="space-y-2">
                <label className="block text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                  Původní cena (Kč)
                  <input
                    type="number"
                    value={discPrice}
                    onChange={(e) => setDiscPrice(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
                  />
                </label>
                <label className="block text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                  Sleva (%)
                  <input
                    type="number"
                    value={discPct}
                    onChange={(e) => setDiscPct(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
                  />
                </label>
              </div>
              <div className="pt-2 border-t border-[#E8EAED] dark:border-[#2E3137] space-y-1 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#5F6368] dark:text-[#9AA0A6]">Ušetříte</span>
                  <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
                    -{formatCalcNumber(Math.round(discRes.savings * 100) / 100)} Kč
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-[15px]">
                  <span>Po slevě</span>
                  <span className="font-mono-tabular">
                    {formatCalcNumber(Math.round(discRes.finalPrice * 100) / 100)} Kč
                  </span>
                </div>
              </div>
            </section>

            {/* VAT */}
            <section className="rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Kalkulačka DPH</h2>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1F3F4] dark:bg-[#2C2F35] text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setVatMode('add')}
                  className={`py-1 rounded-md cursor-pointer ${vatMode === 'add' ? 'bg-white dark:bg-[#3C4043] font-medium' : ''}`}
                >
                  Přidat DPH
                </button>
                <button
                  type="button"
                  onClick={() => setVatMode('remove')}
                  className={`py-1 rounded-md cursor-pointer ${vatMode === 'remove' ? 'bg-white dark:bg-[#3C4043] font-medium' : ''}`}
                >
                  Vyčlenit DPH
                </button>
              </div>
              <input
                type="number"
                value={vatAmount}
                onChange={(e) => setVatAmount(e.target.value)}
                aria-label="Částka"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
              />
              <div className="flex gap-1.5">
                {[21, 12, 0].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setVatRate(rate)}
                    className={`flex-1 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer ${
                      vatRate === rate ? 'bg-[#1A73E8] text-white' : 'bg-[#F1F3F4] dark:bg-[#2C2F35]'
                    }`}
                  >
                    {rate} %
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-[#E8EAED] dark:border-[#2E3137] space-y-1 text-[12.5px]">
                <div className="flex justify-between">
                  <span className="text-[#5F6368] dark:text-[#9AA0A6]">Bez DPH</span>
                  <span className="font-mono-tabular">{formatCalcNumber(Math.round(vatRes.net * 100) / 100)} Kč</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5F6368] dark:text-[#9AA0A6]">DPH ({vatRate} %)</span>
                  <span className="font-mono-tabular">{formatCalcNumber(Math.round(vatRes.vat * 100) / 100)} Kč</span>
                </div>
                <div className="flex justify-between font-semibold text-[14px]">
                  <span>S DPH</span>
                  <span className="font-mono-tabular">{formatCalcNumber(Math.round(vatRes.gross * 100) / 100)} Kč</span>
                </div>
              </div>
            </section>

            {/* Loan */}
            <section className="rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137] p-5 space-y-3">
              <h2 className="text-[15px] font-semibold">Splátka půjčky</h2>
              <div className="space-y-2">
                <label className="block text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                  Částka (Kč)
                  <input
                    type="number"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(e.target.value)}
                    className="mt-1 w-full h-9 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Úrok (% p.a.)
                    <input
                      type="number"
                      step="0.1"
                      value={loanRate}
                      onChange={(e) => setLoanRate(e.target.value)}
                      className="mt-1 w-full h-9 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
                    />
                  </label>
                  <label className="block text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Doba (roky)
                    <input
                      type="number"
                      value={loanYears}
                      onChange={(e) => setLoanYears(e.target.value)}
                      className="mt-1 w-full h-9 px-3 rounded-xl bg-[#F4F6FA] dark:bg-[#181A1F] border border-[#DADCE0] dark:border-[#3C4043] font-mono-tabular"
                    />
                  </label>
                </div>
              </div>
              <div className="pt-2 border-t border-[#E8EAED] dark:border-[#2E3137] space-y-1 text-[12.5px]">
                <div className="flex justify-between font-semibold text-[14.5px]">
                  <span>Měsíčně</span>
                  <span className="font-mono-tabular text-[#1A73E8] dark:text-[#8AB4F8]">
                    {formatCalcNumber(Math.round(loanRes.monthly))} Kč
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5F6368] dark:text-[#9AA0A6]">Celkem úroky</span>
                  <span className="font-mono-tabular">{formatCalcNumber(Math.round(loanRes.totalInterest))} Kč</span>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
