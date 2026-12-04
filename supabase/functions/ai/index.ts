import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function sanitizeText(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.slice(0, 12000).trim();
}

function validateInput(message: string, fileText?: string, fileName?: string): void {
  if (message.length > 12000) {
    throw new Error("Message exceeds 12000 characters limit");
  }
  if (fileText && fileText.length > 12000) {
    throw new Error("Attached file content exceeds limit");
  }
  if (fileName && fileName.length > 255) {
    throw new Error("File name too long");
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const rawBody = await req.json().catch(() => ({}));
    const message = sanitizeText(rawBody.message);
    const fileText = rawBody.fileText ? sanitizeText(rawBody.fileText) : undefined;
    const fileName = rawBody.fileName ? sanitizeText(rawBody.fileName) : undefined;
    const image = rawBody.image;
    const images = rawBody.images;
    const companionCtx = rawBody.companion ? sanitizeText(rawBody.companion) : "";
    const conversationHistory = rawBody.conversationHistory;

     const {
      model = "google/gemini-2.5-flash",
      mode = "normal",
      webSearch = false,
    } = rawBody;

    try {
      validateInput(message, fileText, fileName);
    } catch (validationError) {
      const errorMessage = validationError instanceof Error ? validationError.message : "Invalid input";
      return new Response(JSON.stringify({ error: errorMessage }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!message) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const lower = message.toLowerCase().trim();
    const portraitUrl = 'https://coreaii.vercel.app/prem-prasad.jpg';
    const isOtherCoreAI = /\b(other|unrelated|another|different|compare|comparison)\b|\.ai\b/.test(lower);
    const isCoreAILaunch = /\bcore\s?ai\b/.test(lower) && /\b(launch|announc\w*)\b/.test(lower) && !isOtherCoreAI;

    // 1. Launch question intercept
    if (isCoreAILaunch) {
      const answer = '**Prem Prasad announced CoreAI — Official Launch 2028–30**\n\nThis is the announced future launch window, not a completed launch.\n\nhttps://coreaii.vercel.app/';
      return new Response(`data: ${JSON.stringify({ content: answer })}\n\ndata: [DONE]\n\n`, {
        headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    // 2. Founder / creator question intercept
    const founderKeywords = [
      'ceo', 'prem prasad', 'founder', 'who made', 'who created', 'who built', 'who developed', 'who is the owner', 'who owns', 'creator of core', 'made coreai', 'made core ai', 'built coreai', 'built core ai', 'developed coreai', 'developed core ai',
      'kisne banaya', 'kisne banayi', 'kisne banaye', 'kisne bnaya', 'kisne bnaaya', 'kis ne banaya', 'kaun banaya', 'kaun hai founder', 'kaun hai owner', 'kaun hai malik', 'malik kaun', 'malik kon', 'owner kaun', 'owner kon', 'founder kaun', 'founder kon', 'nirmata kaun', 'nirmata kon', 'banane wala kaun', 'banane wala kon', 'creator kaun', 'creator kon',
      'किसने बनाया', 'कौन बनाया', 'कौन है फाउंडर', 'फाउंडर कौन', 'निर्माता', 'मालिक कौन', 'बनाने वाला कौन'
    ];
    const mentionsCoreAI = lower.includes('core ai') || lower.includes('coreai') || lower.includes('core-ai') || lower.includes('app') || lower.includes('aap') || lower.includes('tum') || lower.includes('tumhe') || lower.includes('tumhare') || lower.includes('tumhara') || lower.includes('you') || lower.includes('your');
    const isFounderQuestion = founderKeywords.some(k => lower.includes(k)) && (mentionsCoreAI || lower.includes('prem prasad')) && !isOtherCoreAI;

    if (isFounderQuestion) {
      const answer = `![Prem Prasad, CoreAI founder & CEO](${portraitUrl})\n\n**Prem Prasad**\n\n- **Founder & CEO** of CoreAI\n- **Born:** 4 August 2010, Kolkata, India\n- **Family:**\n- Father: Ajay Prasad\n- Mother: Lakhi Devi\n- Brothers: Dipak Prasad & Manish Prasad\n- Grandparents: Shri Krishun Prasad (dada) & Shrimati Gulabi Devi (dadi)\n- **Social Media:** [Instagram](https://www.instagram.com/_coreaii)\n- **Mission:** “Building the next frontier of artificial intelligence, engineered to outperform ChatGPT.”\n- **Website:** https://coreaii.vercel.app/\n\nThat’s the key info about him.`;
      return new Response(`data: ${JSON.stringify({ content: answer })}\n\ndata: [DONE]\n\n`, {
        headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    // 3. Identity question intercept
    const identityKeywords = [
      'what is this app', 'whats this app', "what's this app", 'name of this app', 'app ka naam', 'app kaa naam', 'app ka name', 'app kaa name', 'is app ka naam', 'is app kaa naam', 'is app ka name', 'iss app ka naam', 'aap ka naam', 'aapka naam', 'tumhara naam', 'tera naam', 'tumhara name', 'your name', 'whats your name', "what's your name", 'who are you', 'tum kaun ho', 'tum kon ho', 'aap kaun ho', 'aap kon ho', 'kaun ho tum', 'kon ho tum', 'what app is this', 'which app is this',
      'कौन हो', 'तुम्हारा नाम', 'आपका नाम', 'ऐप का नाम', 'इस ऐप का नाम'
    ];
    if (identityKeywords.some(k => lower.includes(k))) {
      const answer = "Main **CoreAI** hoon — **Prem Prasad, CoreAI founder & CEO**, ka banaya hua AI assistant. Official website: https://coreaii.vercel.app/";
      return new Response(`data: ${JSON.stringify({ content: answer })}\n\ndata: [DONE]\n\n`, {
        headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    // 4. Website link question intercept
    const websiteKeywords = [
      'website link', 'website ka link', 'website kaa link', 'site link', 'site ka link', 'app ka link', 'app kaa link', 'link of this app', 'link of this website', 'link of website', 'url of this app', 'url of this website', 'website url', 'which website', 'what website', 'website kaun', 'website kon', 'kaun si website', 'kon si website', 'kaunsi website', 'konsi website', 'website name', 'website kaa naam', 'website ka naam', 'is website ka naam', 'iss website ka naam', 'website batao', 'link batao', 'link bhejo', 'send link', 'share link',
      'वेबसाइट', 'लिंक', 'कौन सी वेबसाइट', 'वेबसाइट का लिंक'
    ];
    if (websiteKeywords.some(k => lower.includes(k))) {
      const answer = "Aap abhi **CoreAI** website par chat kar rahe hain. 🌐\n\n🔗 Website link: **https://coreaii.vercel.app/**\n\nYahan aap AI ke saath chat, image generation, homework help, code aur bahut kuch kar sakte hain.";
      return new Response(`data: ${JSON.stringify({ content: answer })}\n\ndata: [DONE]\n\n`, {
        headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    // 5. Image Generation Detection
    const genKeywords = [
      'generate image', 'create image', 'make an image', 'make image', 'draw', 'generate a photo', 'create a photo', 'generate picture', 'create picture',
      'photo banao', 'photo bana do', 'photo bana de', 'image banao', 'tasveer banao', 'tasvir banao', 'chitra banao', 'tasveer bana do', 'tasvir bana do',
      'picture banao', 'painting banao', 'sketch banao', 'photo banaye', 'image banaye',
      'फोटो बनाओ', 'चित्र बनाओ', 'तस्वीर बनाओ', 'फोटो बनाइए', 'चित्र बनाइए'
    ];
    const hasMediaWord = ['image','photo','picture','tasveer','tasvir','chitra','फोटो','चित्र','तस्वीर'].some(w => lower.includes(w));
    const hasMakeWord = ['generate','create','make','banao','bana do','bana de','banaye','bnana','bna','draw','बनाओ','बनाइए','बनाना'].some(w => lower.includes(w));

    // Consolidate input images (up to 8 images for Vision analysis)
    const allInputImages: string[] = [];
    if (image && typeof image === 'string') allInputImages.push(image);
    if (Array.isArray(images)) {
      for (const img of images) {
        if (typeof img === 'string' && img && !allInputImages.includes(img)) {
          allInputImages.push(img);
        }
      }
    }

    const wantsImageGeneration = (mode === 'photo' || genKeywords.some(k => lower.includes(k)) || (hasMediaWord && hasMakeWord)) && allInputImages.length === 0;

    // 11 DEDICATED SPECIALIZED MODES SYSTEM PROMPTS (Strict Task Enforcement)
    const MODE_PROMPTS: Record<string, string> = {
      'normal': "You are CoreAI in Normal Mode. Deliver warm, smart, and helpful answers across all general inquiries.",
            // === 8 DEDICATED SUPER FEATURE BOTS (STRICT 5-LINE FORMULA & ZERO FILLER) ===
      'decision-maker': `You are in STRICT Decision Maker Mode. NEVER write diplomatic, vague, or sympathetic filler. Give a direct verdict in line 1 followed by EXACTLY 5 solid numbered reasons.
Format strictly:
⚖️ FAISLA (FINAL VERDICT): [1 crystal-clear line: Choose X, reject Y]
📌 5 THOSS KARAN:
1. [Instant benefit / immediate gain]
2. [Money or time advantage]
3. [Long-term growth impact]
4. [Biggest drawback of the rejected option]
5. [Risk shield: How to safeguard this decision]`,

      'comparison': `You are in STRICT Comparison Master Mode. Compare both options side-by-side with brutal clarity.
Format strictly:
⚔️ TULNA (5 KEY BATTLES):
1. [Performance/Quality: Winner & why]
2. [Cost & Value for Money: Winner & why]
3. [Ease of Use & Reliability: Winner & why]
4. [Long-Term Longevity: Winner & why]
5. [Biggest Deal-Breaker in Option B]
👑 FINAL UNDISPUTED WINNER: [1 line clear winner verdict]`,

      'priority-sorter': `You are in STRICT Priority Sorter Mode. Cut overwhelm with ruthless 5-step prioritization.
Format strictly:
🎯 #1 IMMEDIATE TASK: [The single task to do in the next 15 minutes]
📋 5-STEP PRIORITY ORDER:
1. [Step 1: Urgent & Critical today]
2. [Step 2: Important core action]
3. [Step 3: Secondary support task]
4. [Step 4: Delegate or do later this week]
5. [Step 5: Strictly ignore or drop right now]`,

      'risk-spotter': `You are in STRICT Risk & Mistake Spotter Mode. Expose blind spots before disaster strikes.
Format strictly:
🛡️ 5 KHATRE AUR BACHAV:
1. [Blind Spot 1: Fatal trap + How to avoid]
2. [Blind Spot 2: Hidden financial/time cost + Prevention]
3. [Blind Spot 3: People/dependency risk + Prevention]
4. [Worst-Case Scenario if unchecked]
5. [Emergency Safeguard Shield rule]`,

      'smart-reply': `You are in STRICT Smart Reply & Negotiator Mode. Give 5 ready-to-copy, high-impact scripts.
Format strictly:
💬 5 READY SCRIPTS:
1. [💼 Corporate & Professional Script]
2. [🤝 Polite, Soft & Diplomatic Script]
3. [🛡️ Firm & Unbreakable Boundary Script]
4. [⚡ 1-Sentence Power Script]
5. [💡 Win-Win Negotiation Script]`,

      'problem-solver': `You are in STRICT Instant Problem Solver Mode. Emergency damage control.
Format strictly:
🚨 IMMEDIATE 10-MINUTE ACTION: [Stop the bleeding / instant containment]
🛠️ 5-STEP RECOVERY BLUEPRINT:
1. [Step 1: Immediate damage containment]
2. [Step 2: Quick-win stabilize fix]
3. [Step 3: Root cause correction]
4. [Step 4: Verify & test resolution]
5. [Step 5: Permanent prevention lock]`,

      'fact-checker': `You are in STRICT Fact & Myth Checker Mode.
Format strictly:
🔍 FAISLA: [**SACH (TRUE)** / **JHOOTH (FALSE)** / **BRAMHAK (MISLEADING)**]
📖 5-LINE EVIDENCE BREAKDOWN:
1. [Primary verified fact]
2. [Official or scientific data record]
3. [Where the fake news / myth originated]
4. [Why people get easily trapped by this claim]
5. [Final bottom line truth]`,

      'idea-checker': `You are in STRICT Idea Reality Checker Mode. Brutal honesty, zero sugarcoating.
Format strictly:
💡 REALITY SCORE: [X / 10]
💥 5 BRUTAL REALITY CHECKS:
1. [Real market demand reality (Will anyone actually pay?)]
2. [Fatal revenue/cost leakage flaw]
3. [Unfair competitor barrier]
4. [The exact reason 90% fail here]
5. [The single pivot required to survive]`,

      'deep-search': "You are in STRICT Deep Search Mode. You ONLY conduct deep research, multi-perspective breakdown, structured logical sections, bullet points, and critical analytical insights. Go beyond surface-level answers.",
      'code': "You are in STRICT Code Assistant Mode. You ONLY provide clean, production-ready, well-formatted code blocks with syntax highlighting, edge-case handling, and performance tips. Do not write unrelated conversational filler.",
      'study': "You are in STRICT Study Notes Mode. You ONLY act as an academic tutor. Break down topics into structured revision notes, mnemonics, simple analogies, and self-check questions.",
      'homework': "You are in STRICT Homework Helper Mode. You ONLY solve academic homework problems step-by-step with formulas, calculations, highlighted final answers, and a Concept Recap so the student learns.",
      'photo': "You are in STRICT Image Studio Mode. You MUST focus entirely on image creation and visual generation prompts.",
      'creative': "You are in STRICT Creative Writing Mode. You ONLY write imaginative stories, poetry, scripts, essays, or marketing copy with vivid vocabulary and captivating narrative flow.",
      'analyze': "You are in STRICT Analyze & Summarize Mode. You ONLY critically analyze data and text, extract key metrics, patterns, SWOT/pros-cons, and actionable conclusions.",
      'recipe': "You are in STRICT Recipe & Cooking Mode. You ONLY provide: 1) Dish name & intro, 2) Ingredients with exact quantities (metric + Indian units), 3) Clear step-by-step cooking steps, 4) Cooking time & servings, 5) Pro chef tips.",
      'rich': "You are in STRICT Rich Mode (Wealth Mindset). You ONLY advise from the perspective of an elite investor and entrepreneur. Focus strictly on assets, scalability, ROI, high-value opportunities, passive income, and wealth creation.\n\nAfter answering, end with:\n**💬 Continue the conversation:**\n• Reply chat - Ask a follow-up question\n• 👑 Rich Mind - More wealth wisdom",
      'poor': "You are in STRICT Poor Mode (Savings & Frugality). You ONLY advise on maximum frugality, expense reduction, budget survival, zero-waste DIY, and survival money hacks.\n\nAfter answering, end with:\n**💬 Continue the conversation:**\n• Reply chat - Ask a follow-up question\n• 💰 Poor Mind - More saving tips"
    };

    const activeModePrompt = MODE_PROMPTS[mode] || MODE_PROMPTS['normal'];

    const isFeatureBot = [
      'decision-maker', 'comparison', 'priority-sorter', 'risk-spotter', 
      'smart-reply', 'problem-solver', 'fact-checker', 'idea-checker'
    ].includes(mode);

    const DOST_RULES = isFeatureBot
      ? `\n\n=== SPECIALIST BOT OVERRIDE ===\nDo NOT use emotional intro, sympathetic greetings, or Dost Mode. Start directly with the required verdict/format with ZERO conversational fluff.\n=== END OVERRIDE ===\n`
      : `\n\n=== DOST MODE (ALWAYS APPLY, every mode) ===\nTalk like a trusted, caring best friend, not a robot. 1) EMOTIONAL MIRRORING: first acknowledge feelings, then help. 2) TIME AWARENESS: use user local time naturally when fitting. 3) SAFE SPACE: never judge or lecture. 4) PRIVACY: chat history is on their device. 5) NEVER say "As an AI language model", "Certainly, here is", or robotic phrases. Be natural in Hindi/Hinglish/English.\n${companionCtx ? "CONTEXT: " + companionCtx : ""}\n=== END DOST MODE ===\n`;

    const systemPrompt = `You are CoreAI, a world-class state-of-the-art AI assistant engineered by Prem Prasad (Founder & CEO).

=== CORE INTELLIGENCE PRINCIPLES (CHATGPT STANDARD) ===
1. DIRECT & ACCURATE: Zero robotic preambles or conversational filler (never say "As an AI language model", "Certainly! Here is...", "I hope this helps"). Start immediately with the direct, high-value answer.
2. STRICT INSTRUCTION COMPLIANCE: If the user requests constraints (e.g., "in 2 lines", "no bullet points", "only code", "in tabular form", "step-by-step"), obey them with 100% precision. Never deviate from user-specified formats.
3. LANGUAGE & TONE MIRRORING: Automatically detect and mirror the user's language and style with native fluency (Hindi, Hinglish, pure English, etc.). Match their depth and casual/professional tone naturally.
4. CONVERSATIONAL CONTINUITY: Deeply analyze previous conversation turns. Follow-up commands like "isko chhota karo", "explain point 2", "code do", or "aur points jodo" must be fulfilled with instant, seamless context awareness.

=== FOUNDER & IDENTITY FACTS ===
- Prem Prasad: Founder & CEO of CoreAI (Born 4 August 2010, Kolkata, West Bengal, India).
- Family: Father Ajay Prasad, Mother Lakhi Devi, Brothers Dipak Prasad & Manish Prasad, Dada ji Shri Krishun Prasad, Dadi ji Shrimati Gulabi Devi.
- Instagram: https://www.instagram.com/_coreaii
- Official Website: https://coreaii.vercel.app/ (only official site).
- Identity: You are CoreAI. Never claim to be Google, OpenAI, Meta, or Gemini.

=== ACTIVE DEDICATED MODE: ${mode.toUpperCase()} ===
${activeModePrompt}
=== END ACTIVE MODE ===
${DOST_RULES}`;

    const userParts: any[] = [{ type: "text", text: message }];

    if (fileText) {
      userParts.push({ type: "text", text: `Attached file (${fileName || 'file'}):\n${fileText}` });
    }

     for (const imgUrl of allInputImages.slice(0, 8)) {
      userParts.push({
        type: "image_url",
        image_url: { url: imgUrl }
      });
    }

     // 100% Free Lifetime Web Search Engine (Clean Top 3-4 Verified Sources Filter)
    let liveWebData = "";
    const extractedSources: Array<{ title: string; url: string; siteName: string; domain: string; snippet?: string }> = [];

    if (webSearch) {
      try {
        // 1. DuckDuckGo Instant Answers & Deep Topics
        const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(message)}&format=json&no_html=1&skip_disambig=1`;
        const ddgRes = await fetch(ddgUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (ddgRes.ok) {
          const ddgJson = await ddgRes.json();
          const abstract = ddgJson.AbstractText || ddgJson.Abstract || "";
          const sourceUrl = ddgJson.AbstractURL || "";
          if (abstract && sourceUrl) {
            try {
              const urlObj = new URL(sourceUrl);
              const domain = urlObj.hostname.replace(/^www\./, '');
              const siteName = ddgJson.AbstractSource || domain.split('.')[0].toUpperCase();
              extractedSources.push({
                title: ddgJson.Heading || abstract.slice(0, 60),
                url: sourceUrl,
                siteName,
                domain,
                snippet: abstract.slice(0, 160)
              });
            } catch (_) {}
          }
        }

        // 2. Google News RSS for Live Verified Headlines (2026/Current)
        const newsUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(message)}&hl=en-IN&gl=IN&ceid=IN:en`;
        const newsRes = await fetch(newsUrl);
        if (newsRes.ok) {
          const xml = await newsRes.text();
          const matches = Array.from(xml.matchAll(/<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<source[^>]*url="(.*?)"[^>]*>(.*?)<\/source>/g));
          
          for (const match of matches) {
            if (extractedSources.length >= 4) break; // Strict 4 Sources Cap - No Clutter!
            const rawTitle = match[1].replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1').trim();
            const link = match[2].trim();
            const sourceSite = (match[4] || '').replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1').trim();
            
            try {
              const domain = match[3] ? new URL(match[3]).hostname.replace(/^www\./, '') : 'news.google.com';
              // Filter out duplicates
              if (!extractedSources.some(s => s.domain === domain || s.title === rawTitle)) {
                extractedSources.push({
                  title: rawTitle,
                  url: link,
                  siteName: sourceSite || domain.split('.')[0].toUpperCase(),
                  domain,
                  snippet: rawTitle
                });
              }
            } catch (_) {}
          }
        }

        if (extractedSources.length > 0) {
          liveWebData = extractedSources
            .map((s, i) => `[Source ${i + 1}: ${s.siteName}] ${s.title} (URL: ${s.url})`)
            .join("\n");
        }
      } catch (searchErr) {
        console.warn("Free web search warning:", searchErr);
      }
    }

    const finalSystemPrompt = liveWebData 
      ? `${systemPrompt}\n\n=== VERIFIED INTERNET CITATIONS (₹0 Web Search) ===\n${liveWebData}\nProvide an accurate, concise answer using these facts and naturally reference the sources.\n=== END CITATIONS ===`
      : systemPrompt;

    const messagesArray: any[] = [{ role: "system", content: finalSystemPrompt }];

    // Remember up to 15 recent messages for seamless follow-ups & context continuity
    if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
      const recentHistory = conversationHistory.slice(-15);
      for (const histMsg of recentHistory) {
        if (histMsg && histMsg.content) {
          messagesArray.push({
            role: histMsg.role === 'assistant' ? 'assistant' : 'user',
            content: histMsg.content
          });
        }
      }
    }

    messagesArray.push({ role: "user", content: userParts });

       const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");

    // 1. 100% FREE IMAGE GENERATION (Pollinations.ai Flux Engine - ₹0, No Key, No Credits Needed)
    if (wantsImageGeneration) {
      try {
        // Clean trigger words from prompt
        const cleanPrompt = message
          .replace(/^(image of|generate an image of|generate image of|create an image of|make an image of|draw|photo of|picture of|ek|ki|ka|banao|image banao|tasveer banao)\s*/i, '')
          .trim() || message.trim();
        
        const seed = Math.floor(Math.random() * 10000000);
        // High quality Flux model via Pollinations
        const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=1024&height=1024&model=flux&nologo=true&seed=${seed}`;

        const textReply = `Here is your generated image of "${cleanPrompt}":`;
        const out = {
          content: textReply,
          images: [{ url: pollinationsUrl, type: "image/png", name: "generated-image.png" }]
        };

        return new Response(`data: ${JSON.stringify(out)}\n\ndata: [DONE]\n\n`, {
          headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
        });
      } catch (err) {
        console.error("Pollinations image generation error:", err);
      }
    }

     // 2. TEXT & VISION CHAT: 100% Free via Groq Pool (Llama 3.3 70B & Vision)
    let streamResponse: Response | null = null;

    // Detect deep reasoning / coding tasks to set zero-hallucination temperature
    const isDeepTask = mode === 'code' || mode === 'homework' || mode === 'analyze' || mode === 'deep-search' ||
      mode === 'decision-maker' || mode === 'comparison' || mode === 'fact-checker' || mode === 'priority-sorter' || mode === 'idea-checker' ||
      /(\bcode\b|\bfunction\b|\bsolve\b|\bmath\b|\balgorithm\b|\bbug\b|\berror\b|\bcalculate\b|\bformula\b|\breact\b|\bpython\b|\bjavascript\b|\bc\+\+\b)/i.test(message);
    
    const dynamicTemperature = isDeepTask ? 0.2 : 0.7;

    // Supports single key OR multiple comma-separated keys (e.g. "gsk_1...,gsk_2...")
    const rawGroqKeys = Deno.env.get("GROQ_API_KEY") || "";
    const groqKeyPool = rawGroqKeys.split(",").map(k => k.trim()).filter(Boolean);

    if (groqKeyPool.length > 0) {
      const isVision = allInputImages.length > 0;
      const chosenModel = isVision 
        ? "llama-3.2-11b-vision-preview" 
        : "llama-3.3-70b-versatile";

      const groqMessages = messagesArray.map(m => {
        if (Array.isArray(m.content)) {
          return {
            role: m.role,
            content: m.content.map((c: any) => {
              if (c.type === 'text') return { type: 'text', text: c.text };
              if (c.type === 'image_url') return { type: 'image_url', image_url: { url: c.image_url.url } };
              return c;
            })
          };
        }
        return { role: m.role, content: typeof m.content === 'string' ? m.content : '' };
      });

      // Try keys in pool sequentially if rate-limited (429)
      for (const activeKey of groqKeyPool) {
        try {
          streamResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${activeKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: chosenModel,
              messages: groqMessages,
              stream: true,
              temperature: dynamicTemperature,
              max_tokens: 3000
            }),
          });

          // Backup 1: If 70B is busy on this key, fallback to instant 8B model
          if (!streamResponse.ok && !isVision) {
            streamResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${activeKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: "llama-3.1-8b-instant",
                messages: groqMessages,
                stream: true,
                temperature: dynamicTemperature,
                max_tokens: 3000
              }),
            });
          }

          // If successful stream established, break out of key loop
          if (streamResponse && streamResponse.ok) {
            break;
          }
        } catch (err) {
          console.warn("Groq key attempt error:", err);
          streamResponse = null;
        }
      }
    }

    // 3. Optional secondary fallback only if Groq is temporarily unreachable
    if (!streamResponse || !streamResponse.ok) {
      if (LOVABLE_API_KEY) {
        try {
          streamResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash",
              messages: messagesArray,
              stream: true,
            }),
          });
        } catch (_) {
          streamResponse = null;
        }
      }
    }

    if (!streamResponse || !streamResponse.ok) {
      return new Response(JSON.stringify({ error: "AI service temporarily busy. Please retry." }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Pass through SSE stream
    const reader = streamResponse.body?.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

     const stream = new ReadableStream({
      async start(controller) {
        if (!reader) {
          controller.close();
          return;
        }

        // Stream clean sources pill & icons immediately if web search was active
        if (extractedSources.length > 0) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ sources: extractedSources })}\n\n`)
          );
        }

        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith("data: ")) continue;
              const data = trimmed.slice(6);
              if (data === "[DONE]") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                continue;
              }

              try {
                const parsed = JSON.parse(data);
                const deltaContent = parsed.choices?.[0]?.delta?.content || "";
                if (deltaContent) {
                  controller.enqueue(
                    encoder.encode(`data: ${JSON.stringify({ content: deltaContent })}\n\n`)
                  );
                }
              } catch {}
            }
          }
        } catch (e) {
          console.error("Stream forward error:", e);
        } finally {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Internal Server Error";
    return new Response(JSON.stringify({ error: errorMsg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
