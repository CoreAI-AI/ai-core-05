import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";

export interface VoiceAutopilotActions {
  onType?: (text: string) => void;
  onSend?: () => void;
  onTypeAndSend?: (text: string) => void;
  onNewChat?: () => void;
  onStop?: () => void;
  onReadAloud?: () => void;
  onScrollDown?: () => void;
  onScrollUp?: () => void;
  onToggleThinkMode?: () => void;
  onToggleSidebar?: () => void;
}

export function useVoiceAutopilot(actions: VoiceAutopilotActions) {
  const [isActive, setIsActive] = useState(false);
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [isAwake, setIsAwake] = useState(false);

  const recognitionRef = useRef<any>(null);
  const actionsRef = useRef<VoiceAutopilotActions>(actions);
  const isManuallyStoppedRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const awakeTimeoutRef = useRef<any>(null);

  useEffect(() => {
    actionsRef.current = actions;
  });

    // 🎀 Sweet & Crystal-Clear Natural Girl Voice Engine
  const speakVoice = useCallback((text: string, langHint: "hi" | "en" = "hi") => {
    if (!("speechSynthesis" in window)) return;

    try {
      window.speechSynthesis.cancel();
      isSpeakingRef.current = true;

      const utterance = new SpeechSynthesisUtterance(text);
      // 🎵 Girl Voice Acoustics: Pitch 1.18 = Sweet Female Tone, Rate 0.98 = Clear Articulation
      utterance.pitch = 1.18;
      utterance.rate = 0.98;

      const voices = window.speechSynthesis.getVoices();
      let girlVoice: SpeechSynthesisVoice | null = null;

      if (langHint === "hi") {
        utterance.lang = "hi-IN";
        // 1. Prioritize Hindi Natural Female/Girl Voices (Swara, Kalpana, Aditi, Google hi-IN)
        girlVoice = voices.find(v => 
          v.lang.toLowerCase().includes("hi") && 
          /swara|kalpana|aditi|female|woman|girl|natural/i.test(v.name)
        ) || voices.find(v => 
          v.lang.toLowerCase().includes("hi") && !/hemant|madhav|male|david/i.test(v.name)
        ) || voices.find(v => 
          /neerja|heera/i.test(v.name) // Natural Indian English Female fallback
        ) || voices.find(v => v.lang.toLowerCase().includes("hi")) || null;
      } else {
        utterance.lang = "en-IN";
        // 2. Prioritize Indian English / Sweet Global Female Voices
        girlVoice = voices.find(v =>
          (/en[-_]in/i.test(v.lang) && /neerja|heera|female|woman/i.test(v.name)) ||
          /swara|neerja|zira|samantha|victoria|karen|moira|siri.*female/i.test(v.name)
        ) || voices.find(v => /female|woman/i.test(v.name) && v.lang.startsWith("en"))
          || voices.find(v => v.lang.includes("en-IN") || v.lang.includes("en-US")) || null;
      }

      if (girlVoice) {
        utterance.voice = girlVoice;
      }

      utterance.onend = () => {
        setTimeout(() => {
          isSpeakingRef.current = false;
        }, 300);
      };

      utterance.onerror = () => {
        isSpeakingRef.current = false;
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("Speech synthesis failed:", e);
      isSpeakingRef.current = false;
    }
  }, []);

  // 🌐 Detect Language (Hindi vs English)
  const detectLanguage = (text: string): "hi" | "en" => {
    const hindiWords = ["jao", "karo", "likho", "likh", "bhejo", "ruko", "band", "sunao", "nayi", "kholo", "hai", "kya", "bol", "mujhe", "chahiye", "padao", "pe", "ka", "ki", "aur"];
    const lower = text.toLowerCase();
    const hasHindi = hindiWords.some(w => new RegExp(`\\b${w}\\b`, 'i').test(lower));
    return hasHindi ? "hi" : "en";
  };

  // 🧠 Execute Action with Voice Confirmation ("Ho gaya")
  const executeCommand = useCallback((commandText: string) => {
    const text = commandText.trim().toLowerCase();
    if (!text) return;

    const lang = detectLanguage(text);
    const isHindi = lang === "hi";

    // 🛑 1. STOP AI
    if (text.includes("stop") || text.includes("ruko") || text.includes("band karo") || text.includes("pause") || text.includes("rok do")) {
      toast.info("🛑 AI Stopped");
      actionsRef.current.onStop?.();
      speakVoice(isHindi ? "Rok diya." : "AI stopped.", lang);
      return;
    }

    // 🚀 2. SEND MESSAGE
    if (text === "send" || text === "bhejo" || text === "send karo" || text === "submit" || text.includes("bhej do")) {
      toast.success("🚀 Sending Message");
      actionsRef.current.onSend?.();
      speakVoice(isHindi ? "Bhej diya." : "Message sent.", lang);
      return;
    }

    // ➕ 3. NEW CHAT ("New chat pe jaao", "Nayi chat kholo", etc.)
    if (text.includes("new chat") || text.includes("nayi chat") || text.includes("agli chat") || text.includes("clear chat")) {
      toast.success("➕ New Chat");
      actionsRef.current.onNewChat?.();
      speakVoice(isHindi ? "Ho gaya, nayi chat shuru kar di." : "Done, new chat started.", lang);
      return;
    }

    // 🔊 4. READ ALOUD ("Sunao", "Padho", "Read aloud")
    if (text.includes("read aloud") || text.includes("sunao") || text.includes("padho") || text.includes("bolkar sunao")) {
      toast.info("🔊 Reading Aloud");
      actionsRef.current.onReadAloud?.();
      speakVoice(isHindi ? "Padh raha hoon." : "Reading aloud.", lang);
      return;
    }

    // 📜 5. SCROLL CONTROLS
    if (text.includes("scroll down") || text.includes("neeche jao") || text.includes("neeche scroll") || text.includes("down")) {
      actionsRef.current.onScrollDown?.();
      speakVoice(isHindi ? "Neeche scroll kar diya." : "Scrolled down.", lang);
      return;
    }
    if (text.includes("scroll up") || text.includes("upar jao") || text.includes("upar scroll") || text.includes("up")) {
      actionsRef.current.onScrollUp?.();
      speakVoice(isHindi ? "Upar scroll kar diya." : "Scrolled up.", lang);
      return;
    }

    // 🧠 6. THINK MODE
    if (text.includes("think mode") || text.includes("deep mode")) {
      actionsRef.current.onToggleThinkMode?.();
      speakVoice(isHindi ? "Think mode toggle ho gaya." : "Think mode toggled.", lang);
      return;
    }

    // 📂 7. SIDEBAR / HISTORY
    if (text.includes("sidebar") || text.includes("history") || text.includes("purani chat")) {
      actionsRef.current.onToggleSidebar?.();
      speakVoice(isHindi ? "Sidebar khol diya." : "Sidebar toggled.", lang);
      return;
    }

    // ✍️ 8. TYPE COMMAND ("type karo...", "likho...", "write...")
    const typePatterns = [
      /^(?:type\s*karo|type|likho|likh\s*do|write)\s*[:\s]\s*(.+)$/i,
      /^likho\s+(.+)$/i,
      /^type\s+(.+)$/i,
    ];

    for (const pattern of typePatterns) {
      const match = commandText.match(pattern);
      if (match && match[1]) {
        const query = match[1].trim();
        toast.success(`✍️ Typing: "${query}"`);
        actionsRef.current.onType?.(query);
        speakVoice(isHindi ? "Likh diya." : "Typed.", lang);
        return;
      }
    }

         // ⚡ 9. UNIVERSAL INTELLIGENCE: Sweet Girl Voice Confirmation
    if (commandText.length > 1) {
      toast.success(`⚡ Asking CoreAI: "${commandText}"`);
      actionsRef.current.onTypeAndSend?.(commandText);
      speakVoice(isHindi ? "Sawaal bhej diya hai, main abhi answer check karti hoon." : "Question sent, I am checking the answer for you.", lang);
      return;
    }
  }, [speakVoice]);

  // 🔔 Sleek Futuristic Audio Chime on Wake Word
  const playWakeTone = useCallback(() => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.12); // A5
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch (_) {}
  }, []);

  // 👂 Parse Incoming Speech (Wake Word + Universal Recognition)
  const parseAndExecute = useCallback((rawTranscript: string) => {
    // Agar CoreAI khud bol raha hai, toh apni aawaz ko ignore karein
    if (isSpeakingRef.current) return;

    const text = rawTranscript.trim();
    if (!text) return;

    setLastCommand(text);
    const lower = text.toLowerCase();

    // 🎯 Wake Word Pattern Match: "CoreAI", "Core AI", "Hey CoreAI", etc.
    const wakeWordRegex = /\b(?:hey\s+)?(?:core\s*ai|kore\s*ai|cor\s*ai)\b/i;
    const hasWakeWord = wakeWordRegex.test(lower);

    if (hasWakeWord) {
      playWakeTone();
      const remaining = lower.replace(wakeWordRegex, "").trim();

      if (remaining.length > 2) {
        // Example: User said "CoreAI photosynthesis kya hai" in one breath
        executeCommand(remaining);
      } else {
        // Example: User said "CoreAI"
        setIsAwake(true);
        const lang = detectLanguage(text);
        speakVoice(lang === "hi" ? "Haan boliye, main sun rahi hoon!" : "Yes, I am listening!", lang);

        if (awakeTimeoutRef.current) clearTimeout(awakeTimeoutRef.current);
        awakeTimeoutRef.current = setTimeout(() => {
          setIsAwake(false);
        }, 12000);
      }
      return;
    }

    // Agar user pehle se "CoreAI" bol chuka hai aur Assistant awake hai:
    if (isAwake) {
      if (awakeTimeoutRef.current) clearTimeout(awakeTimeoutRef.current);
      executeCommand(text);
      setIsAwake(false);
      return;
    }

    // Quick direct safety: Direct "Stop" ya "Ruko" bina wake word ke bhi execute hoga emergency ke liye
    if (lower === "stop" || lower === "ruko" || lower === "pause") {
      executeCommand(text);
    }
  }, [isAwake, executeCommand, speakVoice]);

  // 🎙️ Start Autopilot
  const startAutopilot = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech Recognition is not supported in this browser. Please use Chrome/Edge.");
      return;
    }

    try {
      isManuallyStoppedRef.current = false;
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "hi-IN";

      rec.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        parseAndExecute(transcript);
      };

      rec.onerror = (event: any) => {
        if (event.error !== "no-speech") {
          console.error("Speech error:", event.error);
        }
      };

      rec.onend = () => {
        if (!isManuallyStoppedRef.current) {
          try {
            rec.start();
          } catch (_) {}
        } else {
          setIsActive(false);
        }
      };

      rec.start();
      recognitionRef.current = rec;
      setIsActive(true);

      // 🔊 Step 1: Button ON hote hi natural clean greeting (No extra bhashan)
      speakVoice("Hi, main CoreAI hoon.", "hi");
      toast.success("🎙️ CoreAI Active: 'CoreAI' boliye", { duration: 3000 });

      if ("vibrate" in navigator) navigator.vibrate?.(40);
    } catch (e) {
      console.error("Autopilot start failed:", e);
      setIsActive(false);
    }
  }, [parseAndExecute, speakVoice]);

  // 🛑 Stop Autopilot
  const stopAutopilot = useCallback(() => {
    isManuallyStoppedRef.current = true;
    if (awakeTimeoutRef.current) clearTimeout(awakeTimeoutRef.current);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsActive(false);
    setIsAwake(false);
    toast.info("CoreAI Voice Assistant turned off");
  }, []);

  const toggleAutopilot = useCallback(() => {
    if (isActive) {
      stopAutopilot();
    } else {
      startAutopilot();
    }
  }, [isActive, startAutopilot, stopAutopilot]);

  useEffect(() => {
    return () => {
      isManuallyStoppedRef.current = true;
      if (awakeTimeoutRef.current) clearTimeout(awakeTimeoutRef.current);
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    isActive,
    isAwake,
    lastCommand,
    toggleAutopilot,
    startAutopilot,
    stopAutopilot,
  };
}
