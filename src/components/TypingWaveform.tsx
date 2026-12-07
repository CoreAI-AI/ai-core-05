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
        'Fayde, nuksan aur value compare kar raha hoon…',
        'Aapke liye behtar option aur wajah tayyar kar raha hoon…',
      ];
    }

    if (/\bdecide\b|\bshould i\b|\bfaisla\b|\bchoose\b|\bchunu\b|\bkya karu\b|\bswitch\b|\bbuy\b/i.test(text)) {
      return [
        'Aapka goal aur situation samajh raha hoon…',
        'Risks, benefits aur long-term asar tol raha hoon…',
        'Seedha faisla aur uski wajah tayyar kar raha hoon…',
      ];
    }

    if (/\bsach\b|\bjhooth\b|\btrue or false\b|\bis it\b|\bmyth\b|\breal or fake\b|\bfact\b|\byes or no\b/i.test(text)) {
      return [
        'Sawaal ke factual claim ko samajh raha hoon…',
        'Evidence aur aam galatfahmiyan check kar raha hoon…',
        'Seedha jawab aur chhoti wajah tayyar kar raha hoon…',
      ];
    }

    if (/\bcode\b|\bfunction\b|\bbug\b|\berror\b|\bapi\b|\bsql\b|\breact\b|\bpython\b|\btypescript\b|\bjavascript\b/i.test(text)) {
      return [
        'Code aur error ka context padh raha hoon…',
        'Possible cause aur sahi fix dhoondh raha hoon…',
        'Solution ko saaf tareeke se samjha raha hoon…',
      ];
    }

    return [
      'Aapka sawaal aur zaroorat samajh raha hoon…',
      'Relevant facts aur useful options chhaan raha hoon…',
      'Seedha aur kaam ka jawab tayyar kar raha hoon…',
    ];
  }, [lastUserMessage]);

  useEffect(() => {
    setStep(0);
    if (!show) return;

    const interval = window.setInterval(() => {
      setStep((current) => (current < statusSteps.length - 1 ? current + 1 : current));
    }, 1400);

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
          <motion.p
            key={`${lastUserMessage}-${step}`}
            initial={reduceMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="m-0 text-[13px] leading-5 text-muted-foreground"
          >
            {statusSteps[step]}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  );
});

TypingWaveform.displayName = 'TypingWaveform';
