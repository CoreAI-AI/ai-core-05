import { useState, useRef, useEffect, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  ArrowUp,
  Image as ImageIcon, 
  File as FileIcon, 
  Camera, 
  Search, 
  GraduationCap, 
  Code, 
  Mic, 
  Plus, 
  Loader2,
  FileText,
  ChevronDown,
  BookOpen,
  Utensils,
  TrendingUp,
  PiggyBank,
  Globe,
  Square,
  Hand,
  Sparkles,
  Brain,
  HelpCircle,
  MousePointer,
  Move,
  MessageSquare
} from "lucide-react";
import { toast } from "sonner";
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { chatMessageSchema, validateFile, sanitizeInput } from "@/lib/validation";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import coreaiLogo from "@/assets/coreai-logo.png";

type ModeType = 'normal' | 'deep-search' | 'study' | 'photo' | 'code' | 'creative' | 'analyze' | 'rich' | 'poor' | 'recipe' | 'homework';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
  onFileSelect?: (file: File) => void;
  onFilesSelect?: (files: File[]) => void;
  onModeChange?: (mode: ModeType) => void;
  currentMode?: ModeType;
  editingMessage?: {
    id: string;
    content: string;
    index: number;
  } | null;
  onCancelEdit?: () => void;
  onTypingChange?: (isTyping: boolean) => void;
  isPremium?: boolean;
  onModelChange?: (model: string) => void;
  thinkModeActive?: boolean;
  onToggleThinkMode?: () => void;
  hasAttachments?: boolean;
  isGenerating?: boolean;
  onStop?: () => void;
  isKineticActive?: boolean;
  onToggleKinetic?: () => void;
  isJarvisActive?: boolean;
  onToggleJarvis?: () => void;
}
const [hasStartedTyping, setHasStartedTyping] = useState(false);
const [transcribing, setTranscribing] = useState(false);
const [showKineticGuide, setShowKineticGuide] = useState(false);
const availableModes: { id: ModeType; label: string; icon: any; color: string }[] = [
  { id: 'normal', label: 'Auto (Normal)', icon: null, color: 'text-primary' },
  { id: 'deep-search', label: 'Deep Search', icon: Search, color: 'text-blue-500' },
  { id: 'code', label: 'Code Assistant', icon: Code, color: 'text-purple-500' },
  { id: 'study', label: 'Study Notes', icon: BookOpen, color: 'text-emerald-500' },
  { id: 'homework', label: 'Homework Helper', icon: GraduationCap, color: 'text-amber-500' },
  { id: 'photo', label: 'Image Studio', icon: ImageIcon, color: 'text-cyan-500' },
  { id: 'creative', label: 'Creative Writing', icon: Brain, color: 'text-pink-500' },
  { id: 'analyze', label: 'Analyze & Summarize', icon: FileText, color: 'text-indigo-500' },
  { id: 'recipe', label: 'Recipe & Cooking', icon: Utensils, color: 'text-orange-500' },
  { id: 'rich', label: 'Rich Mode (Wealth)', icon: TrendingUp, color: 'text-emerald-400' },
  { id: 'poor', label: 'Poor Mode (Savings)', icon: PiggyBank, color: 'text-teal-400' },
];

const placeholderPrompts: string[] = [
  "Research a Topic",
  "Help Me Write Code",
  "Create Study Notes",
  "Help Me Solve This",
  "Create an Image",
  "Help Me Write Something",
  "Analyze a Document",
  "Find Me a Recipe",
  "Help Me Build Wealth",
  "Help Me Save Money"
];

export const ChatInput = memo(({
  onSendMessage,
  disabled,
  onFileSelect,
  onFilesSelect,
  onModeChange,
  currentMode: propsCurrentMode,
  editingMessage,
  onCancelEdit,
  onTypingChange,
  hasAttachments,
  isGenerating,
  onStop,
  isKineticActive,
  onToggleKinetic,
  isJarvisActive,
  onToggleJarvis,
}: ChatInputProps) => {
  const [message, setMessage] = useState("");
  const [currentMode, setCurrentMode] = useState<ModeType>("normal");
  const [promptIndex, setPromptIndex] = useState(0);

  useEffect(() => {
    if (message.length > 0) return;
    const interval = setInterval(() => {
      setPromptIndex((prev) => (prev + 1) % placeholderPrompts.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [message.length]);

  useEffect(() => {
    if (propsCurrentMode && propsCurrentMode !== currentMode) {
      setCurrentMode(propsCurrentMode);
    }
  }, [propsCurrentMode]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const anyFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.content);
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const scrollH = textareaRef.current.scrollHeight;
      const nextHeight = Math.min(Math.max(scrollH, 44), 160);
      textareaRef.current.style.height = `${nextHeight}px`;
    }
  }, [message]);

  useEffect(() => {
    onTypingChange?.(message.length > 0);
  }, [message, onTypingChange]);

  const { isRecording, transcribing, startRecording, stopRecording } = useVoiceRecorder();

  const triggerHaptic = () => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(10);
    }
  };

  const handleVoiceRecording = async () => {
    triggerHaptic();
    if (isRecording) {
      stopRecording();
    } else {
      await startRecording();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (disabled) return;
    
    // Agar photo attach hai aur message blank hai toh default Madhyamik exam prompt send karega
    const contentToSend = message.trim() || (hasAttachments ? "Scan these chapter photos and give high-probability Madhyamik 2027 Q/A" : "");
    if (!contentToSend) return;

    triggerHaptic();
    const sanitized = sanitizeInput(contentToSend);
    onSendMessage(sanitized);
    setMessage("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleMultipleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = e.target.files;
    if (!rawFiles || rawFiles.length === 0) return;

    const fileList = Array.from(rawFiles);
    const validFiles: File[] = [];

    for (const file of fileList) {
      try {
        validateFile(file);
        validFiles.push(file);
      } catch (err: any) {
        toast.error(`${file.name}: ${err.message || "Invalid file"}`);
      }
    }

    if (validFiles.length > 0) {
      if (onFilesSelect) {
        onFilesSelect(validFiles);
      } else if (onFileSelect) {
        onFileSelect(validFiles[0]);
      }
    }

    e.target.value = '';
  };

  const handleTakePhoto = async () => {
    try {
      const image = await CapCamera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });

      if (image.webPath) {
        const response = await fetch(image.webPath);
        const blob = await response.blob();
        const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
        if (onFilesSelect) {
          onFilesSelect([file]);
        } else if (onFileSelect) {
          onFileSelect(file);
        }
        toast.success("Photo attached");
      }
    } catch (error) {
      toast.error("Could not capture photo");
    }
  };

  const handleSelectMode = (modeId: ModeType, modeLabel: string) => {
    setCurrentMode(modeId);
    onModeChange?.(modeId);
    toast.info(`Mode set to ${modeLabel}`);
  };

  const activeModeConfig = availableModes.find((m) => m.id === currentMode) || availableModes[0];

  return (
    <div className="w-full max-w-xl sm:max-w-2xl mx-auto px-2 sm:px-3">
      {/* Hidden File Inputs — multiple enabled up to 8 */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleMultipleFilesChange}
        accept="image/*"
        multiple
        className="hidden"
      />
      <input
        type="file"
        ref={anyFileInputRef}
        onChange={handleMultipleFilesChange}
        accept=".pdf,.doc,.docx,.txt"
        className="hidden"
      />

      {/* Smooth Glitch-Free Input Container */}
      <div className="relative bg-card/95 dark:bg-[#1A1A18]/95 backdrop-blur-md border border-border/70 dark:border-white/10 rounded-2xl sm:rounded-3xl shadow-sm hover:border-foreground/25 focus-within:border-foreground/35 dark:focus-within:border-white/25 focus-within:shadow-md transition-colors duration-200 p-2 sm:p-2.5">
        
        {/* Top Textarea with Ultra-Smooth Slide-Fade Placeholder & No-Jitter Container */}
        <div className="relative min-h-[44px]">
          {!message && (
            <div className="pointer-events-none absolute left-2 right-2 top-2.5 h-6 overflow-hidden select-none z-0">
              <AnimatePresence mode="wait">
                <motion.span
                  key={promptIndex}
                  initial={{ opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -7 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="block text-sm sm:text-[15px] font-normal text-muted-foreground/60 truncate"
                >
                  {placeholderPrompts[promptIndex]}
                </motion.span>
              </AnimatePresence>
            </div>
          )}

          <Textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder=""
            disabled={disabled}
            rows={1}
            className="w-full min-h-[44px] max-h-[160px] resize-none border-0 bg-transparent px-2 pt-2.5 pb-2 text-sm sm:text-[15px] leading-relaxed text-foreground focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none transition-all duration-75 relative z-10"
          />
        </div>

        {/* Bottom Ergonomic Action Bar — Safe Mobile Overflow without overlap */}
        <div className="flex items-center justify-between gap-1 pt-1 border-t border-border/30 dark:border-white/5">
          {/* Left Actions: + Menu, Mode Pill, Kinetic, Jarvis */}
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1 overflow-x-auto scrollbar-none py-0.5 pr-1">
            {/* Attachment Menu (+) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="group h-8 w-8 sm:h-9 sm:w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-90 transition-all duration-200 cursor-pointer shrink-0"
                  title="Attach up to 8 images or files"
                >
                  <Plus className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.2] transition-transform duration-200 group-hover:rotate-90 group-data-[state=open]:rotate-45" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 p-1.5 rounded-2xl bg-popover border border-border/70 shadow-xl z-50">
                <DropdownMenuItem onClick={() => fileInputRef.current?.click()} className="rounded-xl cursor-pointer text-sm py-2.5 transition-colors">
                  <ImageIcon className="h-4 w-4 mr-2.5 text-cyan-500" />
                  Photos (Up to 8 Images)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleTakePhoto} className="rounded-xl cursor-pointer text-sm py-2.5 transition-colors">
                  <Camera className="h-4 w-4 mr-2.5 text-emerald-500" />
                  Camera (Take Photo)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => anyFileInputRef.current?.click()} className="rounded-xl cursor-pointer text-sm py-2.5 transition-colors">
                  <FileIcon className="h-4 w-4 mr-2.5 text-amber-500" />
                  File (Document / PDF)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* CoreAI Mode Pill with Logo */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 sm:h-9 px-2 sm:px-3 gap-1 sm:gap-1.5 rounded-full text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted/70 border border-border/50 transition-all cursor-pointer shrink-0"
                  title="Change CoreAI Mode"
                >
                  {activeModeConfig.id === 'normal' ? (
                    <img src={coreaiLogo} alt="CoreAI" className="h-4 w-4 sm:h-5 sm:w-5 rounded-full object-contain shrink-0" />
                  ) : (
                    <activeModeConfig.icon className={`h-4 w-4 sm:h-5 sm:w-5 ${activeModeConfig.color}`} />
                  )}
                  <span className="truncate max-w-[65px] sm:max-w-[90px]">{activeModeConfig.label.split(' ')[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start" className="w-64 p-1.5 rounded-2xl bg-popover border border-border/80 shadow-xl z-50">
                <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  CoreAI Modes ({availableModes.length})
                </div>
                <div className="max-h-[280px] overflow-y-auto overscroll-contain touch-pan-y pr-1 space-y-0.5">
                  {availableModes.map((m) => (
                    <DropdownMenuItem
                      key={m.id}
                      onClick={() => handleSelectMode(m.id, m.label)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer text-sm ${
                        currentMode === m.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {m.id === 'normal' ? (
                          <img src={coreaiLogo} alt="CoreAI" className="h-4 w-4 rounded-full object-contain shrink-0" />
                        ) : (
                          <m.icon className={`h-4 w-4 ${m.color}`} />
                        )}
                        <span>{m.label}</span>
                      </div>
                      {currentMode === m.id && <span className="text-xs text-primary font-semibold">Active</span>}
                    </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* ✋ 1. Kinetic Air Gesture Toggle Button (Zero Touch Hands-Free) */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleKinetic}
              className={`h-8 sm:h-9 px-2 sm:px-3 gap-1 sm:gap-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer shrink-0 border select-none ${
                isKineticActive
                  ? "bg-cyan-950/80 text-cyan-200 dark:bg-cyan-900/40 dark:text-cyan-300 border-cyan-500/60 shadow-[0_0_15px_-2px_rgba(6,182,212,0.5)] active:scale-95"
                  : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border/60 active:scale-95"
              }`}
              title="Kinetic Air Gesture Control (Camera-Based Hands-Free)"
            >
              <div className="relative flex items-center justify-center">
                <Hand className={`h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors ${
                  isKineticActive ? "text-cyan-400 animate-pulse" : "text-muted-foreground"
                }`} />
                {isKineticActive && (
                  <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
                )}
              </div>
              <span className="font-medium text-xs sm:text-sm">Kinetic</span>
              {isKineticActive && (
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              )}
            </Button>

            {/* ❓ Naya Gesture Action Guide Symbol Button: Sirf Kinetic ON hone ke baad hi dikhega */}
            {isKineticActive && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowKineticGuide(true)}
                className="h-8 sm:h-9 w-8 sm:w-9 p-0 rounded-full text-cyan-300 bg-cyan-950/80 border border-cyan-500/60 hover:bg-cyan-900/60 shadow-[0_0_12px_rgba(6,182,212,0.4)] animate-in fade-in zoom-in-90 duration-200 shrink-0 cursor-pointer"
                title="Kinetic Air Gesture Guide (Kaise chalayein)"
              >
                <HelpCircle className="h-4 w-4" />
              </Button>
            )}

            {/* 🎙️ 2. Jarvis Voice Autopilot Toggle Button (Right beside Kinetic) */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleJarvis}
              className={`h-8 sm:h-9 px-2 sm:px-3 gap-1 sm:gap-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer shrink-0 border select-none ${
                isJarvisActive
                  ? "bg-emerald-950/80 text-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-500/60 shadow-[0_0_15px_-2px_rgba(16,185,129,0.5)] active:scale-95"
                  : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border-border/60 active:scale-95"
              }`}
              title="Jarvis Voice Autopilot (Universal Voice Assistant)"
            >
              <div className="relative flex items-center justify-center">
                <Sparkles className={`h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors ${
                  isJarvisActive ? "text-emerald-400 animate-spin" : "text-muted-foreground"
                }`} />
                {isJarvisActive && (
                  <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>
              <span className="font-medium text-xs sm:text-sm">Jarvis</span>
              {isJarvisActive && (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </Button>
          </div>

          {/* Right Actions: Animated Mic + Tactile Send Button */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 pl-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleVoiceRecording}
              disabled={disabled || transcribing}
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full shrink-0 transition-all duration-300 relative ${
                isRecording
                  ? 'bg-emerald-500/20 text-emerald-500 ring-2 ring-emerald-500/60 ring-offset-2 ring-offset-background animate-pulse scale-105'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-95'
              }`}
              title={isRecording ? "Stop recording (Listening...)" : "Voice input"}
            >
              {transcribing ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : (
                <Mic className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-200 ${isRecording ? 'scale-110' : ''}`} />
              )}
            </Button>

            {isGenerating && onStop ? (
              <Button
                type="button"
                onClick={onStop}
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full p-0 bg-foreground text-background hover:opacity-90 flex items-center justify-center shrink-0 shadow-md cursor-pointer active:scale-95 transition-all"
                title="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => handleSubmit()}
                disabled={(!message.trim() && !hasAttachments) || disabled}
                className={`h-8 w-8 sm:h-9 sm:w-9 rounded-full p-0 transition-all duration-200 flex items-center justify-center shrink-0 shadow-xs ${
                  disabled
                    ? "bg-muted/50 text-muted-foreground/30 cursor-wait scale-95"
                    : (message.trim() || hasAttachments)
                    ? "bg-foreground text-background hover:opacity-95 hover:scale-105 active:scale-90 shadow-md cursor-pointer"
                    : "bg-muted/50 text-muted-foreground/30 cursor-not-allowed"
                }`}
                title="Send message"
              >
                {disabled ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5] transition-transform duration-150 active:translate-y-0.5" />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Powered by Tagline */}
      <div className="text-center mt-2">
        <p className="text-xs text-muted-foreground/85 tracking-normal">
          CoreAI can make mistakes. Verify important information.
        </p>
      </div>
    
    </div>
  );
});

      {/* ✋ Kinetic Air Gesture Guide Dialog */}
      <Dialog open={showKineticGuide} onOpenChange={setShowKineticGuide}>
        <DialogContent className="max-w-md bg-black/95 border border-cyan-500/30 text-white shadow-2xl backdrop-blur-xl p-5 rounded-2xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-base sm:text-lg font-bold text-cyan-400 flex items-center gap-2">
              <Hand className="h-5 w-5 text-cyan-400 animate-pulse" />
              Kinetic Air Gesture Control Guide
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              Bina screen ya mouse touch kiye camera se CoreAI chalayein:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 mt-3 text-xs sm:text-sm">
            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 flex items-start gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">👆</span>
              <div>
                <p className="font-semibold text-cyan-200">Click Kaise Hoga?</p>
                <p className="text-white/70 text-xs">Thumb aur Index finger ko aapas mein tap karein (Pinch) — jis button ya link par ungli hogi wo click & open ho jayega.</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 flex items-start gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">🤏</span>
              <div>
                <p className="font-semibold text-cyan-200">Drag & Drop Kaise Hoga?</p>
                <p className="text-white/70 text-xs">Thumb aur Index finger chipka kar hold rakhein aur haath hilayein — element drag ho jayega.</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 flex items-start gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">✌️</span>
              <div>
                <p className="font-semibold text-cyan-200">Scroll Kaise Hoga?</p>
                <p className="text-white/70 text-xs">Do ungliyan (Index + Middle) seedhi karke upar ya neeche karein — screen smoothly scroll hogi.</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 flex items-start gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">💬</span>
              <div>
                <p className="font-semibold text-cyan-200">Chatbox Mein Kaise Jayein?</p>
                <p className="text-white/70 text-xs">Apni ungli ko neeche chatbox par le jayein aur Pinch (Tap) karein — chatbox active aur cursor focus ho jayega.</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 flex items-start gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">✍️</span>
              <div>
                <p className="font-semibold text-cyan-200">Type Kaise Hoga?</p>
                <p className="text-white/70 text-xs">Chatbox select karne ke baad Jarvis ko bolkar ya normal typing se message likhein.</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 flex items-start gap-2.5">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">✋</span>
              <div>
                <p className="font-semibold text-cyan-200">Stop & New Chat</p>
                <p className="text-white/70 text-xs">Khula haath (Open Palm) dikhane par AI ruk jayega; haath ko Left/Right swipe karne par New Chat shuru hogi.</p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
