import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Cloud, HardDrive, Loader2, ShieldCheck } from 'lucide-react';
import { RavenLogo } from './RavenLogo';

interface FirstRunOnboardingProps {
  onSignIn: () => Promise<string | null>;
  onSkip: () => void;
  authError?: string | null;
}

export const FirstRunOnboarding: React.FC<FirstRunOnboardingProps> = ({
  onSignIn,
  onSkip,
  authError,
}) => {
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex min-h-screen w-full items-center justify-center bg-[#F8F9FA] p-4 dark:bg-[#202124] sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
        className="w-full max-w-[440px] rounded-[28px] border border-[#DADCE0] bg-white p-8 shadow-xl dark:border-[#3C4043] dark:bg-[#292A2D] sm:p-10"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F3F4] dark:bg-[#303134]">
            <RavenLogo className="h-9 w-9 text-[#202124] dark:text-[#E8EAED]" />
          </div>

          <h1 className="text-[26px] font-medium tracking-[-0.02em] text-[#202124] dark:text-[#E8EAED]">
            Vítejte v Raven
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-[#5F6368] dark:text-[#9AA0A6]">
            Přihlaste se přes Google účet a zůstaňte přihlášení na všech svých zařízeních. Vaše
            data budou trvale uložena v cloudu.
          </p>
        </div>

        <div className="mt-7 space-y-2.5">
          <div className="flex items-start gap-3.5 rounded-2xl bg-[#F1F3F4]/80 px-4 py-3 dark:bg-[#202124]/80">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F0FE] text-[#1A73E8] dark:bg-[#8AB4F8]/15 dark:text-[#8AB4F8]">
              <Cloud className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium text-[#202124] dark:text-[#E8EAED]">
                Aktivita, záložky a nastavení
              </div>
              <div className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                Historie i zkratky se automaticky synchronizují mezi počítači.
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl bg-[#F1F3F4]/80 px-4 py-3 dark:bg-[#202124]/80">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <HardDrive className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium text-[#202124] dark:text-[#E8EAED]">
                Raven Disk a dokumenty
              </div>
              <div className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                Složky, poznámky a metadata souborů máte vždy po ruce.
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-2xl bg-[#F1F3F4]/80 px-4 py-3 dark:bg-[#202124]/80">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium text-[#202124] dark:text-[#E8EAED]">
                Zprávy, Počasí, Překladač a Kalendář
              </div>
              <div className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                Všechny vestavěné nástroje Raven máte pohromadě bez zbytečných reklam.
              </div>
            </div>
          </div>
        </div>

        {authError && (
          <div className="mt-5 rounded-xl bg-rose-500/12 px-3.5 py-2.5 text-center text-[12.5px] text-rose-600 dark:text-rose-300">
            {authError}
          </div>
        )}

        <div className="mt-7 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#1A73E8] px-5 text-[14px] font-medium text-white transition hover:bg-[#1765CC] active:scale-[0.99] disabled:opacity-60 dark:bg-[#8AB4F8] dark:text-[#202124] dark:hover:bg-[#AECBFA]"
          >
            {signingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            <span>{signingIn ? 'Přihlašování…' : 'Přihlásit se přes Google'}</span>
          </button>

          <button
            type="button"
            onClick={onSkip}
            disabled={signingIn}
            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-full px-5 text-[13.5px] font-medium text-[#5F6368] transition hover:bg-[#F1F3F4] hover:text-[#202124] dark:text-[#9AA0A6] dark:hover:bg-[#3C4043] dark:hover:text-[#E8EAED]"
          >
            Pokračovat bez účtu
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Anonymní karty se do cloudu nikdy neukládají</span>
        </div>
      </motion.div>
    </div>
  );
};
