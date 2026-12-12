import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Zap, Loader2, Eye, EyeOff, Check, User, Lock, LogIn, UserPlus, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import coreaiLogo from "@/assets/coreai-logo.png";

const sb = supabase as any;

interface AuthProps {
  onAuthSuccess: () => void;
}

export const Auth = ({ onAuthSuccess }: AuthProps) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [authStage, setAuthStage] = useState<"idle" | "loading" | "success">("idle");
  const [demoStage, setDemoStage] = useState<"idle" | "loading" | "success">("idle");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

  useEffect(() => {
    const rememberedUser =
      localStorage.getItem("rememberedUsername") || localStorage.getItem("rememberedEmail");
    if (rememberedUser) {
      setUsername(rememberedUser);
      setRememberMe(true);
    }
  }, []);

  const validate = () => {
    const newErrors: typeof errors = {};
    const cleanUser = username.trim();
    if (!cleanUser) {
      newErrors.username = "Username ya Email zaroori hai";
    } else if (cleanUser.length < 3) {
      newErrors.username = "Kam se kam 3 characters hone chahiye";
    }
    if (!password) {
      newErrors.password = "Password zaroori hai";
    } else if (password.length < 6) {
      newErrors.password = "Password kam se kam 6 characters ka hona chahiye";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setAuthStage("loading");

    try {
      const cleanUser = username.trim().toLowerCase();
      // Agar user ne real email likha ho toh wahi use karega, warna auto @coreai.app username map hoga
      const authEmail = cleanUser.includes("@")
        ? cleanUser
        : `${cleanUser.replace(/[^a-z0-9_.-]/g, "")}@coreai.app`;

      if (isSignUp) {
        // Naya Account banana
        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });

        if (error) {
          if (error.message.includes("User already registered") || error.message.includes("already exists")) {
            throw new Error("Yeh username pehle se registered hai! Kripya 'Sign In' tab chunein.");
          }
          throw error;
        }

        if (data.user) {
          try {
            await sb.from("profiles").upsert({
              user_id: data.user.id,
              display_name: username.trim(),
              email: authEmail,
            });
          } catch {}

          localStorage.removeItem("coreai_intro_seen");
          localStorage.setItem("coreai_intro_source", "signup");

          if (data.session) {
            setAuthStage("success");
            toast.success("Account ban gaya! Welcome to CoreAI 🎉");
            setTimeout(() => onAuthSuccess(), 500);
          } else {
            // Auto login attempt for seamless sign up
            const { error: loginErr } = await supabase.auth.signInWithPassword({
              email: authEmail,
              password,
            });
            if (!loginErr) {
              setAuthStage("success");
              toast.success("Account ban gaya! Welcome to CoreAI 🎉");
              setTimeout(() => onAuthSuccess(), 500);
            } else {
              toast.success("Account ban gaya! Kripya 'Sign In' tab mein password daal kar login karein.");
              setIsSignUp(false);
            }
          }
        }
      } else {
        // Purane Account me Login karna
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password,
        });

        if (error) {
          if (error.message.includes("Invalid login") || error.message.includes("Email not confirmed")) {
            throw new Error("Invalid username ya password! Agar naya account hai toh upar 'Sign Up' tab dabayein.");
          }
          throw error;
        }

        if (rememberMe) {
          localStorage.setItem("rememberedUsername", username.trim());
        } else {
          localStorage.removeItem("rememberedUsername");
        }

        localStorage.removeItem("coreai_intro_seen");
        localStorage.setItem("coreai_intro_source", "login");

        setAuthStage("success");
        toast.success("Welcome back! 👋");
        setTimeout(() => onAuthSuccess(), 500);
      }
    } catch (error: any) {
      toast.error(error.message || "Authentication failed");
    } finally {
      setIsLoading(false);
      setTimeout(() => setAuthStage("idle"), 1500);
    }
  };

  const handleDemoLogin = async () => {
    setIsDemoLoading(true);
    setDemoStage("loading");
    try {
      const { data, error } = await supabase.functions.invoke("create-demo-user");
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Failed to create demo account");

      const { email: demoEmail, password: demoPassword } = data.credentials;
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: demoEmail,
        password: demoPassword,
      });

      if (signInError) throw signInError;

      setDemoStage("success");
      toast.success("Demo account ready! Welcome to CoreAI 🚀");
      setTimeout(() => onAuthSuccess(), 500);
    } catch (error: any) {
      toast.error(error.message || "Demo login failed. Kripya dobara try karein.");
      setDemoStage("idle");
    } finally {
      setIsDemoLoading(false);
      setTimeout(() => setDemoStage("idle"), 1500);
    }
  };

  const anyLoading = isLoading || isDemoLoading;

  return (
    <div className="relative min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4 overflow-hidden select-none">
      {/* Ambient Radial Glow (Claude & ChatGPT Style) */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[520px] w-[640px] rounded-full bg-primary/20 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-[420px] w-[420px] rounded-full bg-indigo-500/10 blur-[120px]" />

      <motion.div
        className="relative z-10 w-full max-w-md"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        {/* Top Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center p-1.5 rounded-2xl bg-gradient-to-tr from-primary/40 to-indigo-500/20 border border-white/10 shadow-lg shadow-primary/10 mb-3">
            <img
              src={coreaiLogo}
              alt="CoreAI"
              className="w-14 h-14 rounded-xl object-cover"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center justify-center gap-1.5">
            CoreAI <Sparkles className="w-4 h-4 text-primary" />
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isSignUp ? "Create a free account in 5 seconds" : "Sign in to access your chats"}
          </p>
        </div>

        {/* Glassmorphism Card */}
        <div className="bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl shadow-black/80 space-y-5">
          {/* Prominent Sign In / Sign Up Switcher Tabs */}
          <div className="grid grid-cols-2 p-1 bg-slate-950/80 rounded-2xl border border-white/10 relative">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setErrors({});
              }}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 ${
                !isSignUp ? "text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <LogIn className="w-4 h-4" />
              Sign In
              {!isSignUp && (
                <motion.div
                  layoutId="auth-pill"
                  className="absolute inset-0 bg-primary rounded-xl -z-10 shadow-md"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setErrors({});
              }}
              className={`relative z-10 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors duration-200 flex items-center justify-center gap-2 ${
                isSignUp ? "text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Sign Up
              {isSignUp && (
                <motion.div
                  layoutId="auth-pill"
                  className="absolute inset-0 bg-primary rounded-xl -z-10 shadow-md"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3.5">
            {/* Username Field */}
            <div>
              <Label className="text-xs font-medium text-slate-300 mb-1.5 block">
                {isSignUp ? "Choose Username" : "Username or Email"}
              </Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type="text"
                  placeholder={isSignUp ? "e.g. prem10" : "Username or your email"}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setErrors((p) => ({ ...p, username: undefined }));
                  }}
                  className={`h-11 pl-10 rounded-xl bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-primary focus-visible:border-primary ${
                    errors.username ? "border-destructive ring-1 ring-destructive" : ""
                  }`}
                  disabled={anyLoading}
                  autoComplete="username"
                />
              </div>
              {errors.username && (
                <p className="text-xs text-destructive mt-1.5 pl-1">{errors.username}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <Label className="text-xs font-medium text-slate-300 mb-1.5 block">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((p) => ({ ...p, password: undefined }));
                  }}
                  className={`h-11 pl-10 pr-10 rounded-xl bg-slate-950/70 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-primary focus-visible:border-primary ${
                    errors.password ? "border-destructive ring-1 ring-destructive" : ""
                  }`}
                  disabled={anyLoading}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-destructive mt-1.5 pl-1">{errors.password}</p>
              )}
            </div>

            {/* Remember Me */}
            {!isSignUp && (
              <div className="flex items-center space-x-2 pt-0.5">
                <Checkbox
                  id="rememberMe"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked === true)}
                  className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <Label
                  htmlFor="rememberMe"
                  className="text-xs text-slate-400 cursor-pointer select-none hover:text-slate-300"
                >
                  Remember my username
                </Label>
              </div>
            )}

            {/* Action Submit Button */}
            <button
              type="submit"
              disabled={anyLoading || authStage === "loading"}
              className={`w-full h-11 rounded-xl font-semibold text-sm shadow-lg transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 cursor-pointer mt-1 ${
                authStage === "loading"
                  ? "bg-amber-500 text-white cursor-wait scale-[0.98]"
                  : authStage === "success"
                  ? "bg-emerald-500 text-white"
                  : "bg-primary hover:bg-primary/90 text-white shadow-primary/25"
              }`}
            >
              {authStage === "loading" && (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isSignUp ? "Creating account..." : "Signing in..."}
                </>
              )}
              {authStage === "success" && (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  {isSignUp ? "Account Ready! ✓" : "Welcome Back! ✓"}
                </>
              )}
              {authStage === "idle" && (
                <>{isSignUp ? "Create Free Account" : "Sign In to CoreAI"}</>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-slate-900 px-3 text-slate-500 font-medium">or</span>
            </div>
          </div>

          {/* 1-Tap Demo Access Button */}
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={anyLoading}
            className={`w-full h-11 rounded-xl font-medium text-xs sm:text-sm border transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 cursor-pointer ${
              demoStage === "loading"
                ? "bg-amber-500/10 border-amber-500/40 text-amber-300"
                : demoStage === "success"
                ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                : "bg-slate-950/50 border-white/10 hover:border-primary/40 text-slate-300 hover:text-white"
            }`}
          >
            {demoStage === "loading" && (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                Setting up instant demo...
              </>
            )}
            {demoStage === "success" && (
              <>
                <Check className="w-4 h-4 stroke-[2.5] text-emerald-400" />
                Demo Account Ready! ✓
              </>
            )}
            {demoStage === "idle" && (
              <>
                <Zap className="w-4 h-4 text-primary" />
                Try Instant Demo (No Registration)
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Auth;
