import { BriefAnalysis, BriefItem, ChecklistItem, ClientQuestion } from './types';

const VAGUE_TERMS: { term: string; meaning: string; question: string; options: string[] }[] = [
  {
    term: 'modern',
    meaning: 'Subjective visual style—needs reference sites or design direction.',
    question: 'What visual style do you mean by "modern"?',
    options: ['Minimal & clean (like Apple/Stripe)', 'Bold & colorful', 'I have 2–3 reference links to share'],
  },
  {
    term: 'simple',
    meaning: 'Unclear scope—could mean 1 page or 5 pages with basic layout.',
    question: 'When you say "simple", how many pages or screens do you expect?',
    options: ['1-page landing page', '3–5 standard pages (Home, About, Services, Contact)', 'Not sure yet—need your recommendation'],
  },
  {
    term: 'quickly',
    meaning: 'No concrete deadline—needs an exact target date.',
    question: 'What is your exact target launch date?',
    options: ['Within 1 week', 'Within 2–3 weeks', 'Flexible, just need an estimate'],
  },
  {
    term: 'asap',
    meaning: 'Urgent wording without a specific date or milestone.',
    question: 'What is the hard deadline for "ASAP" delivery?',
    options: ['Within 3–5 days (rush)', 'Within 2 weeks', 'This month'],
  },
  {
    term: 'fast',
    meaning: 'Could refer to delivery speed or website loading performance.',
    question: 'Does "fast" mean quick delivery, fast page speed, or both?',
    options: ['Quick delivery date', 'High page-speed performance', 'Both'],
  },
  {
    term: 'user-friendly',
    meaning: 'General UX goal without specific user flows or accessibility needs.',
    question: 'Who is the main audience so we can design the simplest flow for them?',
    options: ['Mobile-first everyday consumers', 'B2B / corporate clients', 'Internal team members'],
  },
];

/**
 * Deterministic quote verifier: ensures any cited quote actually exists
 * in the original pasted request (case-insensitive substring check).
 */
export function verifyQuoteInText(rawText: string, quote?: string): boolean {
  if (!quote || !quote.trim()) return false;
  return rawText.toLowerCase().includes(quote.trim().toLowerCase());
}

/**
 * Rule-based + quote-locked analyzer that works offline with zero hallucinations.
 * Never invents unstated requirements; marks missing decisions as "To be confirmed".
 */
export function analyzeProjectRequest(rawText: string): BriefAnalysis {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const sentences = text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: BriefItem[] = [];
  const checklist: ChecklistItem[] = [];
  const questions: ClientQuestion[] = [];
  let idCounter = 1;
  const nextId = (prefix: string) => `${prefix}-${idCounter++}`;

  const findQuote = (keywords: string[]): string | undefined => {
    for (const sentence of sentences) {
      const sLower = sentence.toLowerCase();
      if (keywords.some((k) => sLower.includes(k))) {
        return sentence;
      }
    }
    return undefined;
  };

  // Detect a short project topic for context-aware questions (e.g., "bakery website")
  const topicMatch = text.match(/\b(?:for\s+(?:my|our|a)\s+)([a-z0-9\s]{2,25}?)(?:\.|,|!|\?|$)/i);
  const projectContext = topicMatch
    ? `the ${topicMatch[1].trim()}`
    : lower.includes('mobile app')
    ? 'your mobile app'
    : lower.includes('website') || lower.includes('site')
    ? 'your website'
    : 'this project';

  // 1. Detect Confirmed Deliverables / Features
  const deliverablePatterns: { keywords: string[]; label: string; category: BriefItem['category'] }[] = [
    { keywords: ['website', 'web app', 'landing page', 'site', 'portfolio', 'store', 'ecommerce'], label: 'Website / Web Application', category: 'Deliverable' },
    { keywords: ['mobile app', 'ios', 'android', 'app'], label: 'Mobile Application', category: 'Deliverable' },
    { keywords: ['contact form', 'form', 'inquiry', 'booking'], label: 'Contact / Lead Form', category: 'Feature' },
    { keywords: ['login', 'signup', 'auth', 'dashboard', 'admin'], label: 'User Auth / Dashboard', category: 'Feature' },
    { keywords: ['payment', 'checkout', 'stripe', 'razorpay', 'cart'], label: 'Payment / Checkout', category: 'Feature' },
    { keywords: ['blog', 'cms', 'articles'], label: 'Blog / CMS', category: 'Feature' },
  ];

  for (const pat of deliverablePatterns) {
    const quote = findQuote(pat.keywords);
    if (quote) {
      items.push({
        id: nextId('item'),
        category: pat.category,
        label: pat.label,
        detail: `Explicitly requested in client message.`,
        status: 'confirmed',
        sourceQuote: quote,
        quoteVerified: verifyQuoteInText(text, quote),
      });
      checklist.push({
        id: nextId('chk'),
        text: `Build ${pat.label} (scope to be finalized)`,
        done: false,
        confirmed: true,
      });
    }
  }

  // 2. Detect explicit timeline or budget if stated with numbers/dates
  const dateQuote = sentences.find((s) =>
    /\b(\d+\s*(days?|weeks?|months?)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|monday|tuesday|wednesday|thursday|friday|\d{1,2}\/\d{1,2})\b/i.test(s)
  );
  if (dateQuote) {
    items.push({
      id: nextId('item'),
      category: 'Timeline',
      label: 'Target Timeline',
      detail: 'Timeline mentioned in request.',
      status: 'confirmed',
      sourceQuote: dateQuote,
      quoteVerified: verifyQuoteInText(text, dateQuote),
    });
  }

  const budgetQuote = sentences.find((s) => /(\$|₹|rs\.?|inr|usd|budget)\s*\d+/i.test(s));
  if (budgetQuote) {
    items.push({
      id: nextId('item'),
      category: 'Budget',
      label: 'Budget Range',
      detail: 'Budget figure stated in request.',
      status: 'confirmed',
      sourceQuote: budgetQuote,
      quoteVerified: verifyQuoteInText(text, budgetQuote),
    });
  }

  // 3. Flag Vague / Unclear Terms
  for (const v of VAGUE_TERMS) {
    const regex = new RegExp(`\\b${v.term}\\b`, 'i');
    const match = text.match(regex);
    if (match) {
      const quote = findQuote([v.term]) || match[0];
      items.push({
        id: nextId('item'),
        category: 'Constraint',
        label: `Vague term: "${match[0]}"`,
        detail: v.meaning,
        status: 'unclear',
        sourceQuote: quote,
        quoteVerified: verifyQuoteInText(text, quote),
      });
      questions.push({
        id: nextId('q'),
        priority: 'High',
        question: v.question,
        options: v.options,
        reason: `Clarifies "${match[0]}" in your request.`,
      });
    }
  }

  // 4. Identify Missing Critical Decisions ("To be confirmed")
  const hasPages = /\b(\d+\s*pages?|home|about|contact|landing)\b/i.test(lower);
  if (!hasPages) {
    items.push({
      id: nextId('item'),
      category: 'Deliverable',
      label: 'Exact Page / Screen Count',
      detail: 'To be confirmed',
      status: 'missing',
      priority: 'High',
    });
    checklist.push({
      id: nextId('chk'),
      text: 'Confirm exact page/screen list (To be confirmed)',
      done: false,
      confirmed: false,
    });
    if (!questions.some((q) => q.question.toLowerCase().includes('pages'))) {
      questions.push({
        id: nextId('q'),
        priority: 'High',
        question: `How many pages or screens do you need for ${projectContext}?`,
        options: ['1-page landing', '3–5 pages', '6+ pages / custom'],
        reason: 'Defines overall build effort.',
      });
    }
  }

  const hasContentOwner = /\b(content|copy|text|images|logo|branding)\b/i.test(lower);
  if (!hasContentOwner) {
    items.push({
      id: nextId('item'),
      category: 'Responsibility',
      label: 'Content & Assets Ownership',
      detail: 'To be confirmed (who provides text, images, logo)',
      status: 'missing',
      priority: 'High',
    });
    checklist.push({
      id: nextId('chk'),
      text: 'Receive text, images & logo from client (To be confirmed)',
      done: false,
      confirmed: false,
    });
    questions.push({
      id: nextId('q'),
      priority: 'High',
      question: 'Who will provide the text, images, and logo?',
      options: ['I will provide everything', 'I need help writing/sourcing content', 'Partially ready'],
      reason: 'Prevents project delays waiting for content.',
    });
  }

  if (!dateQuote) {
    items.push({
      id: nextId('item'),
      category: 'Timeline',
      label: 'Exact Launch Deadline',
      detail: 'To be confirmed',
      status: 'missing',
      priority: 'High',
    });
    if (!questions.some((q) => q.question.toLowerCase().includes('deadline') || q.question.toLowerCase().includes('launch'))) {
      questions.push({
        id: nextId('q'),
        priority: 'High',
        question: `What is your target launch date for ${projectContext}?`,
        options: ['Within 1 week', 'Within 2–4 weeks', 'Flexible'],
        reason: 'Sets realistic delivery milestones.',
      });
    }
  }

  if (!budgetQuote) {
    items.push({
      id: nextId('item'),
      category: 'Budget',
      label: 'Budget & Payment Terms',
      detail: 'To be confirmed',
      status: 'missing',
      priority: 'Medium',
    });
    questions.push({
      id: nextId('q'),
      priority: 'Medium',
      question: `What budget range are you targeting for ${projectContext}?`,
      options: ['Starter / MVP budget', 'Standard business budget', 'Need a quote based on scope'],
      reason: 'Aligns scope with expected investment.',
    });
  }

  // Fallback if nothing was confirmed at all
  if (!items.some((i) => i.status === 'confirmed')) {
    items.unshift({
      id: nextId('item'),
      category: 'Deliverable',
      label: 'Core Project Deliverable',
      detail: 'To be confirmed — request is too brief to confirm exact deliverables.',
      status: 'missing',
    });
  }

  // Calculate Clarity & Scope-Risk Score
  const confirmedCount = items.filter((i) => i.status === 'confirmed').length;
  const unclearCount = items.filter((i) => i.status === 'unclear').length;
  const missingCount = items.filter((i) => i.status === 'missing').length;
  const total = Math.max(1, confirmedCount + unclearCount + missingCount);
  const rawScore = Math.round(((confirmedCount * 1 + unclearCount * 0.3) / total) * 100);
  const clarityScore = Math.min(95, Math.max(10, rawScore));
  const riskLevel: BriefAnalysis['riskLevel'] =
    clarityScore >= 70 ? 'Low' : clarityScore >= 40 ? 'Medium' : 'High';

  return {
    projectTitle: 'Draft Project Brief',
    clarityScore,
    riskLevel,
    items,
    checklist,
    questions: questions.slice(0, 5),
  };
}
