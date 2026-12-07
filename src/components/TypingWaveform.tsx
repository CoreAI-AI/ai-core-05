import { memo, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface TypingWaveformProps {
  show: boolean;
  lastUserMessage?: string;
}

export const TypingWaveform = memo(({ show, lastUserMessage = '' }: TypingWaveformProps) => {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  const statusSteps = useMemo(() => {
    const text = lastUserMessage.toLowerCase();

    if (/vs\b|versus|\bcompare\b|\bbetter\b|\btulna\b|difference|kaun sa|which one/i.test(text)) {
      return [
        'Dono options ke key differences samajh raha hoon…',
        'Fayde aur nuksan compare kar raha hoon…',
      ];
    }

    if (/\bdecide\b|\bshould i\b|\bfaisla\b|\bchoose\b|\bchunu\b|\bkya karu\b|\bswitch\b|\bbuy\b/i.test(text)) {
      return [
        'Aapka goal aur situation samajh raha hoon…',
        'Risks aur fayde tol raha hoon…',
      ];
    }

    if (/\bsach\b|\bjhooth\b|\btrue or false\b|\bis it\b|\bmyth\b|\breal or fake\b|\bfact\b|\byes or no\b/i.test(text)) {
      return [
        'Sawaal ke claim aur context ko samajh raha hoon…',
        'Facts aur real-world evidence check kar raha hoon…',
      ];
    }

    if (/\bcode\b|\bfunction\b|\bbug\b|\berror\b|\bapi\b|\bsql\b|\breact\b|\bpython\b|\btypescript\b|\bjavascript\b/i.test(text)) {
      return [
        'Code aur error ka context padh raha hoon…',
        'Possible cause aur solution dhoondh raha hoon…',
      ];
    }

    return [
      'Aapka sawaal aur context samajh raha hoon…',
      'Zaroori points chhaan raha hoon…',
    ];
  }, [lastUserMessage]);

  const isThinkingPhase = step >= statusSteps.length;

  useEffect(() => {
    setStep(0);
    if (!show) return;

    const interval = window.setInterval(() => {
      setStep((current) => (current <= statusSteps.length ? current + 1 : current));
    }, 1250);

    return () => window.clearInterval(interval);
  }, [show, statusSteps]);

  if (!show) return null;

  return (
    <motion.div
      className="w-full max-w-xl py-0.5"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      role="status"
      aria-live="polite"
      aria-label="CoreAI is preparing a response"
    >
      <div className="min-h-6 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {isThinkingPhase ? (
            <motion.div
              key="coreai-thinking-orb"
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="flex items-center gap-2"
            >
              {/* CoreAI Glowing Neural Orb */}
              <div className="relative flex items-center justify-center w-4 h-4 shrink-0">
                <motion.span
                  animate={{ scale: [1, 1.35, 1], opacity: [0.3, 0.75, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-full bg-primary/30 blur-[2px]"
                />
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
                  className="w-3.5 h-3.5 rounded-full border border-primary/60 border-t-transparent flex items-center justify-center"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary))]" />
                </motion.div>
              </div>

              {/* CoreAI is thinking with animated pulse dots */}
              <div className="flex items-center gap-0.5">
                <motion.span
                  animate={{ opacity: [0.75, 1, 0.75] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="text-[13px] font-medium leading-5 text-foreground/90 tracking-tight"
                >
                  CoreAI is thinking
                </motion.span>
                <span className="inline-flex text-[13px] font-bold text-primary tracking-widest animate-pulse ml-0.5">
                  .....
                </span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`${lastUserMessage}-${step}`}
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="flex items-center gap-2"
            >
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/60 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary/80" />
              </span>
              <p className="m-0 text-[13px] font-medium leading-5 text-muted-foreground/90 tracking-tight">
                {statusSteps[step]}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
});

TypingWaveform.displayName = 'TypingWaveform';
