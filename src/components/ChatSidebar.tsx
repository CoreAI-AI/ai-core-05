import { useState, useMemo, useRef, useEffect } from "react";
import { 
  Search, MessageSquare, Settings, Trash2, MoreVertical, FileText, FileDown, 
  PanelLeftClose, Pin, PinOff, Plus, ChevronDown, ChevronUp,
  Sparkles, StickyNote, Globe, X, LogOut, ChevronsUpDown, Mail, Check,
  GraduationCap
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSettings } from "@/hooks/useSettings";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Chat } from "@/hooks/useChats";
import { User } from "@supabase/supabase-js";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import coreaiLogo from '@/assets/coreai-logo.png';
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatSidebarProps {
  chats: Chat[];
  currentChat?: Chat | null;
  onSelectChat: (chat: Chat) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onExportChat: (chatId: string, format: 'text' | 'pdf') => void;
  onCollapse?: () => void;
  onOpenSettings: () => void;
  user?: User | null;
  onSignOut: () => void;
  onSelectFeature?: (feature: any) => void;
}

export const ChatSidebar = ({
  chats,
  currentChat,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onExportChat,
  onCollapse,
  onOpenSettings,
  user,
  onSignOut,
  onSelectFeature,
}: ChatSidebarProps) => {
  const { settings } = useSettings(user?.id);
  const avatarSrc = settings.profilePicture || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const userDisplayName = settings.displayName || user?.user_metadata?.full_name || (user?.email ? user.email.split('@')[0] : 'Guest User');
  onNewChat,
  onDeleteChat,
  onExportChat,
  onCollapse,
  onOpenSettings,
  user,
  onSignOut
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
    const [logoutState, setLogoutState] = useState<'idle' | 'loading' | 'success'>('idle');

  // Help & Support bulletproof handler (Copies email + opens mail app)
  const handleSupportClick = () => {
    try {
      navigator.clipboard.writeText('coreai.support.india@gmail.com');
      toast.success("Support email copied!", {
        description: "coreai.support.india@gmail.com",
      });
    } catch {
      // fallback
    }
    window.location.href = 'mailto:coreai.support.india@gmail.com?subject=CoreAI%20Help%20Request';
  };

  // Signature Orange-to-Green animated logout
  const handleAnimatedLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (logoutState !== 'idle') return;
    setLogoutState('loading');
    await new Promise((resolve) => setTimeout(resolve, 1100));
    try {
      setLogoutState('success');
      await new Promise((resolve) => setTimeout(resolve, 800));
      await onSignOut();
    } catch {
      setLogoutState('idle');
    }
  };

  const handleSelectWithAutoClose = (chat: Chat) => {
    onSelectChat(chat);
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) {
      onCollapse();
    }
  };

  const handleAction = (action: 'newChat' | 'settings') => {
    if (action === 'newChat') onNewChat();
    if (action === 'settings') onOpenSettings();
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) {
      onCollapse();
    }
  };

  // Keyboard shortcut Ctrl/Cmd + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const [pinnedChatIds, setPinnedChatIds] = useState<string[]>(() => {
    if (!user) return [];
    try {
      const saved = localStorage.getItem(`pinned_chats_${user.id}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const togglePin = (chatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    setPinnedChatIds(prev => {
      const next = prev.includes(chatId) ? prev.filter(id => id !== chatId) : [...prev, chatId];
      localStorage.setItem(`pinned_chats_${user.id}`, JSON.stringify(next));
      return next;
    });
  };

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    return chats.filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [chats, searchQuery]);

  const pinnedList = useMemo(() => {
    return filteredChats.filter(c => pinnedChatIds.includes(c.id));
  }, [filteredChats, pinnedChatIds]);

  const regularList = useMemo(() => {
    return filteredChats.filter(c => !pinnedChatIds.includes(c.id));
  }, [filteredChats, pinnedChatIds]);

  const ChatItem = ({ chat, isPinned }: { chat: Chat; isPinned: boolean }) => (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -8 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "flex items-center group rounded-xl transition-all duration-150 px-1 py-0.5",
        currentChat?.id === chat.id 
          ? "bg-muted font-medium text-foreground" 
          : "hover:bg-muted/50 text-muted-foreground hover:text-foreground"
      )}
    >
      <Button
        variant="ghost"
        className="flex-1 justify-start text-sm truncate h-10 px-2.5 hover:bg-transparent shadow-none transition-colors duration-150 font-normal group-hover:font-medium"
        onClick={() => handleSelectWithAutoClose(chat)}
      >
        {isPinned && <Pin className="w-4 h-4 mr-2 text-foreground shrink-0" />}
        <span className="truncate tracking-normal">{chat.title}</span>
      </Button>
      
      <div className="opacity-0 group-hover:opacity-100 flex items-center pr-1 transition-opacity">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground rounded-full cursor-pointer hover:scale-105 active:scale-95 transition-transform"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 rounded-2xl border border-border/60 shadow-xl p-1.5 backdrop-blur-xl">
            <DropdownMenuItem onClick={(e) => togglePin(chat.id, e)} className="cursor-pointer rounded-xl text-xs sm:text-sm">
              {isPinned ? (
                <>
                  <PinOff className="w-4 h-4 mr-2" />
                  Unpin chat
                </>
              ) : (
                <>
                  <Pin className="w-4 h-4 mr-2" />
                  Pin chat
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuItem onClick={() => onExportChat(chat.id, 'text')} className="cursor-pointer rounded-xl text-xs sm:text-sm">
              <FileText className="w-4 h-4 mr-2" />
              Export as Text
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onExportChat(chat.id, 'pdf')} className="cursor-pointer rounded-xl text-xs sm:text-sm">
              <FileDown className="w-4 h-4 mr-2" />
              Export as PDF
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1" />
            <DropdownMenuItem 
              onClick={(e) => {
                e.stopPropagation();
                onDeleteChat(chat.id);
              }}
              className="text-destructive focus:text-destructive cursor-pointer rounded-xl text-xs sm:text-sm"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.div>
  );

  return (
    <div className="w-full h-full bg-sidebar border-r border-sidebar-border/40 flex flex-col select-none">
      {/* Top Header */}
      <div className="p-3.5 border-b border-sidebar-border/30">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <motion.img 
              whileHover={{ rotate: 15, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 300 }}
              src={coreaiLogo} 
              alt="CoreAI" 
              className="w-7 h-7 rounded-full ring-1 ring-border/40 cursor-pointer" 
            />
            <span className="font-semibold text-lg text-sidebar-foreground tracking-tight">CoreAI</span>
          </div>
          
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {onCollapse && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={onCollapse}
                className="h-8 w-8 rounded-full flex items-center justify-center text-sidebar-foreground hover:bg-sidebar-accent cursor-pointer transition-colors"
              >
                <PanelLeftClose className="h-4 w-4" />
              </motion.button>
            )}
          </div>
        </div>
        
        {/* Sleek Search chats */}
        <div className="relative flex items-center group">
          <Search className="absolute left-3 w-4 h-4 text-muted-foreground group-focus-within:text-foreground transition-colors pointer-events-none" />
          <Input 
            ref={searchInputRef}
            placeholder="Search chats..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-14 h-10 bg-muted/40 hover:bg-muted/70 focus:bg-background border border-border/40 focus:border-foreground/30 text-sm text-sidebar-foreground placeholder:text-muted-foreground/80 rounded-xl transition-all shadow-none focus-visible:ring-0 font-normal" 
          />
                 
          {searchQuery ? (
            <motion.button
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
            </motion.button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 text-[9px] font-mono text-muted-foreground/70 bg-muted/60 px-1.5 py-0.5 rounded border border-border/40">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      {/* Gradient New Chat Button */}
      <div className="p-3 border-b border-sidebar-border/30">
        <Button
          onClick={() => handleAction('newChat')}
          className="group w-full h-11 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white font-medium rounded-xl shadow-sm hover:shadow-[0_0_24px_-3px_rgba(79,70,229,0.6)] hover:scale-[1.02] active:scale-95 transition-all duration-200 text-sm md:text-base flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.2] transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110" />
          New Chat
        </Button>
      </div>

            {/* Navigation */}
      <div className="p-2 border-b border-sidebar-border/30">
        <nav className="space-y-1">
          {/* 📚 Madhyamik 2027 Dedicated Exam Hub */}
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between h-9 text-sm text-sidebar-foreground hover:bg-emerald-500/10 hover:text-emerald-400 rounded-xl group transition-all duration-150 font-medium cursor-pointer border border-emerald-500/20 bg-emerald-500/5 mb-1"
            onClick={() => {
              navigate('/madhyamik');
              if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) onCollapse();
            }}
          >
            <div className="flex items-center min-w-0">
              <GraduationCap className="w-4 h-4 mr-2.5 text-emerald-400 group-hover:scale-110 transition-transform duration-200 shrink-0" />
              <span className="truncate">Madhyamik 2027</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold shrink-0 ml-1.5">
              Special
            </span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start h-9 text-sm text-sidebar-foreground hover:bg-muted/60 rounded-xl group transition-all duration-150 font-normal hover:font-medium cursor-pointer"
            onClick={() => {
              navigate('/explore');
              if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) onCollapse();
            }}
          >
            <Sparkles className="w-4 h-4 mr-2.5 text-indigo-400 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-200" />
            <span className="truncate">CoreAI Explorer</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start h-9 text-sm text-sidebar-foreground hover:bg-muted/60 rounded-xl group transition-all duration-150 font-normal hover:font-medium cursor-pointer"
            onClick={() => {
              navigate('/notes');
              if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) onCollapse();
            }}
          >
            <StickyNote className="w-4 h-4 mr-2.5 text-amber-400 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-200" />
            <span className="truncate">Notes & Canvas</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start h-9 text-sm text-sidebar-foreground hover:bg-muted/60 active:scale-[0.98] rounded-xl group transition-all duration-150 font-normal hover:font-medium cursor-pointer"
            onClick={() => {
              onNewChat();
              if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) onCollapse();
            }}
          >
            <Globe className="w-4 h-4 mr-2.5 text-cyan-400 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-200" />
            <span className="truncate">Deep Research</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start h-9 text-sm text-sidebar-foreground hover:bg-muted/60 active:scale-[0.98] rounded-xl group transition-all duration-150 font-normal hover:font-medium cursor-pointer"
            onClick={() => {
              onOpenSettings();
              if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) onCollapse();
            }}
          >
            <Settings className="w-4 h-4 mr-2.5 text-muted-foreground group-hover:scale-110 group-hover:rotate-45 transition-transform duration-200" />
            <span className="truncate">Settings</span>
          </Button>
        </nav>
      </div>

      {/* History Section */}
      <div className="flex-1 overflow-y-auto p-2 no-scrollbar">
        <div className="px-2.5 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          History
        </div>
        
        <div className="space-y-0.5 mt-1">
          <AnimatePresence initial={false}>
            {pinnedList.map(chat => (
              <ChatItem key={chat.id} chat={chat} isPinned={true} />
            ))}
            {regularList.map(chat => (
              <ChatItem key={chat.id} chat={chat} isPinned={false} />
            ))}
          </AnimatePresence>

          {chats.length === 0 && (
            <div className="text-center py-6 text-xs text-muted-foreground">
              No chats yet
            </div>
          )}
        </div>
      </div>

          {/* ChatGPT / Claude Style Profile Button */}
      <div className="p-2.5 border-t border-border/40 bg-sidebar/80 backdrop-blur-md">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-muted/70 active:scale-[0.98] transition-all duration-200 group cursor-pointer text-left focus:outline-none border border-transparent hover:border-border/50"
            >
                            {/* Avatar with Custom Photo & Google Support */}
              <Avatar className="h-9 w-9 rounded-full ring-1 ring-border/60 shadow-sm shrink-0">
                <AvatarImage 
                  src={avatarSrc} 
                  alt={userDisplayName} 
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                  {user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>

              {/* User Name & Free Tier Badge */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-[13px] font-semibold text-foreground truncate leading-tight">
                    {userDisplayName}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    Free
                  </span>
                  <p className="text-[11px] text-muted-foreground truncate leading-tight">
                    {user?.email || 'coreai.user'}
                  </p>
                </div>
              </div>

              {/* ChatGPT-style Chevrons */}
              <ChevronsUpDown className="w-4 h-4 text-muted-foreground/70 group-hover:text-foreground shrink-0 transition-colors" />
            </button>
          </DropdownMenuTrigger>

          {/* ChatGPT / Claude Style Dropdown Popover */}
          <DropdownMenuContent 
            align="start" 
            side="top" 
            className="w-64 mb-2 rounded-2xl p-2 shadow-2xl border border-border/60 bg-popover/95 backdrop-blur-xl z-50 animate-in fade-in-50 zoom-in-95"
          >
            {/* Header Identity Card */}
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/40 mb-1.5 border border-border/30">
              <Avatar className="h-10 w-10 rounded-full ring-1 ring-border shrink-0">
                <AvatarImage 
                  src={avatarSrc} 
                  alt={userDisplayName} 
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary/15 text-primary font-bold text-sm">
                  {user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground truncate">
                  {userDisplayName}
                </p>

                <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
                <span className="inline-block mt-1 text-[10px] font-medium text-primary">CoreAI Lifetime Free</span>
              </div>
            </div>

            <DropdownMenuItem
              onClick={() => {
                onOpenSettings();
                if (typeof window !== 'undefined' && window.innerWidth < 1024 && onCollapse) onCollapse();
              }}
              className="flex items-center gap-2.5 cursor-pointer rounded-xl text-xs py-2.5 px-2.5 font-medium hover:bg-muted transition-colors"
            >
              <Settings className="w-4 h-4 text-muted-foreground" />
              <span>Settings & Preferences</span>
            </DropdownMenuItem>

            {/* 1. Bulletproof Help & Support */}
            <DropdownMenuItem
              onClick={handleSupportClick}
              className="flex items-center gap-2.5 cursor-pointer rounded-xl text-xs py-2.5 px-2.5 font-medium hover:bg-muted transition-colors"
            >
              <Mail className="w-4 h-4 text-muted-foreground" />
              <span>Help & Support</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1.5 bg-border/40" />

            {/* 2. Signature Orange -> Green Animated Logout */}
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              onClick={handleAnimatedLogout}
              disabled={logoutState !== 'idle'}
              className={cn(
                "flex items-center gap-2.5 cursor-pointer rounded-xl text-xs py-2.5 px-2.5 font-semibold transition-all duration-300",
                logoutState === 'idle' && "text-destructive hover:bg-destructive/10 focus:text-destructive focus:bg-destructive/10",
                logoutState === 'loading' && "bg-orange-500 text-white hover:bg-orange-500 focus:bg-orange-500 cursor-not-allowed",
                logoutState === 'success' && "bg-green-500 text-white hover:bg-green-500 focus:bg-green-500 cursor-default"
              )}
            >
              {logoutState === 'idle' && (
                <>
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </>
              )}
              {logoutState === 'loading' && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span className="animate-pulse">Logging out...</span>
                </div>
              )}
              {logoutState === 'success' && (
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Logged Out ✓</span>
                </div>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default ChatSidebar;
