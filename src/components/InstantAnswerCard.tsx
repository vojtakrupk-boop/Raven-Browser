import { useEffect, useState } from 'react';
import { Calculator, Check, Copy, Clock, Palette, ArrowLeftRight, Percent } from 'lucide-react';
import {
  detectInstantAnswer,
  evaluateSafeMath,
  formatCzechNumber,
  type InstantAnswer,
} from '../core/instantAnswers';

interface InstantAnswerCardProps {
  query: string;
}

export function InstantAnswerCard({ query }: InstantAnswerCardProps) {
  const answer: InstantAnswer | null = detectInstantAnswer(query);
  const [calcExpr, setCalcExpr] = useState(
    answer?.kind === 'calculator' ? answer.normalizedExpression : ''
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (answer?.kind === 'calculator') {
      setCalcExpr(answer.normalizedExpression === '0' ? '' : answer.normalizedExpression);
    }
  }, [query, answer?.kind]);

  if (!answer) return null;

  const copyValue = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (answer.kind === 'calculator') {
    const liveResult = calcExpr.trim() ? evaluateSafeMath(calcExpr) : 0;
    const formatted = liveResult !== null ? formatCzechNumber(liveResult) : 'Chyba výrazu';
    const keys = [
      '(', ')', '%', 'C',
      '7', '8', '9', '/',
      '4', '5', '6', '*',
      '1', '2', '3', '-',
      '0', '.', '^', '+',
    ];

    return (
      <section
        aria-label="Kalkulačka"
        className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
            <Calculator className="w-4 h-4" />
            <span>Kalkulačka</span>
          </div>
          <button
            type="button"
            onClick={() => copyValue(String(liveResult ?? ''))}
            className="text-xs text-[#5F6368] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Zkopírováno' : 'Kopírovat výsledek'}</span>
          </button>
        </div>

        {/* Display */}
        <div className="p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#202124] border border-[#E8EAED] dark:border-[#3C4043] mb-3">
          <input
            type="text"
            value={calcExpr}
            onChange={(e) => setCalcExpr(e.target.value)}
            aria-label="Matematický výraz"
            placeholder="0"
            className="w-full text-right bg-transparent text-sm text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular focus:outline-none"
          />
          <div
            data-testid="calculator-result"
            className="mt-1 text-right text-3xl sm:text-4xl font-semibold font-mono-tabular text-[#202124] dark:text-[#E8EAED] tracking-tight truncate"
          >
            {formatted}
          </div>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-1.5">
          {keys.map((k) => {
            const isOp = ['/', '*', '-', '+', '^', '(', ')', '%'].includes(k);
            const isClear = k === 'C';
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  if (k === 'C') setCalcExpr('');
                  else setCalcExpr((prev) => `${prev}${k}`);
                }}
                className={`h-10 rounded-lg text-sm font-medium font-mono-tabular transition cursor-pointer ${
                  isClear
                    ? 'bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/40 dark:hover:bg-red-950/60 dark:text-red-300'
                    : isOp
                      ? 'bg-[#E8EEF9] hover:bg-[#D6E2F6] text-[#1A73E8] dark:bg-[#3B82F6]/15 dark:hover:bg-[#3B82F6]/25 dark:text-[#8AB4F8]'
                      : 'bg-[#F1F3F4] hover:bg-[#E4E7EC] dark:bg-[#303134] dark:hover:bg-[#3C4043] text-[#202124] dark:text-[#E8EAED]'
                }`}
              >
                {k === '*' ? '×' : k === '/' ? '÷' : k}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (answer.kind === 'percentage') {
    return (
      <section
        aria-label="Výpočet procent"
        className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-sm flex items-center justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
            <Percent className="w-4 h-4" />
            <span>Výpočet procent</span>
          </div>
          <div className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">{answer.expression}</div>
        </div>
        <div className="text-3xl sm:text-4xl font-semibold font-mono-tabular text-[#202124] dark:text-[#E8EAED]">
          {answer.formattedResult}
        </div>
      </section>
    );
  }

  if (answer.kind === 'unit') {
    return (
      <section
        aria-label="Převodník jednotek"
        className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-sm flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
            <ArrowLeftRight className="w-4 h-4" />
            <span>Převodník jednotek</span>
          </div>
          <div className="mt-1 text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            {formatCzechNumber(answer.inputValue)} {answer.fromUnit} =
          </div>
        </div>
        <div className="text-3xl sm:text-4xl font-semibold font-mono-tabular text-[#202124] dark:text-[#E8EAED]">
          {answer.formattedResult} <span className="text-xl text-[#5F6368] dark:text-[#9AA0A6]">{answer.toUnit}</span>
        </div>
      </section>
    );
  }

  if (answer.kind === 'color') {
    return (
      <section
        aria-label="Náhled barvy"
        className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-sm flex flex-wrap items-center gap-5"
      >
        <div
          className="w-16 h-16 rounded-lg border border-black/10 dark:border-white/15 shrink-0"
          style={{ backgroundColor: answer.hex }}
        />
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
            <Palette className="w-4 h-4" />
            <span>Barva</span>
          </div>
          <div className="text-lg font-semibold font-mono-tabular text-[#202124] dark:text-[#E8EAED]">{answer.hex}</div>
          <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
            {answer.rgb} · {answer.hsl}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={answer.label}
      className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-sm flex flex-wrap items-center justify-between gap-4"
    >
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
          <Clock className="w-4 h-4" />
          <span>{answer.label}</span>
        </div>
        <div className="mt-1 text-xs text-[#5F6368] dark:text-[#9AA0A6] capitalize">{answer.subValue}</div>
      </div>
      <div className="text-3xl font-semibold font-mono-tabular text-[#202124] dark:text-[#E8EAED]">
        {answer.value}
      </div>
    </section>
  );
}
