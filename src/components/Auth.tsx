import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff, Check, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import coreaiLogo from "@/assets/coreai-logo.png";

const sb = supabase as any;

interface AuthProps {
  onAuthSuccess: () => void;
}

export const Auth = ({ onAuthSuccess }: AuthProps) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [policyModal, setPolicyModal] = useState<"terms" | "privacy" | null>(null);

  useEffect(() => {
    const rememberedUser =
      localStorage.getItem("rememberedUsername") || localStorage.getItem("rememberedEmail");
    if (rememberedUser) {
      setUsername(rememberedUser);
    }
  }, []);

  const validate = () => {
    const newErrors: typeof errors = {};
    const cleanUser = username.trim();
        if (!cleanUser) {
      newErrors.username = "Please enter your username";
    } else if (cleanUser.length < 3) {
      newErrors.username = "Must be at least 3 characters";
    }
    if (!password) {
      newErrors.password = "Please enter your password";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

 const handleAuth = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);

    try {
      const cleanUser = username.trim().toLowerCase();
      const authEmail = `${cleanUser.replace(/[^a-z0-9_.-]/g, "")}@coreaii.vercel.app`;

      if (isSignUp) {


        const { data, error } = await supabase.auth.signUp({
          email: authEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });

        if (error) {
          if (error.message.includes("already registered") || error.message.includes("already exists")) {
            throw new Error("This account already exists. Please switch to Log in.");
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

          // Try immediate sign in
          const { error: signInErr } = await supabase.auth.signInWithPassword({
            email: authEmail,
            password,
          });

          if (!signInErr) {
            toast.success("Account created! Welcome to CoreAI 🎉");
            setTimeout(() => onAuthSuccess(), 400);
          } else {
            toast.success("Account created! Please click Continue to log in.");
            setIsSignUp(false);
          }
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password,
        });

        if (error) {
          if (error.message.includes("Invalid login") || error.message.includes("Email not confirmed")) {
            throw new Error("Incorrect username or password. If you don't have an account, click 'Sign up' below.");
          }
          throw error;
        }

        localStorage.setItem("rememberedUsername", username.trim());
        localStorage.removeItem("coreai_intro_seen");
        localStorage.setItem("coreai_intro_source", "login");

        toast.success("Welcome back! 👋");
        setTimeout(() => onAuthSuccess(), 400);
      }
    } catch (error: any) {
      toast.error(error.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setIsDemoLoading(true);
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

      toast.success("Demo ready! Welcome to CoreAI 🚀");
      setTimeout(() => onAuthSuccess(), 400);
    } catch (error: any) {
      toast.error(error.message || "Demo login failed");
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-black text-white flex flex-col justify-between p-6 sm:p-8 select-none font-sans">
      {/* Top Left: CoreAI Logo / Wordmark (ChatGPT Style) */}
      <header className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={coreaiLogo} alt="CoreAI" className="w-7 h-7 rounded-full object-cover" />
          <span className="text-xl font-semibold tracking-tight text-white">CoreAI</span>
        </div>
      </header>

      {/* Center Container: Minimalist ChatGPT Auth */}
      <main className="w-full max-w-[380px] mx-auto my-auto flex flex-col items-center">
       <h1 className="text-2xl sm:text-[32px] font-medium text-white text-center mb-7 tracking-tight">
          {isSignUp ? "Create your account" : "Log in to your account"}
       </h1>

        <div className="w-full space-y-3">
          {/* Quick Demo Access Pill (Matching ChatGPT social pill design) */}
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={isDemoLoading || isLoading}
            className="w-full h-12 rounded-full border border-zinc-700/80 hover:border-zinc-500 bg-transparent hover:bg-zinc-900/60 text-white text-sm font-medium flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.98]"
          >
            {isDemoLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
            ) : (
              <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
            )}
            <span>Continue as Guest Demo</span>
          </button>

          {/* OR Divider */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-800" />
            </div>
            <span className="relative bg-black px-3 text-[11px] font-semibold text-zinc-500 tracking-wider">
              OR
            </span>
          </div>

          {/* Main Credentials Form */}
          <form onSubmit={handleAuth} className="space-y-3">
            <div>
              <Input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setErrors((p) => ({ ...p, username: undefined }));
                }}
                className={`h-12 px-5 rounded-full border border-zinc-700 bg-transparent text-white placeholder:text-zinc-500 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white text-sm transition-all ${
                  errors.username ? "border-red-500" : ""
                }`}
                disabled={isLoading || isDemoLoading}
                autoComplete="username"
              />
              {errors.username && (
                <p className="text-xs text-red-400 mt-1.5 px-4">{errors.username}</p>
              )}
            </div>

            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((p) => ({ ...p, password: undefined }));
                }}
                className={`h-12 px-5 pr-12 rounded-full border border-zinc-700 bg-transparent text-white placeholder:text-zinc-500 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white text-sm transition-all ${
                  errors.password ? "border-red-500" : ""
                }`}
                disabled={isLoading || isDemoLoading}
                autoComplete={isSignUp ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              {errors.password && (
                <p className="text-xs text-red-400 mt-1.5 px-4">{errors.password}</p>
              )}
            </div>

           {/* ChatGPT Signature Pill Button */}
            <button
              type="submit"
              disabled={isLoading || isDemoLoading}
              className="w-full h-12 rounded-full bg-white text-black text-sm font-semibold hover:bg-zinc-200 active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-2 mt-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                  <span>{isSignUp ? "Creating account..." : "Logging in..."}</span>
                </>
              ) : (
                <span>{isSignUp ? "Sign up" : "Continue"}</span>
              )}
            </button>
          </form>

          {/* Dynamic Switch: Don't have an account? Sign up */}
          <div className="text-center pt-3 text-sm text-zinc-400">
            {isSignUp ? (
              <p>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(false);
                    setErrors({});
                  }}
                  className="text-white hover:underline font-medium ml-1 cursor-pointer"
                >
                  Log in
                </button>
              </p>
            ) : (
              <p>
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(true);
                    setErrors({});
                  }}
                  className="text-white hover:underline font-medium ml-1 cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            )}
          </div>
        </div>
      </main>

      {/* Bottom: Terms of use & Privacy policy (Exact ChatGPT Style) */}
      <footer className="w-full text-center text-xs text-zinc-500 py-2 flex items-center justify-center gap-3">
        <button
          onClick={() => setPolicyModal("terms")}
          className="hover:text-zinc-300 hover:underline transition-colors"
        >
          Terms of use
        </button>
        <span className="text-zinc-700">|</span>
        <button
          onClick={() => setPolicyModal("privacy")}
          className="hover:text-zinc-300 hover:underline transition-colors"
        >
          Privacy policy
        </button>
      </footer>

      {/* Terms of Use Modal */}
      <Dialog open={policyModal === "terms"} onOpenChange={() => setPolicyModal(null)}>
        <DialogContent className="bg-zinc-950 border-zinc-800 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white">Terms of Use</DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Last updated: 2026 • CoreAI Platform
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-zinc-300 max-h-[60vh] overflow-y-auto pr-2">
            <p>1. <strong>Acceptance:</strong> By using CoreAI, you agree to these terms. CoreAI is completely free to use for personal and educational purposes.</p>
            <p>2. <strong>Usage Policy:</strong> Users must not use CoreAI to generate harmful, illegal, or deceptive content.</p>
            <p>3. <strong>Educational Content:</strong> Study materials and examination guidance are generated for revision and self-learning purposes.</p>
            <p>4. <strong>Availability:</strong> While we strive for 100% uptime, AI services may occasionally experience high traffic or maintenance.</p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Privacy Policy Modal */}
      <Dialog open={policyModal === "privacy"} onOpenChange={() => setPolicyModal(null)}>
        <DialogContent className="bg-zinc-950 border-zinc-800 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white">Privacy Policy</DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Last updated: 2026 • CoreAI Platform
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-zinc-300 max-h-[60vh] overflow-y-auto pr-2">
            <p>1. <strong>Data Privacy:</strong> Your conversations and uploaded images are processed securely and your chat history is saved locally on your device.</p>
            <p>2. <strong>Account Security:</strong> Your password is encrypted. We do not share or sell your personal information to third parties.</p>
            <p>3. <strong>Zero Tracking:</strong> CoreAI does not use intrusive tracking cookies or commercial ad networks.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Auth;
