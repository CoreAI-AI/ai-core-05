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
  onToggleSidebar?: () => void;
  onToggleThinkMode?: () => void;
  onToggleSidebar?: () => void;
  onFocusChatbox?: () => void;
}

export function useVoiceAutopilot(actions: VoiceAutopilotActions) {
  const [isActive, setIsActive] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");

  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const recognitionRef = useRef<any>(null);
  const isSpeakingRef = useRef(false);
  const isManuallyStoppedRef = useRef(false);
  const restartTimerRef = useRef<any>(null);

  // 🔊 Clear Sweet Female Voice
  const speakVoice = useCallback((text: string, langHint: "hi" | "en" = "hi") => {
    if (!("speechSynthesis" in window)) return;

    try {
      window.speechSynthesis.cancel();
      isSpeakingRef.current = true;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1.18; // Sweet, youthful female pitch
      utterance.rate = 0.98; // Clear, easily understandable tempo

      const voices = window.speechSynthesis.getVoices();
      const femaleKeywords = ["swara", "neerja", "female", "girl", "zira", "samantha", "kavya", "priya", "google hi-in"];

      const matchedVoice =
        voices.find((v) => {
          const name = v.name.toLowerCase();
          const lang = v.lang.toLowerCase();
          const isLangMatch = langHint === "hi" ? lang.includes("hi") : lang.includes("en");
          const isFemale = femaleKeywords.some((kw) => name.includes(kw));
          return isLangMatch && isFemale;
        }) || voices.find((v) => v.lang.toLowerCase().includes("hi")) || voices[0];

      if (matchedVoice) {
        utterance.voice = matchedVoice;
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
    } catch {
      isSpeakingRef.current = false;
    }
  }, []);

  // 🧠 Natural Multilingual Intent Router (Hindi, Hinglish & English)
  const executeCommand = useCallback(
    (rawText: string) => {
      const text = rawText.trim().toLowerCase();
      if (!text || text.length < 2) return;

      const isHindi =
        /[\u0900-\u097F]/.test(text) ||
        ["karo", "khol", "jao", "sunao", "nayi", "ruko", "bhejo", "likho", "hai", "kya", "banao"].some((w) =>
          text.includes(w)
        );

       // 🛑 1. STOP AI RESPONSE (Devanagari + Hinglish)
      if (
        text.includes("stop") ||
        text.includes("ruko") ||
        text.includes("rok") ||
        text.includes("pause") ||
        text.includes("bas") ||
        text.includes("रुको") ||
        text.includes("रोको") ||
        text.includes("बस") ||
        text.includes("बंद करो")
      ) {
        actionsRef.current.onStop?.();
        speakVoice(isHindi ? "AI ko rok diya gaya hai." : "Response stopped.", isHindi ? "hi" : "en");
        return;
      }

      // 🆕 2. NEW CHAT (Devanagari + Hinglish + English)
      if (
        text.includes("new chat") ||
        text.includes("nayi chat") ||
        text.includes("naya chat") ||
        text.includes("fresh chat") ||
        text.includes("start new") ||
        text.includes("saaf karo") ||
        text.includes("न्यू चैट") ||
        text.includes("नई चैट") ||
        text.includes("नया चैट") ||
        text.includes("चैट साफ") ||
        text.includes("चैट क्लियर")
      ) {
        actionsRef.current.onNewChat?.();
        speakVoice(isHindi ? "Ho gaya, nayi chat shuru kar di." : "Started a new chat.", isHindi ? "hi" : "en");
        return;
      }

      // 💬 3. FOCUS CHATBOX (Chatbox mein jao / type bar par jao)
      if (
        text.includes("chatbox") ||
        text.includes("chat bar") ||
        text.includes("type bar") ||
        text.includes("chat box") ||
        text.includes("चैट बॉक्स") ||
        text.includes("चैटबॉक्स") ||
        text.includes("लिखने की जगह") ||
        text.includes("input box")
      ) {
        actionsRef.current.onFocusChatbox?.();
        speakVoice(isHindi ? "Chatbox active kar diya hai. Boliye ya type kijiye." : "Chatbox focused.", isHindi ? "hi" : "en");
        return;
      }

      // 📜 3. SCROLL DOWN
      if (
        text.includes("scroll down") ||
        text.includes("neeche jao") ||
        text.includes("neeche scroll") ||
        text.includes("down")
      ) {
        actionsRef.current.onScrollDown?.();
        speakVoice(isHindi ? "Neeche scroll kar diya." : "Scrolled down.", isHindi ? "hi" : "en");
        return;
      }

      // 📜 4. SCROLL UP
      if (
        text.includes("scroll up") ||
        text.includes("upar jao") ||
        text.includes("upar scroll") ||
        text.includes("up")
      ) {
        actionsRef.current.onScrollUp?.();
        speakVoice(isHindi ? "Upar scroll kar diya." : "Scrolled up.", isHindi ? "hi" : "en");
        return;
      }

      // 🔊 5. READ ALOUD
      if (
        text.includes("read aloud") ||
        text.includes("padho") ||
        text.includes("padh ke") ||
        text.includes("sunao") ||
        text.includes("speak")
      ) {
        actionsRef.current.onReadAloud?.();
        speakVoice(isHindi ? "Aakhri message padh rahi hoon." : "Reading aloud.", isHindi ? "hi" : "en");
        return;
      }

      // 📑 6. TOGGLE SIDEBAR
      if (text.includes("sidebar") || text.includes("history") || text.includes("menu")) {
        actionsRef.current.onToggleSidebar?.();
        speakVoice(isHindi ? "Sidebar toggle kar diya." : "Toggled sidebar.", isHindi ? "hi" : "en");
        return;
      }

      // ✍️ 7. TYPE INTO CHATBOX (WITHOUT SENDING)
      const typeMatch = text.match(/(?:type karo|likho|write)\s+(.+)/i);
      if (typeMatch && typeMatch[1]) {
        const content = typeMatch[1].trim();
        actionsRef.current.onType?.(content);
        speakVoice(isHindi ? "Likh diya hai." : "Typed into chatbox.", isHindi ? "hi" : "en");
        return;
      }

      // 📅 8. STUDY TIMETABLE / STUDY PLAN
      if (
        text.includes("timetable") ||
        text.includes("study plan") ||
        text.includes("routine") ||
        text.includes("padhai ka schedule")
      ) {
        actionsRef.current.onTypeAndSend?.("Mujhe ek structured daily study timetable bana kar do.");
        speakVoice(isHindi ? "Study timetable taiyaar kar rahi hoon." : "Creating study plan.", isHindi ? "hi" : "en");
        return;
      }

      // 💻 9. CODE GENERATION / PROGRAMMING
      if (
        text.includes("code likho") ||
        text.includes("program banao") ||
        text.includes("write code") ||
        text.includes("python code") ||
        text.includes("javascript")
      ) {
        actionsRef.current.onTypeAndSend?.(rawText);
        speakVoice(isHindi ? "Main abhi code generate kar rahi hoon." : "Writing code.", isHindi ? "hi" : "en");
        return;
      }

      // 🎨 10. IMAGE GENERATION
      if (
        text.includes("image banao") ||
        text.includes("photo banao") ||
        text.includes("generate image") ||
        text.includes("draw") ||
        text.includes("picture")
      ) {
        actionsRef.current.onTypeAndSend?.(rawText);
        speakVoice(isHindi ? "Image generate kar rahi hoon." : "Generating image.", isHindi ? "hi" : "en");
        return;
      }

      // 🚀 11. GENERAL NATURAL QUERY / DIRECT ASK
      const cleanedQuery = text.replace(/^(?:jarvis|coreai|core\s*ai|hey\s*jarvis|poocho|sawaal|question)\s+/i, "").trim();
      if (cleanedQuery.length > 1) {
        actionsRef.current.onTypeAndSend?.(rawText);
        speakVoice(isHindi ? "Sawaal bhej diya hai." : "Sent your question.", isHindi ? "hi" : "en");
      }
    },
    [speakVoice]
  );

  // 🎙️ Stop Autopilot
  const stopAutopilot = useCallback(() => {
    isManuallyStoppedRef.current = true;
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsActive(false);
    setLiveTranscript("");
    toast.info("Jarvis Voice Assistant turned off");
  }, []);

  // 🎙️ Start Autopilot
  const startAutopilot = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech Recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }

    try {
      isManuallyStoppedRef.current = false;
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true; // Shows live speech and catches quiet spoken commands
      rec.lang = "hi-IN";

      rec.onresult = (event: any) => {
        if (isSpeakingRef.current) return; // Anti-echo protection

        let interim = "";
        let final = "";

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const currentText = (final || interim).trim();
        if (currentText) {
          setLiveTranscript(currentText);
        }

        if (final && final.trim().length > 1) {
          executeCommand(final.trim());
          setTimeout(() => setLiveTranscript(""), 2000);
        }
      };

      rec.onerror = (event: any) => {
        if (event.error === "no-speech") return;
        if (event.error === "not-allowed") {
          toast.error("Microphone permission was denied.");
          stopAutopilot();
        }
      };

      rec.onend = () => {
        if (!isManuallyStoppedRef.current && isActive) {
          restartTimerRef.current = setTimeout(() => {
            try {
              rec.start();
            } catch {}
          }, 250);
        }
      };

      rec.start();
      recognitionRef.current = rec;
      setIsActive(true);

      // Sweet natural female welcome
      speakVoice("Hi, main CoreAI hoon. Boliye, main sun rahi hoon.", "hi");
      toast.success("🎙️ Jarvis Active: Boliye (Speak naturally)", { duration: 3000 });

      if ("vibrate" in navigator) navigator.vibrate?.(40);
    } catch {
      setIsActive(false);
    }
  }, [isActive, executeCommand, speakVoice, stopAutopilot]);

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
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  return {
    isActive,
    liveTranscript,
    toggleAutopilot,
    speakVoice,
  };
}
