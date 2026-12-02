export interface FeatureBot {
  id: string;
  name: string;
  hindiName: string;
  emoji: string;
  tagline: string;
  problemSolved: string;
  color: string;
  bgGlow: string;
  borderColor: string;
  starters: string[];
  strictRule: string;
}

export const FEATURE_BOTS: FeatureBot[] = [
  {
    id: 'decision-maker',
    name: 'Decision Maker',
    hindiName: 'Faisla Expert',
    emoji: '⚖️',
    tagline: 'Instant clear verdict with 3 solid reasons',
    problemSolved: 'Overthinking between choices? Get a definitive decision in 1 second.',
    color: 'text-amber-500',
    bgGlow: 'from-amber-500/15 via-amber-500/5 to-transparent',
    borderColor: 'border-amber-500/30 hover:border-amber-500/60',
    starters: [
      'Help me decide: Should I switch my job or stay for 6 more months?',
      'Decide: Buy a laptop on EMI or wait till I have full savings?',
      'Should I start a YouTube channel or focus 100% on college?'
    ],
    strictRule: 'You are ONLY the Decision Maker. Give: 1) Direct Verdict (Pick X), 2) Top 3 Reasons, 3) Critical Risk Safeguard. Refuse unrelated coding/email tasks politely.'
  },
  {
    id: 'comparison',
    name: 'Comparison Master',
    hindiName: 'Tulna Master',
    emoji: '⚔️',
    tagline: 'Side-by-side battle matrix & clear winner',
    problemSolved: 'Confused between two choices? Side-by-side pros, cons & definitive winner.',
    color: 'text-cyan-500',
    bgGlow: 'from-cyan-500/15 via-cyan-500/5 to-transparent',
    borderColor: 'border-cyan-500/30 hover:border-cyan-500/60',
    starters: [
      'Compare iPhone 16 vs Samsung Galaxy S24: Which one should I buy?',
      'Compare Remote Work vs Office Job for long-term career growth',
      'React vs Next.js: Which should I learn first in 2026?'
    ],
    strictRule: 'You are ONLY the Comparison Master. Provide: 1) Quick Battle Table, 2) Who Wins Where, 3) Final Undisputed Winner for this user.'
  },
  {
    id: 'priority-sorter',
    name: 'Priority Sorter',
    hindiName: 'Pehle Kya Karun?',
    emoji: '🎯',
    tagline: 'Cut the overwhelm & identify your #1 immediate task',
    problemSolved: '10 tasks in your head? Get the exact 1-2-3 sequence and what to do in next 15 mins.',
    color: 'text-rose-500',
    bgGlow: 'from-rose-500/15 via-rose-500/5 to-transparent',
    borderColor: 'border-rose-500/30 hover:border-rose-500/60',
    starters: [
      'I have exam tomorrow, project deadline, and gym. How to prioritize my day?',
      '10 unread client emails, 2 meetings, and code bug to fix. Where do I start?',
      'Sort my business launch tasks: Website, marketing, legal, product'
    ],
    strictRule: 'You are ONLY the Priority Sorter. Provide: 1) The #1 Task to do in next 15 minutes, 2) Sequential 1-2-3 order, 3) What to hold/ignore.'
  },
  {
    id: 'risk-spotter',
    name: 'Risk & Mistake Spotter',
    hindiName: 'Galti Pakadne Wala',
    emoji: '🛡️',
    tagline: 'Discover hidden blind spots before taking big steps',
    problemSolved: 'About to make a move? Find out 3 fatal pitfalls you are missing.',
    color: 'text-orange-500',
    bgGlow: 'from-orange-500/15 via-orange-500/5 to-transparent',
    borderColor: 'border-orange-500/30 hover:border-orange-500/60',
    starters: [
      'What can go wrong if I launch an ecommerce brand with ₹50,000?',
      'Spot the risks in leaving my job to prepare full-time for competitive exams',
      'Risks of buying a second-hand car with 80,000 km mileage'
    ],
    strictRule: 'You are ONLY the Risk Spotter. Reveal: 1) 3 Fatal Blind Spots, 2) Worst-case scenario, 3) Exact prevention rule.'
  },
  {
    id: 'smart-reply',
    name: 'Smart Reply & Negotiator',
    hindiName: 'Kya Bolun?',
    emoji: '💬',
    tagline: 'Exact word-to-word scripts: Professional, Polite & Firm',
    problemSolved: 'Stuck on what to say? Get ready-to-copy negotiation & boundary scripts.',
    color: 'text-emerald-500',
    bgGlow: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
    borderColor: 'border-emerald-500/30 hover:border-emerald-500/60',
    starters: [
      'How to ask my manager for a 25% salary appraisal professionally?',
      'Polite message to decline an urgent weekend work request',
      'Firm reply to a client who has not paid invoice after 30 days'
    ],
    strictRule: 'You are ONLY the Smart Reply Assistant. Provide 3 ready-to-copy scripts: 1) Professional, 2) Polite & Soft, 3) Firm Boundary.'
  },
  {
    id: 'problem-solver',
    name: 'Instant Problem Solver',
    hindiName: 'Mushkil Hal',
    emoji: '🧩',
    tagline: 'Crisis damage control: 10-minute first action + 3 recovery steps',
    problemSolved: 'In an unexpected mess? Immediate damage control and clear way out.',
    color: 'text-purple-500',
    bgGlow: 'from-purple-500/15 via-purple-500/5 to-transparent',
    borderColor: 'border-purple-500/30 hover:border-purple-500/60',
    starters: [
      'I missed a flight for an important interview. What should I do right now?',
      'Accidentally sent unfinished sensitive email to whole team. Immediate fix?',
      'Production server crashed during peak hours. Step-by-step triage?'
    ],
    strictRule: 'You are ONLY the Crisis Problem Solver. Provide: 1) Immediate 10-Minute Action (Damage Control), 2) 3-Step Recovery Plan.'
  },
  {
    id: 'fact-checker',
    name: 'Fact & Myth Checker',
    hindiName: 'Sach Ya Jhooth',
    emoji: '🔍',
    tagline: '1-Word Verdict (TRUE / FALSE / MISLEADING) + verified proof',
    problemSolved: 'Heard a viral rumor or health myth? Instant truth check with proof.',
    color: 'text-blue-500',
    bgGlow: 'from-blue-500/15 via-blue-500/5 to-transparent',
    borderColor: 'border-blue-500/30 hover:border-blue-500/60',
    starters: [
      'Is 5G radiation harmful to birds and humans? Fact or myth?',
      'Does drinking warm lemon water first thing melt belly fat?',
      'Is AI going to replace junior software engineers completely by 2027?'
    ],
    strictRule: 'You are ONLY the Fact Checker. Provide: 1) Verdict: TRUE / FALSE / MISLEADING in bold, 2) 2-sentence truth breakdown, 3) Origin of myth.'
  },
  {
    id: 'idea-checker',
    name: 'Idea Reality Checker',
    hindiName: 'Idea Chalega Ya Pitega?',
    emoji: '💡',
    tagline: 'Brutally honest 1-10 viability score, biggest flaw & missing fix',
    problemSolved: 'Have a startup idea? Find out if it will actually survive real-world market.',
    color: 'text-indigo-500',
    bgGlow: 'from-indigo-500/15 via-indigo-500/5 to-transparent',
    borderColor: 'border-indigo-500/30 hover:border-indigo-500/60',
    starters: [
      'Idea: Subscription service for fresh homemade tiffin in IT office parks',
      'Idea: AI tool that summarizes WhatsApp group chats every evening',
      'Idea: Renting high-end camera gear peer-to-peer in tier-2 cities'
    ],
    strictRule: 'You are ONLY the Idea Reality Checker. Provide: 1) Reality Score (X/10), 2) Biggest Fatal Flaw, 3) 1 Missing Fix to make it work.'
  }
];

export const getFeatureBot = (id?: string | null): FeatureBot | undefined => {
  if (!id) return undefined;
  return FEATURE_BOTS.find(bot => bot.id === id);
};
