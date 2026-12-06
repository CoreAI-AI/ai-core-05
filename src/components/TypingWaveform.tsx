import { memo, useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Brain, Sparkles, CheckCircle2 } from 'lucide-react';

interface TypingWaveformProps {
  show: boolean;
  lastUserMessage?: string;
}

export const TypingWaveform = memo(({ show, lastUserMessage = '' }: TypingWaveformProps) => {
  if (!show) return null;

  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  // Detect chat intent dynamically for EVERY chat query
  const reasoningConfig = useMemo(() => {
    const text = (lastUserMessage || '').toLowerCase();

    // 1. Comparison queries
    if (/vs\b|versus|\bcompare\b|\bbetter\b|\btulna\b|difference|kaun sa|which one/i.test(text)) {
      return {
        tag: '⚔️ COMPARISON MATRIX ENGINE',
        badgeColor: 'text-cyan-500 border-cyan-500/30 bg-cyan-500/10',
        glow: 'from-cyan-500/15 via-cyan-500/5 to-transparent',
        steps: [
          'Dono options ke core specifications aur real-world parameters scan ho rahe hain...',
          'Practical pros, cons aur value-for-money trade-offs evaluate ho rahe hain...',
          'Side-by-side battle matrix aur definitive winner lock ho raha hai...'
        ],
        readyText: '⚡ Comparison Matrix Ready • Winner Locked'
      };
    }

    // 2. Decision queries
    if (/\bdecide\b|\bshould i\b|\bfaisla\b|\bchoose\b|\bchunu\b|\bkya karu\b|\bswitch\b|\bbuy\b/i.test(text)) {
      return {
        tag: '⚖️ DECISION VERDICT ENGINE',
        badgeColor: 'text-amber-500 border-amber-500/30 bg-amber-500/10',
        glow: 'from-amber-500/15 via-amber-500/5 to-transparent',
        steps: [
          'Sawaal ke underlying risks, rewards aur time commitment ka hisaab lag raha hai...',
          'Short-term temptation vs long-term impact ko stress-test kiya ja raha hai...',
          'Final verdict aur 3 solid actionable reasons lock ho rahe hain...'
        ],
        readyText: '⚡ Faisla Ready • Definitive Verdict Locked'
      };
    }

    // 3. Yes/No or Fact Check queries
    if (/\bsach\b|\bjhooth\b|\btrue or false\b|\bis it\b|\bmyth\b|\breal or fake\b|\bfact\b|\byes or no\b/i.test(text)) {
      return {
        tag: '🔍 FACT & REALITY VERIFICATION',
        badgeColor: 'text-blue-500 border-blue-500/30 bg-blue-500/10',
        glow: 'from-blue-500/15 via-blue-500/5 to-transparent',
        steps: [
          'Claim ke logical basis aur documented factual proof ko scan kiya ja raha hai...',
          'Common myths, misunderstandings aur ground reality cross-check ho rahi hai...',
          '1-word direct verdict (TRUE / FALSE) aur verified reason finalize ho raha hai...'
        ],
        readyText: '⚡ Reality Checked • Truth Verified'
      };
    }

    // 4. Code & Tech queries
    if (/\bcode\b|\bfunction\b|\bbug\b|\berror\b|\bapi\b|\bsql\b|\breact\b|\bpython\b|\btypescript\b|\bjavascript\b/i.test(text)) {
      return {
        tag: '💻 CODE & LOGIC SYNTHESIZER',
        badgeColor: 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10',
        glow: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
        steps: [
          'Code logic, runtime edge cases aur algorithmic constraints parse ho rahe hain...',
          'Clean architecture, performance aur memory efficiency optimize ho rahi hai...',
          'Production-ready bug-free solution aur direct explanation ready ho raha hai...'
        ],
        readyText: '⚡ Logic Synthesized • Clean Code Ready'
      };
    }

    // 5. Default General Chatting (Har Chatting Ke Liye)
    return {
      tag: '🧠 COREAI REASONING ENGINE',
      badgeColor: 'text-primary border-primary/30 bg-primary/10',
      glow: 'from-primary/15 via-primary/5 to-transparent',
      steps: [
        'Aapke sawaal ka deep context, core intent aur main objective analyze ho raha hai...',
        'High-density practical insights aur logical conclusions filter ho rahe hain...',
        'Direct, crisp aur high-impact response synthesize ho raha hai...'
      ],
      readyText: '⚡ Analysis Complete • Rendering Result'
    };
  }, [lastUserMessage]);

  // Cycle through 3 reasoning phases every 1.4 seconds
  useEffect(() => {
    setStep(0);
    const interval = setInterval(() => {
      setStep(prev => (prev < 2 ? prev + 1 : prev));
    }, 1400);

    return () => clearInterval(interval);
  }, [lastUserMessage]);

  const isFinalStep = step >= 2;

  return (
    <motion.div
      className="mb-6 max-w-xl w-full rounded-2xl border border-border/60 bg-gradient-to-br from-card/90 via-muted/30 to-background/80 p-4 sm:p-5 shadow-md backdrop-blur-md relative overflow-hidden"
      initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      role="status"
      aria-live="polite"
      aria-label="CoreAI is reasoning"
    >
      {/* Ambient background glow */}
      <div className={`absolute -right-10 -top-10 w-40 h-40 bg-gradient-to-br ${reasoningConfig.glow} rounded-full blur-2xl pointer-events-none opacity-80`} />

      {/* Header bar: Tag + Step indicator */}
      <div className="flex items-center justify-between mb-3 relative z-10">
        <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tracking-wide ${reasoningConfig.badgeColor}`}>
          <Brain className="w-3.5 h-3.5 animate-pulse shrink-0" />
          <span>{reasoningConfig.tag}</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
          <span>Phase {step + 1} of 3</span>
        </div>
      </div>

      {/* Prominent Reasoning Text with smooth slide-up transition */}
      <div className="min-h-[44px] flex items-center relative z-10 py-0.5">
        <AnimatePresence mode="wait">
          <motion.p
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="text-sm sm:text-[15px] font-medium text-foreground/95 leading-relaxed select-none"
          >
            {isFinalStep ? (
              <span className="flex items-center gap-2 text-primary font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 animate-in zoom-in duration-200" />
                {reasoningConfig.readyText}
              </span>
            ) : (
              reasoningConfig.steps[step]
            )}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Sweeping progress beam line at bottom */}
      <div className="h-1 w-full bg-muted/60 rounded-full overflow-hidden mt-3 relative">
        <motion.div
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-primary/20 via-primary to-primary/20 rounded-full"
          animate={{ x: ['-100%', '300%'] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </motion.div>
  );
});

TypingWaveform.displayName = 'TypingWaveform';
