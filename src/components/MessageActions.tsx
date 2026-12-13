import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Copy, 
  Check, 
  RotateCcw, 
  ThumbsUp, 
  ThumbsDown, 
  Volume2, 
  MoreHorizontal,
  Pin,
  Share2,
  Flag,
  Pencil,
  Link2,
  Sparkles,
  Printer
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ShareResultCard } from "@/components/ShareResultCard";
import { useTTSPlayer } from "@/hooks/useTTSPlayer";
import { cn } from "@/lib/utils";

interface MessageActionsProps {
  message: string;
  isUser: boolean;
  messageId?: string;
  chatId?: string;
  userPrompt?: string;
  question?: string;
  className?: string;
  onRegenerate?: () => void;
  onEdit?: () => void;
  onPin?: () => void;
  isPinned?: boolean;
}

export const MessageActions = ({
  message,
  isUser,
  messageId,
  chatId,
  userPrompt,
  question,
  className,
  onRegenerate,
  onEdit,
  onPin,
  isPinned
}: MessageActionsProps) => {
   const [copyState, setCopyState] = useState<"idle" | "loading" | "success">("idle");
  const [shareChatOpen, setShareChatOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [feedback, setFeedback] = useState<'good' | 'bad' | null>(null);

  // ChatGPT-style safe Unicode Base64 Share Link Generator
  const getShareUrl = () => {
    try {
      const payload = {
        title: currentQuestion ? currentQuestion.slice(0, 60) : "CoreAI Conversation",
        q: currentQuestion || "",
        a: message || "",
        t: Date.now()
      };
      const jsonStr = JSON.stringify(payload);
      const encoded = btoa(encodeURIComponent(jsonStr).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode(parseInt(p1, 16))));
      return `${window.location.origin}/?share=${encodeURIComponent(encoded)}`;
    } catch (e) {
      return window.location.href;
    }
  };

  const handleCopyShareLink = async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      toast.success("Share link copied! Anyone with this link can view this chat.");
      setTimeout(() => setShareCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy link");
    }
  };

  const handleWhatsAppShare = () => {
    const url = getShareUrl();
    const text = `Check out this conversation on CoreAI:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleNativeShare = async () => {
    const url = getShareUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: currentQuestion || "CoreAI Chat",
          text: "Check out this AI conversation on CoreAI:",
          url: url
        });
      } catch (err) {
        // User cancelled share
      }
    } else {
      handleCopyShareLink();
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);

  const { isActive, title, play, stop } = useTTSPlayer();
  const isThisPlaying = isActive && Boolean(messageId) && title === messageId;

  const handleRegenerateClick = () => {
    if (!onRegenerate || isSpinning) return;
    setIsSpinning(true);
    onRegenerate();
    setTimeout(() => setIsSpinning(false), 800);
  };
    // 🖨️ 1-Click Printable Revision Sheet (A4 PDF / Zero-Ink Hardcopy)
  const handlePrintRevisionSheet = () => {
    try {
      const title = currentQuestion ? currentQuestion.slice(0, 50) : "Madhyamik 2027 Revision Sheet";
      
      // Clean HTML conversion: preserve bold keywords & bullet points
      const formattedBody = message
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/^[\*\-]\s+(.*)$/gm, '<li>$1</li>')
        .replace(/\n\n/g, '<p></p>')
        .replace(/\n/g, '<br/>');

      const printHtml = `
<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <title>${title} - CoreAI Revision Sheet</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 15mm 15mm 15mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", "Mangal", sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #111;
      background: #fff;
      margin: 0;
      padding: 0;
    }
    .header { border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 14px; }
    .header-top { display: flex; justify-content: space-between; align-items: center; }
    .logo { font-size: 15pt; font-weight: 800; letter-spacing: -0.5px; }
    .badge { font-size: 8.5pt; font-weight: 700; border: 1.5px solid #000; padding: 2px 8px; border-radius: 4px; }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      font-size: 9pt;
      margin-top: 8px;
      background: #fafafa;
      padding: 6px 10px;
      border-radius: 4px;
      border: 1px solid #ddd;
    }
    .meta-line b { color: #000; }
    .tracker { display: flex; gap: 16px; font-size: 8.5pt; margin-top: 8px; font-weight: 600; }
    .box { display: inline-block; width: 11px; height: 11px; border: 1.5px solid #000; vertical-align: middle; margin-right: 4px; }
    .content { font-size: 10.5pt; margin-top: 10px; }
    .content strong { color: #000; font-weight: 700; text-decoration: underline dotted #444; }
    .content li { margin-bottom: 4px; }
    .footer {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      border-top: 1px solid #bbb;
      padding-top: 4px;
      display: flex;
      justify-content: space-between;
      font-size: 8pt;
      color: #555;
    }
    @media print { body { margin: 0; } .footer { position: fixed; bottom: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-top">
      <div class="logo">⚡ CoreAI • Madhyamik 2027 Revision Sheet</div>
      <div class="badge">A4 REVISION PRINT</div>
    </div>
    <div class="meta-grid">
      <div><b>Topic:</b> ${title}</div>
      <div><b>Date:</b> ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
      <div><b>Student Name:</b> ___________________________</div>
      <div><b>Target:</b> 80%+ WBBSE Marks</div>
    </div>
    <div class="tracker">
      <span><span class="box"></span> 1st Read</span>
      <span><span class="box"></span> Active Recall (Keywords)</span>
      <span><span class="box"></span> 100% Memorized</span>
    </div>
  </div>

  <div class="content">
    ${formattedBody}
  </div>

  <div class="footer">
    <span>Printed from CoreAI • WBBSE Class 10 High-Yield Revision Sheet</span>
    <span>₹0 Ink Waste • Screen-Free Offline Study</span>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(printHtml);
        printWindow.document.close();
      } else {
        toast.error("Please allow popups to open the print sheet");
      }
    } catch (err) {
      toast.error("Print sheet generate karne mein dikkat aayi");
    }
  };

  useEffect(() => {
    const loadFeedback = async () => {
      if (!messageId || isUser) return;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('message_feedback')
        .select('feedback_type')
        .eq('message_id', messageId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (data) {
        setFeedback(data.feedback_type as 'good' | 'bad');
      }
    };
    loadFeedback();
  }, [messageId, isUser]);

  const handleCopy = async () => {
    if (copyState !== "idle") return;
    setCopyState("loading");
    try {
      await Promise.all([
        navigator.clipboard.writeText(message),
        new Promise(r => setTimeout(r, 400))
      ]);
      setCopyState("success");
      toast.success('Message copied to clipboard! ✓');
      setTimeout(() => setCopyState("idle"), 1400);
    } catch (err) {
      setCopyState("idle");
      toast.error('Failed to copy');
    }
  };

  const handleFeedback = async (type: 'good' | 'bad') => {
    if (!messageId || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please sign in to give feedback');
        return;
      }

      if (feedback === type) {
        await supabase
          .from('message_feedback')
          .delete()
          .eq('message_id', messageId)
          .eq('user_id', user.id);
        setFeedback(null);
        toast.success('Feedback removed');
      } else {
        await supabase
          .from('message_feedback')
          .upsert({
            message_id: messageId,
            user_id: user.id,
            feedback_type: type
          });
        setFeedback(type);
        toast.success(type === 'good' ? 'Thanks for feedback! 👍' : 'Feedback recorded');
      }
    } catch (error) {
      toast.error('Failed to submit feedback');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReadAloud = () => {
    if (isThisPlaying) {
      stop();
    } else {
      play(message, { title: messageId || "Read aloud" });
    }
  };

  const handlePin = async () => {
    if (!messageId || !chatId) return;
    try {
      const db = supabase as any;
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please sign in to pin messages');
        return;
      }

      if (isPinned) {
        await db
          .from('pinned_messages')
          .delete()
          .eq('message_id', messageId)
          .eq('user_id', user.id);
        toast.success('Message unpinned');
      } else {
        await db
          .from('pinned_messages')
          .insert({
            message_id: messageId,
            chat_id: chatId,
            user_id: user.id
          });
        toast.success('Message pinned');
      }
      onPin?.();
    } catch (error) {
      toast.error('Failed to update pin');
    }
  };

 const handleShare = () => {
    setShareChatOpen(true);
  };

  const handleReport = () => {
    toast.info('Thank you for reporting. We will review this response.');
  };

  const currentQuestion = question || userPrompt || "";

  return (
    <div className={cn("flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity", className)}>
      {/* 3-Stage Animated Copy Button */}
      <button
        onClick={handleCopy}
        disabled={copyState !== "idle"}
        className={cn(
          "h-7 px-2 rounded-lg flex items-center gap-1.5 text-xs font-medium transition-all duration-200 cursor-pointer select-none",
          copyState === "idle" && "text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-95",
          copyState === "loading" && "text-primary bg-primary/10 scale-95",
          copyState === "success" && "text-emerald-500 bg-emerald-500/10 scale-105 shadow-xs"
        )}
        title={copyState === "success" ? "Copied!" : "Copy response"}
      >
        {copyState === "idle" && (
          <>
            <Copy className="h-3.5 w-3.5 transition-transform" />
            <span className="hidden sm:inline">Copy</span>
          </>
        )}
        {copyState === "loading" && (
          <>
            <span className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            <span className="hidden sm:inline">Copying...</span>
          </>
        )}
        {copyState === "success" && (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-500 stroke-[2.5]" />
            <span className="font-semibold text-emerald-500">Copied! ✓</span>
          </>
        )}
      </button>
            {/* Direct Share Chat Button (ChatGPT Style) */}
      {!isUser && (
        <button
          onClick={() => setShareChatOpen(true)}
          className="h-7 px-2 rounded-lg flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-95 transition-all cursor-pointer select-none"
          title="Share chat link"
        >
          <Share2 className="h-3.5 w-3.5 text-primary" />
          <span className="hidden sm:inline">Share</span>
        </button>
      )}

      {/* 🖨️ 1-Click Printable Revision Sheet Button */}
      {!isUser && (
        <button
          onClick={handlePrintRevisionSheet}
          className="h-7 px-2 rounded-lg flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-95 transition-all cursor-pointer select-none"
          title="Print Revision Sheet (A4 PDF)"
        >
          <Printer className="h-3.5 w-3.5 text-indigo-500" />
          <span className="hidden sm:inline">Print A4</span>
        </button>
      )}

      {/* Feedback Buttons */}

      {!isUser && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleFeedback('good')}
            disabled={isSubmitting}
            className={cn(
              "h-7 w-7 p-0 rounded-full active:scale-95 transition-all",
              feedback === 'good' 
                ? 'text-primary bg-primary/10 hover:bg-primary/20' 
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
            )}
            title="Good response"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleFeedback('bad')}
            disabled={isSubmitting}
            className={cn(
              "h-7 w-7 p-0 rounded-full active:scale-95 transition-all",
              feedback === 'bad' 
                ? 'text-destructive bg-destructive/10 hover:bg-destructive/20' 
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
            )}
            title="Bad response"
          >
            <ThumbsDown className="h-3.5 w-3.5" />
          </Button>
        </>
      )}

      {/* Regenerate Button with 360 Spin */}
      {!isUser && onRegenerate && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRegenerateClick}
          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-90 transition-all"
          title="Regenerate response"
        >
          <RotateCcw className={cn("h-3.5 w-3.5 transition-transform duration-700 ease-out", isSpinning && "rotate-[360deg] text-primary")} />
        </Button>
      )}

      {/* More Options Menu */}
      {!isUser && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-95 transition-all"
              title="More options"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 rounded-2xl border border-border shadow-xl p-1.5">
            <DropdownMenuItem onClick={handleReadAloud} className="gap-2.5 cursor-pointer rounded-xl text-xs sm:text-sm">
              {isThisPlaying ? (
                <span className="flex items-center gap-0.5 text-emerald-500">
                  <span className="w-1 h-3.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-3.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-3.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              {isThisPlaying ? 'Stop reading' : 'Read aloud'}
            </DropdownMenuItem>
            {chatId && messageId && (
              <DropdownMenuItem onClick={handlePin} className="gap-2.5 cursor-pointer rounded-xl text-xs sm:text-sm">
                <Pin className="h-4 w-4" />
                {isPinned ? 'Unpin message' : 'Pin message'}
              </DropdownMenuItem>
            )}
      
                        {/* 3-Dot Menu: Card Option */}
            <DropdownMenuItem onClick={() => setShareCardOpen(true)} className="gap-2.5 cursor-pointer rounded-xl text-xs sm:text-sm">
              <Sparkles className="h-4 w-4 text-primary" />
              Card
            </DropdownMenuItem>

            {/* 3-Dot Menu: Print A4 Revision Sheet */}
            <DropdownMenuItem onClick={handlePrintRevisionSheet} className="gap-2.5 cursor-pointer rounded-xl text-xs sm:text-sm">
              <Printer className="h-4 w-4 text-indigo-500" />
              Print Revision Sheet (A4 PDF)
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1" />
            
            <DropdownMenuItem onClick={handleReport} className="gap-2.5 cursor-pointer rounded-xl text-xs sm:text-sm text-destructive focus:text-destructive">
              <Flag className="h-4 w-4" />
              Report message
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Edit Button (User Message Only) */}
      {isUser && onEdit && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onEdit}
          className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70 active:scale-95 transition-all"
          title="Edit message"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      )}

      {/* Visual Result Card Modal */}
      {!isUser && (
        <ShareResultCard
          open={shareCardOpen}
          onOpenChange={setShareCardOpen}
          question={currentQuestion}
          answer={message}
        />
      )}

      {/* ChatGPT-Style Share Link Dialog */}
      {!isUser && (
        <Dialog open={shareChatOpen} onOpenChange={setShareChatOpen}>
          <DialogContent className="sm:max-w-md bg-card border-border/60 backdrop-blur-xl p-5 rounded-2xl shadow-2xl">
            <DialogHeader className="space-y-1.5 text-left">
              <div className="flex items-center gap-2 text-primary">
                <Share2 className="h-5 w-5" />
                <DialogTitle className="text-base sm:text-lg font-bold">Share link to Chat</DialogTitle>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                Anyone with this link will be able to view and continue this conversation on CoreAI.
              </DialogDescription>
            </DialogHeader>

            {/* Chat Preview snippet */}
            <div className="my-2 p-3 rounded-xl bg-muted/40 border border-border/40 text-xs space-y-1">
              <p className="font-semibold text-foreground truncate">
                {currentQuestion || "CoreAI Conversation"}
              </p>
              <p className="text-muted-foreground line-clamp-2 leading-relaxed">
                {message}
              </p>
            </div>

            {/* Link box & Copy */}
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 px-3 py-2 rounded-xl bg-background/80 border border-border/60 text-xs text-muted-foreground truncate font-mono select-all">
                {getShareUrl()}
              </div>
              <Button
                size="sm"
                onClick={handleCopyShareLink}
                className="h-9 px-3.5 rounded-xl font-medium shrink-0"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1 text-emerald-400 stroke-[2.5]" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    Copy Link
                  </>
                )}
              </Button>
            </div>

            {/* Social Quick Share options */}
            <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-border/30">
              <Button
                variant="outline"
                size="sm"
                onClick={handleWhatsAppShare}
                className="h-9 rounded-xl text-xs gap-1.5 hover:bg-emerald-500/10 hover:text-emerald-500 hover:border-emerald-500/30"
              >
                <span>💬</span> WhatsApp
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNativeShare}
                className="h-9 rounded-xl text-xs gap-1.5 hover:bg-primary/10 hover:text-primary hover:border-primary/30"
              >
                <Share2 className="h-3.5 w-3.5" /> More Options
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      
    </div>
  );
};
