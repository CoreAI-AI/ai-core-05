import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Bot } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FEATURE_BOTS, FeatureBot } from "@/lib/featureBots";

const Explore = () => {
  const navigate = useNavigate();

  const handleLaunchBot = (bot: FeatureBot, starterQuery?: string) => {
    sessionStorage.setItem("coreai_active_feature_bot", bot.id);
    sessionStorage.setItem("coreai_feature_bot_launch", bot.id);
    if (starterQuery) {
      sessionStorage.setItem("explore_prompt", starterQuery);
    } else {
      sessionStorage.removeItem("explore_prompt");
    }
    navigate(`/?bot=${bot.id}`);
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      {/* Minimal Top Header - No Promotional Badges */}
      <div className="glass-navbar safe-area-top px-4 py-2.5 flex items-center justify-between border-b border-border/40 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="h-9 w-9 rounded-xl hover:bg-muted/70 cursor-pointer"
            title="Back to Chat"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="text-sm font-bold tracking-tight text-foreground">
            CoreAI Explorer
          </span>
        </div>
      </div>

      {/* 8 Feature Chatbots Grid - Immediate Direct Cards, Zero Extra Title */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 scrollbar-hide">
        <div className="max-w-5xl mx-auto pb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURE_BOTS.map((bot, index) => (
              <motion.div
                key={bot.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.2 }}
                className={`relative group rounded-2xl p-4 sm:p-5 bg-gradient-to-br ${bot.bgGlow} border ${bot.borderColor} transition-all duration-300 shadow-sm hover:shadow-md flex flex-col justify-between`}
              >
                <div>
                  {/* Top Bar of Card */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-background/80 backdrop-blur-xs border border-border/60 flex items-center justify-center text-2xl shadow-xs group-hover:scale-105 transition-transform">
                        {bot.emoji}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-foreground leading-tight">{bot.name}</h3>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-background/60 border border-border/40 text-muted-foreground">
                            {bot.hindiName}
                          </span>
                        </div>
                        <p className={`text-xs font-semibold ${bot.color} mt-0.5`}>{bot.tagline}</p>
                      </div>
                    </div>
                  </div>

                  {/* Problem Solved */}
                  <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                    {bot.problemSolved}
                  </p>

                  {/* Quick Clickable Starters */}
                  <div className="space-y-1.5 mb-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                      Quick Starters:
                    </p>
                    {bot.starters.map((starter, sIdx) => (
                      <button
                        key={sIdx}
                        onClick={() => handleLaunchBot(bot, starter)}
                        className="w-full text-left text-[11px] p-2 rounded-lg bg-background/50 hover:bg-background/90 border border-border/40 hover:border-primary/40 text-foreground/90 transition-colors line-clamp-1 cursor-pointer flex items-center justify-between group/chip"
                      >
                        <span className="truncate pr-2">"{starter}"</span>
                        <ArrowRight className="w-3 h-3 text-muted-foreground group-hover/chip:text-primary shrink-0 transition-transform group-hover/chip:translate-x-0.5" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Launch Button */}
                <Button
                  onClick={() => handleLaunchBot(bot)}
                  className="w-full h-9 rounded-xl font-semibold text-xs gap-2 cursor-pointer shadow-xs"
                >
                  <Bot className="w-4 h-4" />
                  Launch {bot.name}
                  <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Explore;
