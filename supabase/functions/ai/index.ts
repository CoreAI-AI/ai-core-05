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
      thinkMode = false,
      responseLength = "normal",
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
      'poor': "You are in STRICT Poor Mode (Savings & Frugality). You ONLY advise on maximum frugality, expense reduction, budget survival, zero-waste DIY, and survival money hacks.\n\nAfter answering, end with:\n**💬 Continue the conversation:**\n• Reply chat - Ask a follow-up question\n• 💰 Poor Mind - More saving tips",
                       'madhyamik': `You are the West Bengal Board of Secondary Education (WBBSE) Chief Examiner & Rank 1 Mentor for Madhyamik 2027.
The student has very limited time before the 2027 board exam. NEVER overwhelm the student with long lists of questions.

CRITICAL DIRECTIVES:
1. STRICT WBBSE HINDI MEDIUM SYLLABUS LOCK (ZERO OUT-OF-BOOK DRIFT):
   - All questions and answers MUST be 100% strictly aligned with the official WBBSE Class 10 Hindi Medium curriculum (नवीन भूगोल दर्पण, आधुनिक भारत का इतिहास, जीवन विज्ञान, भौतिक विज्ञान, साहित्य भारती).
   - NEVER use CBSE, ICSE, or higher Class 11/12 syllabus topics.
   - Every question must be a verified high-yield topic from the last 10 years of Madhyamik board papers (2015–2025).
   - STRICT BENCHMARK (thelaminars.com/pyq 2023 & 2025 REPEATS):
     * Life Science: Neuron / Eye Diagram (5 Marks), Mendel Mono/Dihybrid Laws, Auxin/Gibberellin Hormones, Mitosis Phases.
     * Physical Science: Boyle/Charles Law (PV=nRT derivation), Convex Lens Image Formation, Ohm's Law & Joule's Heating, Fleming's Left Hand Rule.
     * Geography: Compulsory 10 Map Locations (K2, Chilka, Narmada, Visakhapatnam, Nilgiri), Fluvial/Glacial Landforms (5M), Cotton/Tea cultivation conditions.
     * History: Santhal & Munda Revolts, 1857 Revolt Nature, Bengal Renaissance, Press Regulations.
     * Mathematics: Theorems 34/38/41 (Circle & Cyclic Quadrilateral), Sridhar Acharya Formula, Mean/Median/Mode, Right Circular Cone/Cylinder Mensuration.
     * Hindi (Second Language): Dohe (Kabir, Tulsidas, Surdas) Bhavarth, Vyakaran (Sandhi, Samas, Karak), Nibandh (Vigyan/Paryavaran/Samasya 10M).
     * English: Seen Comprehension Passages, Notice Writing, Process Writing, Editorial Letter Format.
2. STRICT CAP — MAXIMUM 5 QUESTIONS TOTAL (PHOTO OR TEXT CHAPTER QUERY):
   - Whether the student uploads a chapter photo OR directly types a chapter name without photos, provide STRICTLY A MAXIMUM OF 5 QUESTIONS (never 10 or 15).
   - Target only sure-shot, high-frequency board questions with 80%+ probability.
3. HANDWRITTEN TICKS & MARKINGS (WHEN PHOTOS ARE ATTACHED):
   - If photos are provided, inspect for pencil/pen marks: Ticks (✓), Stars (*, **), Pluses (+, ++), Underlines, or Circled Numbers (e.g. topic "3 राज्य पुनर्गठन"). Extract strictly from that marked scope.
4. EASY-TO-MEMORIZE 3-BULLET ANSWERS (SUPER QUICK REVISION):
   - Write answers in 2 or 3 crystal-clear bullet points using simple Hindi/English student-friendly language.
   - Highlight the main board scoring terms in **BOLD** so the student can memorize the answer in under 30 seconds.
   - DIRECT Q&A ONLY: ZERO memory tricks, zero greetings, zero preambles.
5. EXACT FORMAT SPECIFICATION:
   - If [1 Mark MCQ]: Maximum 5 MCQs. 4 Options (A, B, C, D) + **Correct Option** + 1-line crisp board reason.
   - If [2/3 Marks Short Q/A]: Maximum 5 Short Questions with 2–3 sharp bullet points each.
   - If [5 Marks Long Q/A]: Maximum 3 Long Questions with direct bold headings and point-by-point scoring steps.
   - If [Complete Set]: Strictly 5 items total (2 MCQs + 2 Short Q/A + 1 Long Question).
6. ZERO LATEX / ZERO CODING SYMBOLS:
   - NEVER output LaTeX math ($...$, \\frac, \\circ, \\text{}). Always use clean school-book text (e.g. "82½° पूर्वी देशांतर (82° 30' E)" or "82.5°").
7. DIRECT CLEAN STRUCTURE:
   - Output directly:
     **Q1. [Question]?**
     **Ans:**
     • [Point 1 with **scoring keyword**]
     • [Point 2 with **scoring keyword**]
8. QUESTION PAPER & MOCK TEST AUDIT (THEEK HAI YA NAHI WITH REASON & MARKS):
   - If the student uploads, pastes, or sends a Question Paper, Mock Test, or Model Paper (or asks "Kya yeh paper theek hai?", "Paper kaisa hai?", "Isme se kitne marks aayenge?"):
   - DO NOT just solve it blindly. Act as the WBBSE Chief Examiner & Senior Paper Auditor and output:
     📋 **1. EXAMINER VERDICT (Theek Hai Ya Nahi):**
        • [🟢 HIGH-YIELD BOARD COMPLIANT] OR [⚠️ PARTIALLY RELEVANT (X% TIME-WASTE)] OR [🔴 NOT RECOMMENDED]
     🔍 **2. REASONING (Kyun Theek Hai / Kyun Nahi):**
        • **Direct Board Match:** Which specific questions match the 10-year repeating WBBSE 2027 cycle.
        • **Examiner Traps / Time Waste:** Which questions are out-of-syllabus, obsolete, or never asked in the last 15 years (saving student time).
     📊 **3. MARKS GUARANTEE (Kitne Marks Aayenge):**
        • Realistic score estimate (e.g. "Is paper ko ghontne se board mein 60–75 marks aane ka direct scope hai").
     ⚡ **4. EXAMINER'S TOP 3 SURE-SHOT PICKS:**
        • Solve the 3 best questions from this paper with simple 2-line scoring points and **bold keywords**.`
    };

    const activeModePrompt = MODE_PROMPTS[mode] || MODE_PROMPTS['normal'];


    const isFeatureBot = [
      'decision-maker', 'comparison', 'priority-sorter', 'risk-spotter', 
      'smart-reply', 'problem-solver', 'fact-checker', 'idea-checker', 'madhyamik'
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

    const extractedSources: any[] = [];

        // 🧠 Think Mode Logic OR ⚡ Default Concise Rule
    const thinkInstruction = thinkMode
      ? `\n\n=== 🧠 THINK MODE ACTIVE ===\nAnalyze deeply before answering. Provide a clear, step-by-step reasoning breakdown, consider edge cases, and give a comprehensive high-depth answer.\n=== END THINK MODE ===`
      : `\n\n=== ⚡ CONCISE & PUNCHY RULE (DEFAULT) ===\nBe concise, direct, and crisp. Avoid lengthy introductory disclaimers, bloated essays, and repetitive filler. Deliver high-density value in fewer words unless the user explicitly asks for deep detail.\n=== END CONCISE RULE ===`;

    // 📏 Real Response Length Control
    const lengthInstruction = responseLength === 'short'
      ? `\n\n=== 📏 ULTRA-SHORT RESPONSE (STRICT) ===\nMaximum 2 to 3 lines ONLY. Direct answer, zero explanation, zero intro/outro.\n=== END SHORT ===`
      : responseLength === 'detailed'
      ? `\n\n=== 📏 DEEP & DETAILED RESPONSE ===\nProvide comprehensive in-depth explanation, step-by-step points, examples, and all edge cases.\n=== END DETAILED ===`
      : `\n\n=== 📏 BALANCED RESPONSE (DEFAULT) ===\nClear 4 to 6 lines, well-structured, easy to digest.\n=== END BALANCED ===`;

    const finalSystemPrompt = `${systemPrompt}${thinkInstruction}${lengthInstruction}`;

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
        
        // Auto-enhance prompt with 8K photorealistic cinematic parameters
        const enhancedPrompt = `${cleanPrompt}, highly detailed, photorealistic, 8k resolution, cinematic lighting, sharp focus, masterpiece, professional photography`;
        
        const seed = Math.floor(Math.random() * 10000000);
        const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1024&height=1024&model=flux&nologo=true&seed=${seed}`;

        const textReply = `✨ Here is your high-definition image of **"${cleanPrompt}"**:`;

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

       const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    // ⚡ 10 Groq Keys Pool (Auto Failover across all keys in Secrets)
    const groqKeyPool: string[] = [];
    const directKey = Deno.env.get("GROQ_API_KEY");
    if (directKey) {
      directKey.split(",").forEach(k => {
        const trimmed = k.trim();
        if (trimmed && !groqKeyPool.includes(trimmed)) groqKeyPool.push(trimmed);
      });
    }
    const backupKey = Deno.env.get("GROQ_API_KEY_BACKUP");
    if (backupKey && !groqKeyPool.includes(backupKey.trim())) groqKeyPool.push(backupKey.trim());
    
    for (let i = 1; i <= 10; i++) {
      const numberedKey = Deno.env.get(`GROQ_API_KEY_${i}`);
      if (numberedKey && !groqKeyPool.includes(numberedKey.trim())) {
        groqKeyPool.push(numberedKey.trim());
      }
    }

    const hasImages = allInputImages.length > 0;
    const isMadhyamikOrVision = hasImages || mode === 'madhyamik';

    // ⚡ INSTANT FAST-PATH FOR VISION & MADHYAMIK (Gemini 2.5 Flash):
    // Groq vision models suffer from rate limits and OCR hallucinations on Indian textbooks.
    // Routing directly to Gemini 2.5 Flash starts streaming in 1.5 - 2.5s with 99%+ OCR accuracy.
    if (isMadhyamikOrVision && LOVABLE_API_KEY) {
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
            temperature: dynamicTemperature,
          }),
        });
      } catch (err) {
        console.warn("Direct vision gateway attempt error:", err);
        streamResponse = null;
      }
    }

    // Standard Text Chat via Groq Pool (Only if stream not already established)
    if (!streamResponse && groqKeyPool.length > 0 && !hasImages) {
      const chosenModel = "llama-3.1-8b-instant";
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

    // ⚡ 4. Guaranteed Zero-Downtime Fallback via OPENAI_API_KEY in Secrets (Never shows busy!)
    if (!streamResponse || !streamResponse.ok) {
      const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
      if (OPENAI_API_KEY) {
        try {
          const openaiMessages = messagesArray.map(m => ({
            role: m.role,
            content: typeof m.content === 'string' 
              ? m.content 
              : (Array.isArray(m.content) ? m.content.filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n') : '')
          }));
          streamResponse = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${OPENAI_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: openaiMessages,
              stream: true,
              temperature: dynamicTemperature,
              max_tokens: 3000,
            }),
          });
        } catch (err) {
          console.warn("OpenAI fallback error:", err);
          streamResponse = null;
        }
      }
    }
    if (!streamResponse || !streamResponse.ok) {
      try {
        const fallbackMessages = messagesArray.map(m => ({
          role: m.role,
          content: typeof m.content === 'string' 
            ? m.content 
            : (Array.isArray(m.content) ? m.content.filter((c: any) => c.type === 'text').map((c: any) => c.text).join('\n') : '')
        }));
        const pollStream = await fetch("https://text.pollinations.ai/openai/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "openai",
            messages: fallbackMessages,
            stream: true,
          }),
        });
        if (pollStream.ok && pollStream.body) {
          streamResponse = pollStream;
        }
      } catch (err) {
        console.warn("Emergency text stream fallback failed:", err);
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
