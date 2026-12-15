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
  const recognitionRef = useRef<any>(null);
  const actionsRef = useRef<VoiceAutopilotActions>(actions);
  const isManuallyStoppedRef = useRef(false);

  useEffect(() => {
    actionsRef.current = actions;
  });

  const parseAndExecute = useCallback((rawTranscript: string) => {
    const text = rawTranscript.trim().toLowerCase();
    if (!text) return;

    setLastCommand(rawTranscript);

    // 🛑 1. STOP AI
    if (text.includes("stop") || text.includes("ruko") || text.includes("band karo") || text.includes("pause")) {
      toast.info("🛑 Jarvis: AI Stopped");
      actionsRef.current.onStop?.();
      return;
    }

    // 🚀 2. SEND MESSAGE
    if (text === "send" || text === "bhejo" || text === "send karo" || text === "submit") {
      toast.success("🚀 Jarvis: Sending Message");
      actionsRef.current.onSend?.();
      return;
    }

    // ➕ 3. NEW CHAT
    if (text.includes("new chat") || text.includes("nayi chat") || text.includes("agli chat") || text.includes("clear chat")) {
      toast.success("➕ Jarvis: New Chat Created");
      actionsRef.current.onNewChat?.();
      return;
    }

    // 🔊 4. READ ALOUD
    if (text.includes("read aloud") || text.includes("sunao") || text.includes("padho") || text.includes("bolkar sunao")) {
      toast.info("🔊 Jarvis: Playing Voice");
      actionsRef.current.onReadAloud?.();
      return;
    }

    // 📜 5. SCROLL CONTROLS
    if (text.includes("scroll down") || text.includes("neeche jao") || text.includes("neeche scroll") || text.includes("down")) {
      actionsRef.current.onScrollDown?.();
      return;
    }
    if (text.includes("scroll up") || text.includes("upar jao") || text.includes("upar scroll") || text.includes("up")) {
      actionsRef.current.onScrollUp?.();
      return;
    }

    // 🧠 6. THINK MODE
    if (text.includes("think mode") || text.includes("deep mode")) {
      actionsRef.current.onToggleThinkMode?.();
      return;
    }

    // 📂 7. SIDEBAR / HISTORY
    if (text.includes("sidebar") || text.includes("history") || text.includes("purani chat")) {
      actionsRef.current.onToggleSidebar?.();
      return;
    }

    // ✍️ 8. TYPE COMMAND ("type karo...", "likho...", "type...")
    const typePatterns = [
      /^(?:type\s*karo|type|likho|likh\s*do|write)\s*[:\s]\s*(.+)$/i,
      /^likho\s+(.+)$/i,
      /^type\s+(.+)$/i,
    ];

    for (const pattern of typePatterns) {
      const match = rawTranscript.match(pattern);
      if (match && match[1]) {
        const query = match[1].trim();
        toast.success(`✍️ Typing: "${query}"`);
        actionsRef.current.onType?.(query);
        return;
      }
    }

    // ⚡ 9. DIRECT ASK COMMAND ("poocho...", "sawaal...")
    const directAskPatterns = [
      /^(?:poocho|sawaal|saval|ask)\s*[:\s]\s*(.+)$/i,
    ];

    for (const pattern of directAskPatterns) {
      const match = rawTranscript.match(pattern);
      if (match && match[1]) {
        const query = match[1].trim();
        toast.success(`⚡ Asking: "${query}"`);
        actionsRef.current.onTypeAndSend?.(query);
        return;
      }
    }

    // Default: Agar lamba sentence bola toh chatbox mein type kar dega
    if (rawTranscript.length > 3) {
      actionsRef.current.onType?.(rawTranscript);
    }
  }, []);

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
      rec.lang = "hi-IN"; // Hindi + English (Hinglish) support

      rec.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        parseAndExecute(transcript);
      };

      rec.onerror = (event: any) => {
        if (event.error !== "no-speech") {
          console.error("Jarvis speech error:", event.error);
        }
      };

      rec.onend = () => {
        // Continuous Autopilot: Jab tak user band na kare, khud restart hoga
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
      toast.success("🎙️ Jarvis Autopilot Active: Bolkar command dein!", { duration: 3000 });
      if ("vibrate" in navigator) navigator.vibrate?.(40);
    } catch (e) {
      console.error("Autopilot start failed:", e);
      setIsActive(false);
    }
  }, [parseAndExecute]);

  const stopAutopilot = useCallback(() => {
    isManuallyStoppedRef.current = true;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsActive(false);
    toast.info("Jarvis Autopilot turned off");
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
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  return {
    isActive,
    lastCommand,
    toggleAutopilot,
    startAutopilot,
    stopAutopilot,
  };
}
