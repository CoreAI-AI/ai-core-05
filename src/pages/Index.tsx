import { useState, useEffect, useRef, useCallback } from "react";
import { ChatSidebar } from "@/components/ChatSidebar";
import { ChatInput } from "@/components/ChatInput";
import { Auth } from "@/components/Auth";
import { Settings } from "@/components/Settings";
import { QuickActionCards } from "@/components/QuickActionCards";
import { ModeSwitchCard, ModeType } from "@/components/ModeSwitchCard";
import { ScrollToBottom } from "@/components/ScrollToBottom";
import { PageSkeleton } from "@/components/SkeletonLoader";
import { VirtualizedChatMessages } from "@/components/VirtualizedChatMessages";
import { SmartChatTabs } from "@/components/SmartChatTabs";
import { PinnedMessages } from "@/components/PinnedMessages";
import { QuickActionButtons } from "@/components/QuickActionButtons";
import { SubscriptionPopup } from "@/components/SubscriptionPopup";
import { ManageSubscriptionDialog } from "@/components/ManageSubscriptionDialog";
import { useSubscription } from "@/hooks/useSubscription";
import premiumLogo from "@/assets/coreai-premium-logo.png";
import { useDailyLimit } from "@/hooks/useDailyLimit";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { UnlockPopup } from "@/components/UnlockPopup";
import { MemoryControl } from "@/components/MemoryControl";
import { ChatSearch } from "@/components/ChatSearch";
import { ResponseLengthControl } from "@/components/ResponseLengthControl";
import { useAuth } from "@/hooks/useAuth";
import { useChats, Chat } from "@/hooks/useChats";
import { useSettings } from "@/hooks/useSettings";
import { useOfflineDraft } from "@/hooks/useOfflineDraft";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { X, PanelLeft, SquarePen, Focus, LogOut, Settings as SettingsIcon, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { exportChatAsText, exportChatAsPDF } from "@/lib/exportChat";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FEATURE_BOTS, FeatureBot } from "@/lib/featureBots";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/PullToRefreshIndicator";
import { haptics } from "@/lib/haptics";
import { ReadAloudHeaderPlayer } from "@/components/ReadAloudHeaderPlayer";
import { useTTSPlayer } from "@/hooks/useTTSPlayer";
import { useVoiceAutopilot } from "@/hooks/useVoiceAutopilot";
import { useAirKinetic } from "@/hooks/useAirKinetic";
import { KineticHUD } from "@/components/KineticHUD";
import { tryLocalReply, detectSubscriptionIntent } from "@/lib/smallTalk";
import { getCached, setCached, isCacheable } from "@/lib/aiCache";
import { buildCompanionContext, followUpGreeting } from "@/lib/companionMemory";

// Smart Mode Intent Detector
const detectSpecializedMode = (text: string): ModeType | null => {
const lower = text.toLowerCase().trim();

  // 1. Image Studio / Photo
  const imageWords = ["image", "photo", "picture", "tasveer", "tasvir", "chitra", "फोटो", "चित्र", "तस्वीर", "dp", "wallpaper"];
  const makeWords = ["generate", "create", "make", "banao", "bana do", "bana de", "banaye", "banado", "draw", "बनाओ", "बनाइए", "बनाना"];
  const directImagePhrases = ["photo banao", "image banao", "tasveer banao", "photo draw", "image generate", "draw a", "create an image", "generate an image", "picture generate"];
  if (
    directImagePhrases.some(p => lower.includes(p)) ||
    (imageWords.some(w => lower.includes(w)) && makeWords.some(w => lower.includes(w)))
  ) {
    return "photo";
  }

  // 2. Code Assistant
  const codeKeywords = [
    "code", "program", "function", "python", "javascript", "typescript", "react",
    "html", "css", "c++", "java", "sql", "api", "debug", "syntax", "algorithm",
    "bug fix", "github", "regex", "कंप्यूटर कोड", "प्रोग्राम"
  ];
  if (codeKeywords.some(w => lower.includes(w))) {
    return "code";
  }

  // 3. Homework Helper
  const homeworkKeywords = [
    "homework", "solve this question", "solve this problem", "maths problem",
    "math question", "physics numerical", "chemistry equation", "equation solve",
    "गृहकार्य", "सवाल हल करो", "होमवर्क"
  ];
  if (homeworkKeywords.some(w => lower.includes(w))) {
    return "homework";
  } 

  // 4. Recipe & Cooking
  const recipeKeywords = [
    "recipe", "kaise banaye", "kaise banate hain", "ingredients", "cooking",
    "dish", "रेसिपी", "बनाना सिखाओ", "पकाना", "व्यंजन"
  ];
  if (recipeKeywords.some(w => lower.includes(w))) {
    return "recipe";
  }

  // 5. Deep Search
  const searchKeywords = [
    "deep research", "deep search", "in-depth analysis", "detailed report",
    "fact check", "गहन रिसर्च", "विस्तृत रिपोर्ट"
  ];
  if (searchKeywords.some(w => lower.includes(w))) {
    return "deep-search";
  }

  // 6. Study Notes
  const studyKeywords = [
    "study notes", "revision notes", "exam prep", "exam preparation",
    "syllabus", "chapter summary", "पढ़ाई के नोट्स", "परीक्षा तैयारी"
  ];
  if (studyKeywords.some(w => lower.includes(w))) {
    return "study";
  }

  // 7. Creative Writing
  const creativeKeywords = [
    "story likho", "write a story", "poem likho", "write a poem", "shayari",
    "script likho", "write an essay", "कहानी लिखो", "कविता लिखो", "निबंध लिखो"
  ];
  if (creativeKeywords.some(w => lower.includes(w))) {
    return "creative";
  }

  // 8. Analyze & Summarize
  const analyzeKeywords = [
    "summarize this", "summary of", "analyze data", "key takeaways",
    "समरी बताओ", "संक्षेप में"
  ];
  if (analyzeKeywords.some(w => lower.includes(w))) {
    return "analyze";
  }

  // 9. Rich Mode
  const richKeywords = [
    "become rich", "wealth creation", "business idea", "investment strategy",
    "passive income", "अमीर कैसे बने", "वेल्थ"
  ];
  if (richKeywords.some(w => lower.includes(w))) {
    return "rich";
  }

  // 10. Poor Mode
  const poorKeywords = [
    "save money", "budget plan", "cut expenses", "frugal living",
    "पैसे कैसे बचाएं", "बचत योजना"
  ];
  if (poorKeywords.some(w => lower.includes(w))) {
    return "poor";
  }

  return null;
};

interface AttachedItem {
  id: string;
  file: File;
  preview: string;
  name: string;
  size: number;
  isImage: boolean;
}

const Index = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const botParam = searchParams.get('bot') || (typeof window !== 'undefined' ? sessionStorage.getItem('coreai_active_feature_bot') : null);
  const activeFeatureBot = FEATURE_BOTS.find(b => b.id === botParam) || null;
  const featureBotChatRef = useRef<Chat | null>(null);

  const handleExitFeatureBot = () => {
    sessionStorage.removeItem('coreai_active_feature_bot');
    sessionStorage.removeItem('coreai_feature_bot_launch');
    sessionStorage.removeItem('explore_prompt');
    featureBotChatRef.current = null;
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('bot');
    setSearchParams(newParams);
    toast.info("Switched to Standard CoreAI");
  };

  const { user, loading: authLoading, showAuth, signOut, setShowAuth } = useAuth();
  const { settings } = useSettings(user?.id);
  const { 
    chats, 
    currentChat, 
    messages, 
    createChat, 
    addMessage, 
    updateMessage, 
    updateMessageLocal, 
    deleteMessage, 
    startNewChat, 
    selectChat, 
    deleteChat 
  } = useChats(user?.id);
  const handleStartNewChat = () => {
    featureBotChatRef.current = null;
    startNewChat();
  };
  const { isOnline } = useOfflineDraft();
  
 const [selectedModel, setSelectedModel] = useState<string>("google/gemini-2.5-flash");
  const [thinkModeActive, setThinkModeActive] = useState<boolean>(false);
  const [showSubscriptionPopup, setShowSubscriptionPopup] = useState(false);
  const [showManageSubscription, setShowManageSubscription] = useState(false);
  const { isPremium } = useSubscription();
  const [headerLogoutState, setHeaderLogoutState] = useState<'idle' | 'loading' | 'success'>('idle');

  const handleHeaderLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (headerLogoutState !== 'idle') return;
    setHeaderLogoutState('loading');
    await new Promise((resolve) => setTimeout(resolve, 1100));
    try {
      setHeaderLogoutState('success');
      await new Promise((resolve) => setTimeout(resolve, 800));
      await signOut();
    } catch {
      setHeaderLogoutState('idle');
    }
  };

  const { recordUsage } = useDailyLimit(user?.id, isPremium);
  const usageLimits = useUsageLimits(user?.id, isPremium);
  const [unlockPopup, setUnlockPopup] = useState<{ open: boolean; reason?: 'daily' | 'mode'; modeLabel?: string }>({ open: false });
  const [isLoading, setIsLoading] = useState(false);
  const [isAITyping, setIsAITyping] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
    // Multi-file attached state (up to 10 images)
  const [attachedFiles, setAttachedFiles] = useState<AttachedItem[]>([]);
  const selectedFile = attachedFiles[0]?.file || null;
  const filePreview = attachedFiles[0]?.preview || null;

    // 📚 Madhyamik Dynamic Format State (qa, mcq, long, both)
  const [madhyamikFormat, setMadhyamikFormat] = useState<'qa' | 'mcq' | 'long' | 'both'>('qa');
  
  // ⏹️ Mid-Chat Generation Stop Controller
  const abortControllerRef = useRef<AbortController | null>(null);

 const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setIsAITyping(false);
    setIsGeneratingImage(false);
  };

    // 🎙️ Jarvis Continuous Hands-Free Voice Autopilot Engine (Zero Camera)
    // 🎙️ 1. Jarvis Continuous Voice Autopilot Engine
  const ttsPlayer = useTTSPlayer();
  const {
    isActive: isJarvisActive,
    liveTranscript,
    toggleAutopilot: toggleJarvis,
  } = useVoiceAutopilot({
    onType: (text: string) => {
      const inputEl = document.querySelector('textarea, input[type="text"]') as HTMLTextAreaElement | HTMLInputElement | null;
      if (inputEl) {
        inputEl.value = text;
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        inputEl.focus();
      }
    },
    onSend: () => {
      const sendBtn = document.querySelector('button[type="submit"], button[aria-label*="Send"]') as HTMLButtonElement | null;
      if (sendBtn && !sendBtn.disabled) {
        sendBtn.click();
      }
    },
    onTypeAndSend: (text: string) => {
      handleSendMessage(text);
    },
    onNewChat: () => {
      startNewChat();
    },
    onStop: handleStopGeneration,
    onReadAloud: () => {
      if (ttsPlayer.isActive) {
        ttsPlayer.toggle();
      } else if (messages.length > 0) {
        const lastAiMsg = [...messages].reverse().find(m => !m.is_user);
        if (lastAiMsg?.content) {
          ttsPlayer.play(lastAiMsg.content, { title: "Voice Autopilot Playback" });
        }
      }
    },
    onScrollDown: () => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollBy({ top: 320, behavior: 'smooth' });
      }
    },
    onScrollUp: () => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollBy({ top: -320, behavior: 'smooth' });
      }
    },
     onToggleSidebar: () => {
      setSidebarCollapsed(prev => !prev);
    },
    onFocusChatbox: () => {
      const inputEl = document.querySelector('textarea, input[type="text"]') as HTMLTextAreaElement | HTMLInputElement | null;
      if (inputEl) {
        inputEl.focus();
        inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  });

    // ✋ 2. Kinetic Air Gesture Camera Tracking Engine (Both Chat & Window Scroll)
  const {
    isActive: isKineticActive,
    trackingStatus: kineticStatus,
    cursorPos: kineticCursorPos,
    landmarks: kineticLandmarks,
    isPinching: isKineticPinching,
    detectedGesture: kineticGesture,
    isCalibrated: isKineticCalibrated,
    activeScanStep: kineticActiveScanStep,
    scanStepProgress: kineticScanStepProgress,
    scanProgress: kineticScanProgress,
    toggleKinetic,
  } = useAirKinetic({
    onSmoothScroll: (deltaY: number) => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollBy({ top: deltaY, behavior: 'smooth' });
      }
      window.scrollBy({ top: deltaY, behavior: 'smooth' });
    },
    onScrollDown: () => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollBy({ top: 320, behavior: 'smooth' });
      }
      window.scrollBy({ top: 320, behavior: 'smooth' });
      toast.info("✋ Hand Wave: Scroll Down", { duration: 1200 });
    },
    onScrollUp: () => {
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollBy({ top: -320, behavior: 'smooth' });
      }
      window.scrollBy({ top: -320, behavior: 'smooth' });
      toast.info("✋ Hand Wave: Scroll Up", { duration: 1200 });
    },
    onStop: handleStopGeneration,
    onNewChat: () => {
      startNewChat();
      toast.success("✋ Hand Swipe: New Chat Switched!");
    },
  });

  const [chatMode, setChatMode] = useState<ModeType>('normal');
  
  const [pendingSwitch, setPendingSwitch] = useState<{
    targetMode: ModeType;
    prompt: string;
    chatId?: string;
  } | null>(null);

  // Reset pending mode switch when chat changes
  useEffect(() => {
    setPendingSwitch(null);
  }, [currentChat?.id]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 768);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageGenerationPrompt, setImageGenerationPrompt] = useState("");
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [openTabs, setOpenTabs] = useState<Chat[]>([]);
    const [showSearch, setShowSearch] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [responseLength, setResponseLength] = useState<'concise' | 'normal' | 'detailed'>('normal');
  const [editingMessage, setEditingMessage] = useState<{ id: string; content: string; index: number } | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef(false);

  const { pulling, refreshing, pullProgress } = usePullToRefresh({
    onRefresh: async () => {
      haptics.medium();
      if (currentChat) {
        await selectChat(currentChat);
      }
    },
    enabled: messages.length > 0,
    scrollElementRef: scrollAreaRef,
  });

  // Companion memory greeting
  useEffect(() => {
    const g = followUpGreeting();
    if (g && !sessionStorage.getItem("coreai_followup_shown")) {
      sessionStorage.setItem("coreai_followup_shown", "1");
      setTimeout(() => toast(g, { duration: 9000 }), 1500);
    }
  }, []);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (!userScrolledUpRef.current && scrollAreaRef.current) {
      const scrollEl = scrollAreaRef.current;
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }
  }, [messages, isAITyping]);

  const forceScrollToBottom = useCallback(() => {
    userScrolledUpRef.current = false;
    setHasNewMessage(false);
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, []);

  const handleContainerScroll = useCallback(() => {
    if (!scrollAreaRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
    const distance = scrollHeight - scrollTop - clientHeight;
    userScrolledUpRef.current = distance > 120;
    if (!userScrolledUpRef.current) {
      setHasNewMessage(false);
    }
  }, []);

  const scrollToMessage = useCallback((messageId: string) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-primary', 'rounded-xl');
      setTimeout(() => {
        el.classList.remove('ring-2', 'ring-primary', 'rounded-xl');
      }, 2000);
    }
  }, []);

  // Keyboard shortcut Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Smart tabs sync
  useEffect(() => {
    if (currentChat && !openTabs.some(t => t.id === currentChat.id)) {
      setOpenTabs(prev => [...prev.slice(-4), currentChat]);
    }
  }, [currentChat]);

  const handleCloseTab = (chatId: string) => {
    const remaining = openTabs.filter(t => t.id !== chatId);
    setOpenTabs(remaining);
    if (currentChat?.id === chatId && remaining.length > 0) {
      selectChat(remaining[remaining.length - 1]);
    } else if (remaining.length === 0) {
      startNewChat();
    }
  };

  const handleQuickAction = async (action: 'rewrite' | 'summarize' | 'translate' | 'improve' | 'regenerate') => {
    const lastAiMsg = [...messages].reverse().find(m => !m.is_user);
    if (!lastAiMsg) return;

    const prompts: Record<string, string> = {
      rewrite: `Please rewrite this in a clearer, more engaging way:\n\n"${lastAiMsg.content}"`,
      summarize: `Please summarize the key points of this response briefly:\n\n"${lastAiMsg.content}"`,
      translate: `Please translate this to Hindi:\n\n"${lastAiMsg.content}"`,
      improve: `Please improve and expand on this response with more details:\n\n"${lastAiMsg.content}"`,
      regenerate: lastAiMsg.content
    };

    if (action === 'regenerate') {
      const lastUserMsg = [...messages].reverse().find(m => m.is_user);
      if (lastUserMsg) {
        handleSendMessage(lastUserMsg.content);
      }
    } else {
      handleSendMessage(prompts[action]);
    }
  };

  const handleRegenerateResponse = (msgId: string) => {
    const idx = messages.findIndex(m => m.id === msgId);
    if (idx > 0) {
      const userMsg = messages[idx - 1];
      if (userMsg.is_user) {
        handleSendMessage(userMsg.content);
      }
    }
  };

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1200;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const quality = file.size > 2 * 1024 * 1024 ? 0.7 : 0.85;
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target?.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Lovable-style multi-image upload handler (up to 10 images)
  const handleFilesSelect = async (files: File[]) => {
    if (!files || files.length === 0) return;
    const remainingSlots = 10 - attachedFiles.length;
    if (remainingSlots <= 0) {
      toast.error("Maximum 10 files allowed");
      return;
    }
    const filesToAdd = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      toast.info(`Only ${remainingSlots} more files could be added (max 10)`);
    }

    const newItems: AttachedItem[] = [];
    for (const file of filesToAdd) {
      const isImg = file.type.startsWith('image/');
      let previewUrl = "";
      if (isImg) {
        try {
          previewUrl = await compressImage(file);
        } catch {
          previewUrl = await new Promise<string>((resolve) => {
            const r = new FileReader();
            r.onloadend = () => resolve(r.result as string);
            r.readAsDataURL(file);
          });
        }
      }
      newItems.push({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        preview: previewUrl,
        name: file.name,
        size: file.size,
        isImage: isImg
      });
    }

    setAttachedFiles(prev => [...prev, ...newItems]);
    toast.success(`${newItems.length} file${newItems.length > 1 ? 's' : ''} attached`);
  };

  const handleFileSelect = async (file: File) => {
    await handleFilesSelect([file]);
  };

  const removeAttachedFile = (id: string) => {
    setAttachedFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleEditMessage = (messageId: string, content: string, index: number) => {
    setEditingMessage({ id: messageId, content, index });
  };

  const handleSendEditedMessage = async (content: string) => {
    if (!user || !editingMessage || !currentChat) return;
    const editIndex = editingMessage.index;
    const messagesToDelete = messages.slice(editIndex + 1);
    for (const msg of messagesToDelete) {
      await deleteMessage(msg.id);
    }
    await updateMessage(editingMessage.id, content);
    setEditingMessage(null);
    setIsLoading(true);
    setIsAITyping(true);

    try {
      const aiMessage = await addMessage(currentChat.id, "", false);
      if (!aiMessage) return;
      const { data: session } = await supabase.auth.getSession();
      const authToken = session?.session?.access_token;

      const updatedMessages = messages.slice(0, editIndex + 1).map(msg => 
        msg.id === editingMessage.id ? { ...msg, content } : msg
      );
      const conversationHistory = updatedMessages.slice(-15).map(msg => ({
        role: msg.is_user ? 'user' : 'assistant',
        content: msg.content
      }));

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
        },
        body: JSON.stringify({
          message: content,
          model: selectedModel,
          mode: chatMode,
          companion: buildCompanionContext(content),
          conversationHistory
        })
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response body");

      let accumulatedContent = "";
      let buffer = "";
      setIsAITyping(false);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                accumulatedContent += parsed.content;
                updateMessageLocal(aiMessage.id, accumulatedContent);
              }
            } catch {}
          }
        }
      }
      if (accumulatedContent) {
        await updateMessage(aiMessage.id, accumulatedContent);
      }
    } catch (error) {
      console.error('Error with edited message:', error);
      toast.error("Failed to generate response");
    } finally {
      setIsLoading(false);
      setIsAITyping(false);
    }
  };

   const handleSendMessage = async (
    content: string, 
    overrideMode?: string, 
    skipUserMsg?: boolean,
    explicitChat?: any,
    explicitAttachedItems?: AttachedItem[]
  ) => {
    const filesToUse = explicitAttachedItems || attachedFiles;
    if (!content.trim() && filesToUse.length === 0) return;
    if (editingMessage) {
      await handleSendEditedMessage(content);
      return;
    }
    if (!user) return;

    // Madhyamik Chatroom mein hamesha 'madhyamik' mode locked rahega
    const isMadhyamikChat = currentChat?.title?.includes('Madhyamik 2027') || explicitChat?.title?.includes('Madhyamik 2027');
    const currentActiveMode = activeFeatureBot?.id || overrideMode || (isMadhyamikChat ? 'madhyamik' : chatMode);

    const gate = usageLimits.checkCanSend(currentActiveMode);
    if (!gate.allowed) {
      const modeLabels: Record<string, string> = { chat: 'Chat', study: 'Study', image: 'Image', code: 'Code' };
      setUnlockPopup({
        open: true,
        reason: gate.reason || 'daily',
        modeLabel: modeLabels[currentActiveMode] || currentActiveMode
      });
      return;
    }

        let chatToUse = explicitChat || currentChat;
    if (!chatToUse) {
      const chatTitle = content.length > 50 ? content.substring(0, 47) + "..." : content;
      chatToUse = await createChat(chatTitle);
      if (!chatToUse) return;
    }

    // 📚 Agar Madhyamik chat mein photos upload hui hain, toh format ke hisaab se display & AI prompt set karein
    let displayContent = content;
    let promptForAI = content;

    if (isMadhyamikChat && filesToUse.length > 0) {
      const formatLabels: Record<string, string> = {
        qa: "📝 Format: Short Q/A (2 & 3 Marks)",
        mcq: "🎯 Format: Only M.C.Q (1 Mark)",
        long: "📖 Format: Long Q/A (5 Marks)",
        both: "⚡ Format: Complete Exam Pack (MCQ + Short + Long)"
      };

     const formatInstructions: Record<string, string> = {
        qa: "Scan these chapter photos. Focus strictly on handwritten ticked/marked/bracketed sections (like topic 3). Generate MAXIMUM 5 Sure-Shot 2 & 3 Marks Short Questions with highest 80%+ probability in past 5 years WBBSE papers. DIRECT Q&A ONLY. Easy to memorize in 2-3 crisp bullet points with **bold keywords**. NO memory tricks, NO LaTeX.",
        mcq: "Scan these chapter photos. Focus strictly on handwritten ticked/marked sections. Generate MAXIMUM 5 HIGH-YIELD M.C.Q (1 Mark each): 4 Options (A, B, C, D) + Correct Option + 1-Line Reason. Clean text only, NO LaTeX.",
        long: "Scan these chapter photos. Focus strictly on handwritten ticked/marked sections. Generate MAXIMUM 3 SURE-SHOT LONG QUESTIONS (5 Marks / 3+2 Marks): Direct Headings and point-by-point easy-to-learn answers. Clean text only, NO LaTeX.",
        both: "Scan these chapter photos. Focus strictly on handwritten ticked/marked sections. Generate MAXIMUM 5 QUESTIONS TOTAL (2 MCQs + 2 Short Q/A + 1 Long Question). Pure high-yield essentials, easy to memorize. DIRECT Q&A ONLY, NO LaTeX."
      };

      const baseInstruction = formatInstructions[madhyamikFormat] || formatInstructions.qa;
      const userCustomNote = content.trim() ? `\nStudent Specific Query: "${content.trim()}"` : "";

            promptForAI = `${baseInstruction}${userCustomNote}`;
      displayContent = content.trim() ? `${content.trim()}\n(${formatLabels[madhyamikFormat]})` : formatLabels[madhyamikFormat];
    }

    // 🔍 QUESTION PAPER AUDITOR: Paper bhejne par "Theek hai ya nahi + Reasons" auto-trigger
    const isPaperAuditQuery = /\b(paper|question paper|mock test|model paper|test paper|kaisa hai|theek hai|sahi hai|marks aayenge|marks milenge|score kitna|abta|wbta)\b/i.test(content) ||
      (content.includes("Group A") || content.includes("Group B") || content.includes("विभाग") || content.includes("प्रश्न पत्र"));

    if (isPaperAuditQuery && (isMadhyamikChat || content.length > 80)) {
      promptForAI = `[EXAMINER AUDIT MODE: VERIFY QUESTION PAPER]
User Question Paper / Query:
"""
${content}
"""

Instructions:
1. Act as the WBBSE Chief Examiner & Senior Paper Auditor.
2. VERDICT: State clearly whether this paper is [🟢 THEEK HAI - HIGH YIELD] or [⚠️ PARTIALLY RELEVANT] or [🔴 TIME-WASTE].
3. REASON: Give exact proof of why it is good or bad (which questions match 10-year repeating board cycles, and which are obsolete/out-of-syllabus time-waste).
4. MARKS: Estimate realistic expected marks if student prepares this paper thoroughly.
5. TOP 3 PICKS: Solve the 3 best questions from this paper with simple 2-line scoring points and **bold keywords**.`;
    }

    if (!skipUserMsg) {
      // Map all attached files to message images array
      const messageImages = filesToUse.length > 0 ? filesToUse.map(f => ({
        url: f.preview || "",
        type: f.file?.type || 'image/jpeg',
        name: f.name
      })) : undefined;

      const userMessage = await addMessage(chatToUse.id, displayContent, true, messageImages);
      if (!userMessage) return;

      // ⚡ Send hote hi uploaded photos/PDFs ka preview turant hat jaye
      setAttachedFiles([]);

      userScrolledUpRef.current = false;
      forceScrollToBottom();

      // Check if user is in Normal mode and specialized intent is detected
      if (!activeFeatureBot && !overrideMode && chatMode === 'normal') {
        const suggested = detectSpecializedMode(content);
        if (suggested && suggested !== 'normal') {
          setPendingSwitch({
            targetMode: suggested,
            prompt: content,
            chatId: chatToUse.id
          });
          return;
        }
      }
    }

    // Clear any pending switch once generation proceeds
    setPendingSwitch(null);

    if (!activeFeatureBot && detectSubscriptionIntent(content)) {
      if (isPremium) {
        let savedPlanName = "Premium";
        try {
          const raw = localStorage.getItem("coreai_active_plan");
          if (raw) savedPlanName = JSON.parse(raw).name || "Premium";
        } catch {}
        await addMessage(
          chatToUse.id,
          `👑 You already have the **CoreAI ${savedPlanName} plan**.\n\nYour plan includes:\n\n• Unlimited chats and image generation\n• Priority response speed\n• Ad-free Premium access`,
          false
        );
        setTimeout(() => setShowSubscriptionPopup(true), 400);
      } else {
        await addMessage(
          chatToUse.id,
          `CoreAI offers **Plus**, **Pro**, and **Team** plans for high-speed, unlimited access. I’ve opened the plans page for you below.`,
          false
        );
        setTimeout(() => setShowSubscriptionPopup(true), 400);
      }
      return;
    }

    if (!activeFeatureBot && attachedFiles.length === 0) {
      const local = tryLocalReply(content, currentActiveMode);
      if (local) {
        await addMessage(chatToUse.id, local, false);
        return;
      }
    }

         // Strict Image Check: Only triggers when user explicitly asks for drawing/art, NOT on normal study/notes queries
    const isExplicitImagePrompt = /\b(photo\s+banao|image\s+banao|tasveer\s+banao|picture\s+banao|chitra\s+banao|generate\s+image|create\s+image)\b/i.test(content);
    const hasNegativeWord = /\b(mat|nahi|dont|don't|no|answer|notes|question|padhai)\b/i.test(content);
    const isImageRequest = !activeFeatureBot && !isMadhyamikChat && !hasNegativeWord && (currentActiveMode === 'photo' || isExplicitImagePrompt);

    if (isImageRequest && attachedFiles.length === 0) {
      setIsLoading(true);
      setIsAITyping(false);
      setIsGeneratingImage(true);

      const rawPrompt = content
        .replace(/^(image of|generate an image of|generate image of|create an image of|make an image of|draw|photo of|picture of|ek|ki|ka|banao|image banao|tasveer banao)\s*/i, '')
        .trim() || content.trim();

      // ChatGPT-style Auto-Prompt Expansion: Makes simple prompts look like 8K Masterpieces
      const enhancedPrompt = `${rawPrompt}, highly detailed, 8k resolution, ultra-realistic, photorealistic, cinematic lighting, shallow depth of field, sharp focus, masterpiece, professional photography, clean composition, no watermark, no text, no logo`;

      const seed = Math.floor(Math.random() * 10000000);
      const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1024&height=1024&model=flux-realism&nologo=true&enhance=true&seed=${seed}`;

      await addMessage(
        chatToUse.id,
        `Here is your generated image of "${rawPrompt}":`,
        false,
        [{ url: pollinationsUrl, type: 'image/png', name: 'generated-image.png' }]
      );

      setIsLoading(false);
      setIsGeneratingImage(false);
      recordUsage(currentActiveMode);
      usageLimits.recordSend(currentActiveMode);
      return;
    }

    if (!activeFeatureBot && attachedFiles.length === 0 && isCacheable(content, currentActiveMode)) {
      const cached = getCached(content, currentActiveMode, selectedModel);
      if (cached) {
        await addMessage(chatToUse.id, cached, false);
        return;
      }
    }

    recordUsage(currentActiveMode);
    usageLimits.recordSend(currentActiveMode);

    setIsLoading(true);
    setIsAITyping(true);

    try {
      const aiMessage = await addMessage(chatToUse.id, "", false);
      if (!aiMessage) return;
      const { data: session } = await supabase.auth.getSession();
      const authToken = session?.session?.access_token;

      let fileTextToSend: string | undefined;
      let fileNameToSend: string | undefined;

      // 📄 Multi-File & Multi-PDF (Up to 10) Clean Text Parser
      const nonImageFiles = filesToUse.filter(f => !f.isImage && f.file);
      if (nonImageFiles.length > 0) {
        const textParts: string[] = [];
        for (const item of nonImageFiles.slice(0, 10)) {
          if (!item.file) continue;
          try {
            if (item.file.type === 'application/pdf' || item.name.toLowerCase().endsWith('.pdf')) {
              // PDF Text Stream Extractor (Binary noise hatakar questions extract karega)
              const buffer = await item.file.arrayBuffer();
              const bytes = new Uint8Array(buffer);
              let binaryStr = "";
              const len = Math.min(bytes.length, 300000);
              for (let i = 0; i < len; i++) binaryStr += String.fromCharCode(bytes[i]);
              
              const tjMatches: string[] = [];
              const tjRegex = /\(([^()]{2,})\)\s*Tj/g;
              let match;
              while ((match = tjRegex.exec(binaryStr)) !== null) {
                const clean = match[1].replace(/\\([()\\])/g, '$1').trim();
                if (clean.length > 1 && !/^[\x00-\x1F\x7F]+$/.test(clean)) tjMatches.push(clean);
              }
              const extracted = tjMatches.length > 5 
                ? tjMatches.join(' ') 
                : (binaryStr.match(/[A-Za-z0-9\u0900-\u097F\s.,;:?!'"()-]{4,}/g) || []).slice(0, 200).join(' ');
              textParts.push(`=== [PDF: ${item.name}] ===\n${extracted.slice(0, 3000)}`);
            } else {
              const txt = await item.file.text();
              textParts.push(`=== [FILE: ${item.name}] ===\n${txt.slice(0, 3000)}`);
            }
          } catch (err) {
            console.warn('File read warning:', item.name, err);
          }
        }
        if (textParts.length > 0) {
          fileTextToSend = textParts.join('\n\n').slice(0, 12000);
          fileNameToSend = nonImageFiles.map(f => f.name).join(', ');
        }
      }

      const recentMessages = messages.slice(-15);
      const conversationHistory = recentMessages.map(msg => {
        const historyItem: any = {
          role: msg.is_user ? 'user' : 'assistant',
          content: msg.content
        };
        if (msg.images && msg.images.length > 0) {
          historyItem.images = msg.images;
        }
        return historyItem;
      });

      const lower = content.toLowerCase();
      const genKeywords = [
        'generate image', 'create image', 'make an image', 'make image', 'draw', 'generate a photo', 'create a photo',
        'photo banao', 'photo bana do', 'photo bana de', 'image banao', 'tasveer banao', 'tasvir banao', 'chitra banao',
        'फोटो', 'चित्र', 'तस्वीर', 'बनाओ', 'बनाइए', 'बनाना'
      ];
      const hasMediaWord = ['image','photo','picture','tasveer','tasvir','chitra','फोटो','चित्र','तस्वीर'].some(w => lower.includes(w));
      const hasMakeWord = ['generate','create','make','banao','bana do','bana de','banaye','बनाओ','बनाइए','बनाना'].some(w => lower.includes(w));
      const wantsImageGeneration = !activeFeatureBot && (currentActiveMode === 'photo' || (genKeywords.some(k => lower.includes(k)) || (hasMediaWord && hasMakeWord)));
      
      if (wantsImageGeneration) {
        setIsGeneratingImage(true);
        setImageGenerationPrompt(content);
      }

       const modelToUse = currentActiveMode === 'photo' ? 'google/gemini-2.5-flash-image-preview' : selectedModel;
            abortControllerRef.current = new AbortController();
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai`, {
        method: 'POST',
        signal: abortControllerRef.current.signal,
        headers: {
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          'Authorization': `Bearer ${authToken || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
        },

                body: JSON.stringify({
          message: promptForAI || content,
          model: modelToUse,
          mode: currentActiveMode,
          thinkMode: thinkModeActive,
          responseLength: responseLength, // ⚡ Ab real response length AI ko jayegi
          companion: buildCompanionContext(content),
         image: filesToUse.find(f => f.isImage)?.preview || null,
          images: filesToUse.filter(f => f.isImage).map(f => f.preview),
          fileText: fileTextToSend,
          fileName: fileNameToSend,
          conversationHistory
        })
      });
            if (!response.ok) {
        if (response.status === 402 || response.status === 503) {
           const isImg = !activeFeatureBot && !isMadhyamikChat && !hasNegativeWord && (currentActiveMode === 'photo' || isExplicitImagePrompt);
          if (isImg) {
            const rawPrompt = content.replace(/^(image of|generate an image of|generate image of|create an image of|make an image of|draw|photo of|picture of|ek|ki|ka|banao|image banao|tasveer banao)\s*/i, '').trim() || content.trim();
            const enhancedPrompt = `${rawPrompt}, highly detailed, 8k resolution, ultra-realistic, photorealistic, cinematic lighting, shallow depth of field, sharp focus, masterpiece, professional photography, clean composition, no watermark, no text, no logo`;
            const seed = Math.floor(Math.random() * 10000000);
            const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1024&height=1024&model=flux-realism&nologo=true&enhance=true&seed=${seed}`;
            await updateMessage(
              aiMessage.id,
              `Here is your generated image of "${rawPrompt}":`,
              [{ url: pollinationsUrl, type: 'image/png', name: 'generated-image.png' }]
            );
                    } else {
            // ⚡ 100% Free Live Fallback: Real AI Answer (Never dummy message)
            try {
              const res = await fetch("https://text.pollinations.ai/openai/chat/completions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  model: "openai-fast",
                  messages: [
                    { role: "system", content: "You are CoreAI, created by Prem Prasad. Provide direct, helpful, and concise answers." },
                    { role: "user", content: content.trim() }
                  ]
                })
              });
              if (res.ok) {
                const data = await res.json();
                const text = data?.choices?.[0]?.message?.content;
                if (text && text.trim().length > 0) {
                  await updateMessage(aiMessage.id, text.trim());
                  setIsLoading(false);
                  setIsAITyping(false);
                  setIsGeneratingImage(false);
                  return;
                }
              }
            } catch (_) {}

            // Secondary instant fallback via direct stream query
            try {
              const quickRes = await fetch(`https://text.pollinations.ai/${encodeURIComponent(content.trim())}`);
              if (quickRes.ok) {
                const quickText = await quickRes.text();
                if (quickText && quickText.trim().length > 0) {
                  await updateMessage(aiMessage.id, quickText.trim());
                  setIsLoading(false);
                  setIsAITyping(false);
                  setIsGeneratingImage(false);
                  return;
                }
              }
            } catch (_) {}

            // Fallback helpful guidance if network drop happens
            await updateMessage(aiMessage.id, "Aapka connection temporary slow lag raha hai. Kripya message dobara send karein.");
          }
          setIsLoading(false);
          setIsAITyping(false);
          setIsGeneratingImage(false);
          return;
        }
        
        if (response.status === 429) {
          toast.error("Too many requests. Please wait a moment.");
          await updateMessage(aiMessage.id, "⏳ Rate limit reached. Please wait a moment.");
          setIsLoading(false);
          setIsAITyping(false);
          setIsGeneratingImage(false);
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response body");

       let accumulatedContent = "";
      let receivedImages: any[] = [];
      let receivedSources: any[] = [];
      let buffer = "";
      let sawDone = false;
      setIsAITyping(false);

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          if (buffer.length > 0 && buffer.startsWith('data: ')) {
            const data = buffer.slice(6);
            if (data !== '[DONE]') {
              try {
                const parsed = JSON.parse(data);
                if (parsed.content) accumulatedContent += parsed.content;
                if (parsed.images) receivedImages = parsed.images;
                if (parsed.sources && Array.isArray(parsed.sources)) receivedSources = parsed.sources;
              } catch (e) {
                console.error('Error parsing remaining buffer:', e);
              }
            }
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              sawDone = true;
              continue;
            }
            try {
              const parsed = JSON.parse(data);
              if (parsed.sources && Array.isArray(parsed.sources)) {
                receivedSources = parsed.sources;
                updateMessageLocal(aiMessage.id, accumulatedContent, receivedImages.length > 0 ? receivedImages : undefined, receivedSources);
              }
              if (parsed.content) {
                accumulatedContent += parsed.content;
                updateMessageLocal(aiMessage.id, accumulatedContent, receivedImages.length > 0 ? receivedImages : undefined, receivedSources.length > 0 ? receivedSources : undefined);
              }
              if (parsed.images) {
                receivedImages = parsed.images;
                console.log('Received images in stream:', receivedImages);
              }
            } catch (e) {
              console.error('Error parsing streaming data:', e);
            }
          }
        }
      }

      console.log('Final stream state:', {
        contentLength: accumulatedContent.length,
        imagesCount: receivedImages.length,
        sourcesCount: receivedSources.length,
      });

      if (accumulatedContent || receivedImages.length > 0 || receivedSources.length > 0) {
        await updateMessage(
          aiMessage.id, 
          accumulatedContent, 
          receivedImages.length > 0 ? receivedImages : undefined,
          receivedSources.length > 0 ? receivedSources : undefined
        );
      }

      setAttachedFiles([]);

      if (!activeFeatureBot && attachedFiles.length === 0 && receivedImages.length === 0 && isCacheable(content, currentActiveMode)) {
        setCached(content, currentActiveMode, selectedModel, accumulatedContent);
      }

    } catch (error: any) {
      if (error?.name === 'AbortError') {
        console.log('Generation stopped by student.');
        return;
      }
      console.error('Error sending message:', error);
      toast.error("Failed to generate response");
    } finally {
      setIsLoading(false);
      setIsAITyping(false);
      setIsGeneratingImage(false);
    }
  };

  useEffect(() => {
    if (authLoading || !user || !activeFeatureBot || typeof window === 'undefined') return;
    if (sessionStorage.getItem('coreai_feature_bot_launch') !== activeFeatureBot.id) return;

    sessionStorage.removeItem('coreai_feature_bot_launch');
    const starterPrompt = sessionStorage.getItem('explore_prompt');
    sessionStorage.removeItem('explore_prompt');

    void (async () => {
      const botChat = await createChat(`${activeFeatureBot.name} Chat`);
      if (!botChat) return;
      featureBotChatRef.current = botChat;
            if (starterPrompt) {
        await handleSendMessage(starterPrompt, activeFeatureBot.id, false, botChat);
      }
    })();
  }, [authLoading, user?.id, activeFeatureBot?.id, createChat, handleSendMessage]);
    // 🔗 CHATGPT-STYLE SHARED CHAT URL DETECTOR & LOADER
 useEffect(() => {
    if (typeof window === 'undefined') return;

    void (async () => {
      const searchParams = new URLSearchParams(window.location.search);
      let shareParam = searchParams.get('share');
      if (!shareParam && window.location.hash.includes('share=')) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        shareParam = hashParams.get('share');
      }

      if (!shareParam) return;

      try {
        const raw = decodeURIComponent(shareParam);
        const decodedStr = decodeURIComponent(
          Array.prototype.map.call(atob(raw), (c: string) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
        );
        const parsed = JSON.parse(decodedStr);

        if (parsed && (parsed.q || parsed.a)) {
          const chatTitle = parsed.title || parsed.q?.slice(0, 30) || 'Shared Conversation';
          const newChat = await createChat(chatTitle);
          if (newChat) {
            if (parsed.q) {
              await addMessage(newChat.id, parsed.q, true);
            }
            if (parsed.a) {
              await addMessage(newChat.id, parsed.a, false);
            }
          }
          toast.success("Shared conversation opened! You can now continue chatting.");

          // URL ko clean karein bina page reload huye
          const cleanPath = window.location.pathname;
          window.history.replaceState({}, document.title, cleanPath);
        }
      } catch (err) {
        console.error("Failed to load shared conversation:", err);
        toast.error("Could not load shared conversation");
      }
    })();
  }, [createChat, addMessage]);

  // 📚 MADHYAMIK 2027 EXAM HUB AUTO-LAUNCH CONNECTION
  useEffect(() => {
    if (authLoading || !user || typeof window === 'undefined') return;
    const isMadhyamik = sessionStorage.getItem('coreai_madhyamik_active') === 'true';
    if (!isMadhyamik) return;

    sessionStorage.removeItem('coreai_madhyamik_active');
    const subject = sessionStorage.getItem('coreai_madhyamik_subject') || 'General';
    sessionStorage.removeItem('coreai_madhyamik_subject');
    const prompt = sessionStorage.getItem('explore_prompt') || `Madhyamik 2027 ${subject} Important Q/A`;
    sessionStorage.removeItem('explore_prompt');

    let rawImages: any[] = [];
    try {
      const stored = sessionStorage.getItem('coreai_madhyamik_images');
      if (stored) {
        rawImages = JSON.parse(stored);
        sessionStorage.removeItem('coreai_madhyamik_images');
      }
    } catch (e) {
      console.error("Madhyamik images parse error", e);
    }

        void (async () => {
      const examChat = await createChat(`📚 ${subject} - Madhyamik 2027`);
      if (!examChat) return;

      let attached: AttachedItem[] = [];
      if (rawImages.length > 0) {
        attached = rawImages.map((img: any, idx: number) => {
          const previewUrl = typeof img === 'string' ? img : (img?.preview || '');
          const fileName = typeof img === 'object' && img?.name ? img.name : `Chapter Page ${idx + 1}`;
          const fileType = typeof img === 'object' && img?.type ? img.type : 'image/jpeg';
          return {
            id: `madhyamik_img_${Date.now()}_${idx}`,
            file: new File([], fileName, { type: fileType }),
            preview: previewUrl,
            name: fileName,
            size: 1024,
            isImage: true,
          };
        });
        setAttachedFiles(attached);
      }

      toast.success(`📚 Madhyamik 2027: ${subject} Chapter Loaded! Scanning pages...`);

      // Seedhe 'attached' array bhej rahe hain taaki 0 second mein Vision AI ko images mil jayein
      setTimeout(() => {
        handleSendMessage(prompt, 'madhyamik', false, examChat, attached);
      }, 150);
    })();

  }, [authLoading, user?.id, createChat, handleSendMessage]);

  const handleSwitchModeAndExecute = async (targetMode: ModeType, prompt: string) => {

    setChatMode(targetMode);
    setPendingSwitch(null);
    toast.success(`Switched to ${targetMode.toUpperCase()} mode`);
    await handleSendMessage(prompt, targetMode, true);
  };

  const handleCancelSwitch = async (prompt: string) => {
    setPendingSwitch(null);
    await handleSendMessage(prompt, 'normal', true);
  };

  const handleExportChat = async (chatId: string, format: 'text' | 'pdf') => {
    try {
      const chat = chats.find(c => c.id === chatId);
      if (!chat) {
        toast.error("Chat not found");
        return;
      }
      const { data: chatMessages, error } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      if (!chatMessages || chatMessages.length === 0) {
        toast.error("No messages to export");
        return;
      }

      if (format === 'text') {
        exportChatAsText(chat.title, chatMessages);
        toast.success("Chat exported as text");
      } else {
        await exportChatAsPDF(chat.title, chatMessages);
        toast.success("Chat exported as PDF");
      }
    } catch (error) {
      console.error('Error exporting chat:', error);
      toast.error("Failed to export chat");
    }
  };
    // Agar auth load ho raha hai ya user logged in nahi hai toh Login/Signup dikhayein
  if (authLoading) return <PageSkeleton />;
  if (showAuth || !user) return <Auth onAuthSuccess={() => setShowAuth(false)} />;

  return (
    <div className={`flex h-[100dvh] w-full bg-background overflow-hidden overscroll-none ${isPremium ? 'premium-mode' : ''}`}>
      {/* Sidebar with slide transition */}
      <AnimatePresence mode="wait">
                   {!sidebarCollapsed && !isFocusMode && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
              onClick={() => setSidebarCollapsed(true)}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed md:static h-full w-[280px] z-50 md:z-auto shrink-0 bg-sidebar border-r border-sidebar-border/40 shadow-xl md:shadow-none"
            >
                        <ChatSidebar
                chats={chats}
                currentChat={currentChat}
                onSelectChat={(chat) => {
                  selectChat(chat);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setSidebarCollapsed(true);
                  }
                }}
                onNewChat={() => {
                  handleStartNewChat();
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setSidebarCollapsed(true);
                  }
                }}
                onSignOut={signOut}
                onOpenSettings={() => {
                  setShowSettings(true);
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setSidebarCollapsed(true);
                  }
                }}
                onDeleteChat={deleteChat}
                onExportChat={handleExportChat}
                user={user}
                onCollapse={() => setSidebarCollapsed(true)}
              />

            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 chat-layout-mobile relative">
        <div className="flex flex-col h-full relative">
          {showSettings ? (
            <div className="flex flex-col h-full bg-background">
              <div className="flex items-center justify-between p-4 border-b border-border/40">
                <h2 className="text-lg font-bold tracking-tight text-foreground">Settings</h2>
               <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSettings(false)}
                  className="h-8 w-8 p-0 rounded-full hover:bg-muted hover:rotate-90 hover:scale-105 active:scale-90 transition-all duration-200 cursor-pointer"
                  title="Close settings"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <ScrollArea className="flex-1 p-4 sm:p-6">
                <div className="max-w-5xl mx-auto">
                  <Settings user={user} />
                </div>
              </ScrollArea>
            </div>
          ) : (
            <>
              {/* Desktop Smart Tabs */}
              <div className="hidden md:block">
                <SmartChatTabs
                  openChats={openTabs}
                  activeChat={currentChat}
                  onSelectTab={selectChat}
                  onCloseTab={handleCloseTab}
                  onNewTab={handleStartNewChat}
                />
              </div>

              {/* Minimal Clean Header */}
              <header className="px-3 py-2 sm:px-4 sm:py-2.5 flex justify-between items-center shrink-0 gap-2 z-20 border-b border-border/30 backdrop-blur-md bg-background/80">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {sidebarCollapsed && (
                                       <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSidebarCollapsed(false)}
                      className="h-8 w-8 p-0 shrink-0 inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-all cursor-pointer"
                      title="Open sidebar"
                    >
                      <PanelLeft className="h-4 w-4" />
                    </motion.button>

                  )}
                  <div className="flex items-center gap-2 min-w-0">
                    <h1 className="text-sm font-semibold text-foreground truncate tracking-tight">
                      {currentChat ? currentChat.title : "CoreAI"}
                    </h1>
                    {activeFeatureBot && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-foreground shrink-0 animate-in fade-in duration-200">
                        <span>{activeFeatureBot.emoji}</span>
                        <span className="hidden xs:inline">{activeFeatureBot.name}</span>
                        <button
                          onClick={handleExitFeatureBot}
                          className="h-3.5 w-3.5 rounded-full hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer ml-0.5"
                          title="Exit to standard CoreAI"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isPremium && (
                    <button
                      onClick={() => setShowManageSubscription(true)}
                      className="h-6 px-2 rounded-full flex items-center gap-1.5 bg-gradient-to-r from-amber-500/15 to-purple-500/15 border border-amber-500/30 hover:opacity-90 transition-all"
                      title="CoreAI Premium"
                    >
                      <img src={premiumLogo} alt="Premium" width={14} height={14} className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-bold text-amber-500">PREMIUM</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <div className="hidden sm:block">
                    <MemoryControl chatId={currentChat?.id} />
                  </div>
                  <div className="hidden sm:block">
                    <ResponseLengthControl
                      value={responseLength === 'concise' ? 'short' : responseLength}
                      onChange={(value) => setResponseLength(value === 'short' ? 'concise' : value)}
                    />
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setIsFocusMode(prev => {
                        const next = !prev;
                        if (next) {
                          toast.success("Focus Mode enabled");
                        } else {
                          toast.info("Focus Mode disabled");
                        }
                        return next;
                      });
                    }}
                    className={`h-9 w-9 rounded-full hover:scale-105 active:scale-90 transition-all duration-200 cursor-pointer ${
                      isFocusMode
                        ? 'bg-primary/20 text-primary border border-primary/40 shadow-sm ring-2 ring-primary/30 ring-offset-1'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                    }`}
                    title={isFocusMode ? "Exit Focus Mode" : "Focus Mode"}
                  >
                    <Focus className={`h-4 w-5 transition-transform duration-300 ${isFocusMode ? 'scale-110' : ''}`} />
                  </Button>
<Button
  variant="ghost"
  size="icon"
                  onClick={handleStartNewChat}
  className="group h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 hover:scale-110 active:scale-90 transition-all duration-200 cursor-pointer"
  title="New Chat"
>
  <SquarePen className="h-5 w-5 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110 text-muted-foreground group-hover:text-primary" />
</Button>

                  {/* Mobile & Desktop Header Profile Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="h-8 w-8 rounded-full ring-1 ring-border/60 hover:ring-2 hover:ring-primary/40 active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 ml-1 focus:outline-none overflow-hidden"
                        title="Account & Profile"
                      >
                                                <Avatar className="h-full w-full">
                          <AvatarImage 
                            src={settings.profilePicture || user?.user_metadata?.avatar_url || user?.user_metadata?.picture} 
                            alt={settings.displayName || user?.user_metadata?.full_name || 'User'} 
                            className="object-cover"
                          />
                          <AvatarFallback className="bg-primary/15 text-primary font-bold text-xs">
                            {user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
                          </AvatarFallback>
                        </Avatar>
                      </button>

                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 mt-2 rounded-xl p-1.5 shadow-xl border border-border/50 bg-popover z-50">
                      <div className="px-2.5 py-2 border-b border-border/40 mb-1">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {settings.displayName || user?.user_metadata?.full_name || (user?.email ? user.email.split('@')[0] : 'My Account')}
                        </p>

                        <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
                      </div>
                      <DropdownMenuItem
                        onClick={() => setShowSettings(true)}
                        className="flex items-center gap-2.5 cursor-pointer rounded-lg text-xs py-2 font-medium hover:bg-muted"
                      >
                        <SettingsIcon className="w-4 h-4 text-muted-foreground" />
                        <span>Settings</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="my-1 bg-border/40" />
                      <DropdownMenuItem
  onSelect={(e) => e.preventDefault()}
  onClick={handleHeaderLogout}
  disabled={headerLogoutState !== 'idle'}
  className={cn(
    "flex items-center gap-2.5 cursor-pointer rounded-lg text-xs py-2 font-medium transition-all duration-300",
    headerLogoutState === 'idle' && "text-destructive hover:bg-destructive/10 focus:text-destructive focus:bg-destructive/10",
    headerLogoutState === 'loading' && "bg-orange-500 text-white hover:bg-orange-500 focus:bg-orange-500 cursor-not-allowed",
    headerLogoutState === 'success' && "bg-green-500 text-white hover:bg-green-500 focus:bg-green-500 cursor-default"
  )}
>
  {headerLogoutState === 'idle' && (
    <>
      <LogOut className="w-4 h-4" />
      <span>Log out</span>
    </>
  )}
  {headerLogoutState === 'loading' && (
    <div className="flex items-center gap-2">
      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
      <span className="animate-pulse">Logging out...</span>
    </div>
  )}
  {headerLogoutState === 'success' && (
    <div className="flex items-center gap-2">
      <Check className="w-4 h-4" />
      <span>Logged Out ✓</span>
    </div>
  )}
</DropdownMenuItem>

                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </header>

              {/* TTS Read-Aloud Header Player */}
              <ReadAloudHeaderPlayer />

          {/* ✋ Kinetic Cursor + 🎙️ Jarvis Live Speech HUD */}
                <KineticHUD 
    isActive={isKineticActive} 
    cursorPos={kineticCursorPos}
    isPinching={isKineticPinching}
    detectedGesture={kineticGesture}
    landmarks={kineticLandmarks}
    trackingStatus={kineticStatus}
    isCalibrated={isKineticCalibrated}
    activeScanStep={kineticActiveScanStep}
    scanStepProgress={kineticScanStepProgress}
    scanProgress={kineticScanProgress}
    isJarvisActive={isJarvisActive}
    liveTranscript={liveTranscript}
    onToggle={toggleKinetic} 
  />
              
              {/* Pinned Messages Bar */}
              <PinnedMessages 
                chatId={currentChat?.id}
                onUnpin={() => undefined}
                onScrollTo={scrollToMessage}
              />

              {/* Chat Search Dialog */}
              <ChatSearch
                messages={messages}
                onScrollToMessage={scrollToMessage}
                isOpen={showSearch}
                onClose={() => setShowSearch(false)}
              />

              {/* Chat Messages Container with Centered Lovable Max Width */}
              <div 
                ref={scrollAreaRef}
                onScroll={handleContainerScroll}
                className="flex-1 overflow-y-auto min-h-0 relative chat-scroll chat-messages-container overscroll-y-contain touch-pan-y"
              >
                <div className="min-h-full flex flex-col justify-between">
                  <PullToRefreshIndicator 
                    pulling={pulling} 
                    refreshing={refreshing} 
                    pullProgress={pullProgress}
                  />

                  <div className="w-full">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center p-3 sm:p-4 text-center my-auto min-h-[48vh] sm:min-h-[55vh]">
                        {activeFeatureBot ? (
                          <motion.div
                            key={activeFeatureBot.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`w-full max-w-md rounded-2xl border bg-gradient-to-br p-5 text-left shadow-sm ${activeFeatureBot.bgGlow} ${activeFeatureBot.borderColor}`}
                          >
                            <div className="mb-4 flex items-center gap-3">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background/80 text-2xl">
                                {activeFeatureBot.emoji}
                              </div>
                              <div className="min-w-0">
                                <h2 className="font-semibold text-foreground">{activeFeatureBot.name}</h2>
                                <p className={`text-xs ${activeFeatureBot.color}`}>{activeFeatureBot.tagline}</p>
                              </div>
                            </div>
                            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{activeFeatureBot.problemSolved}</p>
                            <div className="space-y-2">
                              {activeFeatureBot.starters.map((starter) => (
                                <Button
                                  key={starter}
                                  variant="outline"
                                  onClick={() => void handleSendMessage(starter, activeFeatureBot.id)}
                                  className="h-auto w-full justify-start whitespace-normal rounded-xl border-border/60 bg-background/70 px-3 py-2.5 text-left text-xs leading-relaxed"
                                >
                                  {starter}
                                </Button>
                              ))}
                            </div>
                          </motion.div>
                        ) : (
                          <AnimatePresence mode="wait">
                            {showQuickActions ? (
                              <motion.div
                                key="quick-actions"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                transition={{ duration: 0.25, ease: "easeOut" }}
                              >
                                <QuickActionCards onAction={handleSendMessage} onSkip={() => setShowQuickActions(false)} />
                              </motion.div>
                            ) : (
                              <motion.div
                                key="show-btn"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.2 }}
                              >
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setShowQuickActions(true)}
                                  className="text-xs font-medium rounded-full border-border/40 hover:bg-muted/50"
                                >
                                  Show quick actions
                                </Button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        )}
                      </div>
                    ) : (
                      <div className="max-w-3xl xl:max-w-4xl mx-auto w-full px-3 sm:px-4">
                        <VirtualizedChatMessages 
                          messages={messages}
                          chatId={currentChat?.id}
                          isAITyping={isAITyping}
                          isGeneratingImage={isGeneratingImage}
                          imagePrompt={imageGenerationPrompt}
                          onEditMessage={handleEditMessage}
                          onRegenerateResponse={handleRegenerateResponse}
                        />

                        {/* Interactive Mode Switch Suggestion Card */}
                        {pendingSwitch && (
                          <div className="py-2 w-full">
                            <ModeSwitchCard
                              targetMode={pendingSwitch.targetMode}
                              userPrompt={pendingSwitch.prompt}
                              onSwitch={handleSwitchModeAndExecute}
                              onCancel={handleCancelSwitch}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Input Area - Fixed at bottom */}
          {!showSettings && (
            <div className="chat-input-fixed glass-navbar border-t-0">
              {/* Quick Action Buttons - Desktop only */}
              {messages.length > 0 && (
                <div className="hidden md:flex justify-center py-2">
                  <QuickActionButtons
                    onRewrite={() => handleQuickAction('rewrite')}
                    onSummarize={() => handleQuickAction('summarize')}
                    onTranslate={() => handleQuickAction('translate')}
                    onImprove={() => handleQuickAction('improve')}
                    onRegenerate={() => handleQuickAction('regenerate')}
                    disabled={isLoading}
                    hasMessage={messages.some(m => !m.is_user)}
                  />
                </div>
              )}
              
              {/* Lovable-Style Multi-File Preview Strip (up to 10 files) */}
                            {attachedFiles.length > 0 && (
                <div className="px-3 sm:px-4 pt-2 pb-1">
                  {/* 📚 Har Baar Photo Upload Hone Par Dynamic Format Selector Bar */}
                  {currentChat?.title?.includes('Madhyamik 2027') && (
                    <div className="max-w-3xl xl:max-w-4xl mx-auto mb-2 flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
                      <span className="text-[11px] font-semibold text-emerald-400 shrink-0 flex items-center gap-1 mr-1">
                        🎯 Select Format:
                      </span>
                      {[
                        { id: 'qa', label: 'Short Q/A (2/3 Marks)', icon: '📝' },
                        { id: 'mcq', label: 'Only MCQ (1 Mark)', icon: '🎯' },
                        { id: 'long', label: 'Long Q/A (5 Marks)', icon: '📖' },
                        { id: 'both', label: 'Complete Set', icon: '⚡' },
                      ].map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setMadhyamikFormat(fmt.id as any)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-medium shrink-0 transition-all flex items-center gap-1.5 border active:scale-95 cursor-pointer ${
                            madhyamikFormat === fmt.id
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/60 shadow-[0_0_10px_rgba(16,185,129,0.25)] font-semibold"
                              : "bg-muted/50 text-muted-foreground border-border/40 hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          <span>{fmt.icon}</span>
                          <span>{fmt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="max-w-3xl xl:max-w-4xl mx-auto flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
                    {attachedFiles.map((item) => (
                      <div 
                        key={item.id} 
                        className="relative group shrink-0 flex items-center gap-2 bg-muted/80 backdrop-blur-xs border border-border/50 rounded-xl p-1.5 pr-2.5 max-w-[180px]"
                      >
                        {item.isImage && item.preview ? (
                          <img src={item.preview} alt={item.name} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                            FILE
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{item.name}</p>
                          <p className="text-[10px] text-muted-foreground">{(item.size / 1024).toFixed(0)} KB</p>
                        </div>
                        <button 
                          type="button"
                          onClick={() => removeAttachedFile(item.id)}
                          className="w-5 h-5 rounded-full bg-background/80 hover:bg-destructive hover:text-destructive-foreground flex items-center justify-center transition-colors text-muted-foreground shrink-0 cursor-pointer"
                          aria-label="Remove attachment"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {attachedFiles.length < 10 && (
                      <span className="text-[11px] text-muted-foreground shrink-0 pl-1 font-medium">
                        {attachedFiles.length}/10
                      </span>
                    )}
                  </div>
                </div>
              )}
              
              <div className="px-2 py-2 sm:py-3 sm:p-4">
                <div className="max-w-3xl xl:max-w-4xl mx-auto w-full">
                   {!isPremium && (
                    <p className="text-center text-xs text-muted-foreground pb-1 font-medium" aria-live="polite">
                      ⚡ {usageLimits.remaining}/{usageLimits.DAILY_CHAT_LIMIT} free chats left today
                    </p>
                  )}
                <ChatInput 
                    onSendMessage={handleSendMessage} 
                    disabled={isLoading} 
                    isGenerating={isLoading}
                    onStop={handleStopGeneration}
                    hasAttachments={attachedFiles.length > 0}
                    onFileSelect={handleFileSelect}
                    onFilesSelect={handleFilesSelect} 
                    onModeChange={setChatMode} 
                    currentMode={chatMode} 
                    editingMessage={editingMessage} 
                    onCancelEdit={() => setEditingMessage(null)} 
                    onTypingChange={setIsUserTyping}
                    isPremium={isPremium} 
                    onModelChange={setSelectedModel} 
                    isKineticActive={isKineticActive}
                    onToggleKinetic={toggleKinetic}
                    isJarvisActive={isJarvisActive}
                    onToggleJarvis={toggleJarvis}
                  />
                </div>
              </div>

              {/* Safe Crash-Proof Scroll To Bottom Button */}
              <ScrollToBottom
                scrollAreaRef={scrollAreaRef}
                hasNewMessage={hasNewMessage}
                onScrollToBottom={forceScrollToBottom}
              />
            </div>
          )}
        </div>
      </div>

      {/* Popups */}
      <SubscriptionPopup 
        open={showSubscriptionPopup}
        onOpenChange={setShowSubscriptionPopup}
        onUpgrade={() => setShowSubscriptionPopup(false)}
      />

      <ManageSubscriptionDialog 
        open={showManageSubscription}
        onOpenChange={setShowManageSubscription}
        onUpgradeClick={() => setShowSubscriptionPopup(true)}
      />

      <UnlockPopup
        open={unlockPopup.open}
        reason={unlockPopup.reason || 'daily'}
        modeLabel={unlockPopup.modeLabel}
        onOpenChange={(open) => setUnlockPopup(prev => ({ ...prev, open }))}
        onUpgrade={() => {
          setUnlockPopup({ open: false });
          setShowSubscriptionPopup(true);
        }}
      />
    </div>
  );
};

export default Index;
