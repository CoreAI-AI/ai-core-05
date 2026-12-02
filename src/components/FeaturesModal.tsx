import React, { useEffect } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { 
  X, Scale, Swords, Target, ShieldAlert, 
  MessageSquare, Puzzle, Search, Lightbulb 
} from "lucide-react";
export interface CoreAIFeatureItem {
  id: string;
  label: string;
  icon: any;
  prompt: string;
}

export const allCoreAiFeatures: CoreAIFeatureItem[] = [
  { id: 'decision-maker', label: 'Decision Maker', icon: Scale, prompt: 'Help me decide: ' },
  { id: 'comparison', label: 'Comparison Master', icon: Swords, prompt: 'Compare side-by-side with pros, cons and a final winner: ' },
  { id: 'priority-sorter', label: 'Priority Sorter', icon: Target, prompt: 'Help me prioritize: What is the #1 task I should do in the next 15 minutes? ' },
  { id: 'risk-spotter', label: 'Risk & Mistake Spotter', icon: ShieldAlert, prompt: 'Spot the top 3 fatal blind spots and hidden risks in this plan: ' },
  { id: 'smart-reply', label: 'Smart Reply & Negotiator', icon: MessageSquare, prompt: 'Give me 3 ready-to-copy reply scripts (Professional, Polite, and Firm): ' },
  { id: 'problem-solver', label: 'Instant Problem Solver', icon: Puzzle, prompt: 'Urgent crisis! Give me an immediate 10-minute damage control action and a 3-step recovery plan: ' },
  { id: 'fact-checker', label: 'Fact & Myth Checker', icon: Search, prompt: 'Is this true or false? Check the facts and give a 1-word verdict with verified proof: ' },
  { id: 'idea-checker', label: 'Idea Reality Checker', icon: Lightbulb, prompt: 'Evaluate this startup/project idea: Give a 1-10 viability score, biggest fatal flaw, and missing fix: ' }
];
interface FeaturesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFeature: (feature: CoreAIFeatureItem) => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.04, delayChildren: 0.05 }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 350, damping: 25 } }
};

export const FeaturesModal: React.FC<FeaturesModalProps> = ({ isOpen, onClose, onSelectFeature }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="relative w-full max-w-2xl sm:max-w-3xl max-h-[85vh] sm:max-h-[80vh] flex flex-col bg-card/95 backdrop-blur-xl border border-emerald-500/30 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_0_50px_-10px_rgba(16,185,129,0.25)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Soft Background Neon Glow */}
            <div className="absolute -top-16 -left-16 w-44 h-44 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-44 h-44 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Header */}
            <div className="relative flex items-center justify-between pb-3 sm:pb-4 border-b border-border/40 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 p-2 flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <div className="grid grid-cols-2 gap-1 w-full h-full">
                    <span className="bg-white/90 rounded-xs" />
                    <span className="bg-white/90 rounded-xs" />
                    <span className="bg-white/90 rounded-xs" />
                    <span className="bg-white/90 rounded-xs" />
                  </div>
                </div>
                <div className="h-5 w-px bg-border/70" />
                <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-foreground">Features</h2>
              </div>

              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={onClose}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center border border-border/40 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            {/* Animated Grid with Stagger */}
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y pr-1.5 sm:pr-2 mt-4 space-y-2.5 sm:space-y-0 sm:grid sm:grid-cols-2 md:grid-cols-3 sm:gap-3"
            >
              {allCoreAiFeatures.map((feature, idx) => (
                <motion.button
                  key={feature.id}
                  variants={itemVariants}
                  whileHover={{ y: -3, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => {
                    onSelectFeature(feature);
                    onClose();
                  }}
                  className={`w-full group flex items-center justify-between p-2.5 rounded-2xl border transition-all text-left cursor-pointer ${
                    idx === 0 
                      ? "bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_20px_-5px_rgba(16,185,129,0.25)]" 
                      : "bg-muted/30 hover:bg-muted/70 border-border/50 hover:border-emerald-500/40 hover:shadow-[0_0_20px_-5px_rgba(16,185,129,0.2)]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-800 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                      <feature.icon className="w-4 h-4 text-emerald-400 group-hover:text-emerald-300 transition-colors" />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-foreground truncate group-hover:text-emerald-400 transition-colors">
                      {feature.label}
                    </span>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FeaturesModal;
