'use client';

import React, { useEffect, useState } from 'react';
import { analyzeProjectRequest } from '@/lib/analyzer';
import { BriefAnalysis, BriefItem, ItemStatus, SavedBrief } from '@/lib/types';

const SAMPLE_REQUESTS = [
  {
    label: 'Vague Request',
    text: 'Hi! Need you to build a modern website quickly for my bakery. Keep it simple and user-friendly. Let me know!',
  },
  {
    label: 'Medium Request',
    text: 'We need a 5-page business website with a contact form and blog. Design should look modern. Target launch is 3 weeks and budget is ₹25,000.',
  },
];

const STATUS_STYLES: Record<ItemStatus, { badge: string; label: string; border: string; cardBg: string }> = {
  confirmed: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    label: 'Confirmed',
    border: 'border-l-4 border-l-emerald-500 border-emerald-200',
    cardBg: 'bg-emerald-50/35 hover:bg-emerald-50/60',
  },
  unclear: {
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    label: 'Unclear',
    border: 'border-l-4 border-l-amber-500 border-amber-200',
    cardBg: 'bg-amber-50/35 hover:bg-amber-50/60',
  },
  missing: {
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    label: 'Missing (To be confirmed)',
    border: 'border-l-4 border-l-rose-500 border-rose-200',
    cardBg: 'bg-rose-50/35 hover:bg-rose-50/60',
  },
};

export default function Home() {
  const [rawRequest, setRawRequest] = useState(SAMPLE_REQUESTS[0].text);
  const [analysis, setAnalysis] = useState<BriefAnalysis>(() =>
    analyzeProjectRequest(SAMPLE_REQUESTS[0].text)
  );
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [copyMode, setCopyMode] = useState<'whatsapp' | 'email'>('whatsapp');
  const [useDeadline, setUseDeadline] = useState(true);
  const [deadlineHours, setDeadlineHours] = useState(48);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [savedBriefs, setSavedBriefs] = useState<SavedBrief[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [clarifications, setClarifications] = useState<Record<string, string>>({});
  const [openClarificationId, setOpenClarificationId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'requirements' | 'brief' | 'checklist' | 'questions'>('requirements');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('briefready_saved');
      if (stored) {
        const parsed: SavedBrief[] = JSON.parse(stored);
        const now = Date.now();
        const updated = parsed.map((b) =>
          b.status === 'waiting' && b.deadlineAt && new Date(b.deadlineAt).getTime() < now
            ? { ...b, status: 'cancelled' as const }
            : b
        );
        setSavedBriefs(updated);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleAnalyze = () => {
    if (!rawRequest.trim()) return;
    setAnalysis(analyzeProjectRequest(rawRequest));
    setActiveQuote(null);
    setCopiedMsg('Brief updated!');
    setTimeout(() => setCopiedMsg(null), 1800);
  };

  const handleLoadSample = (text: string) => {
    setRawRequest(text);
    setAnalysis(analyzeProjectRequest(text));
    setActiveQuote(null);
  };

  const updateItemDetail = (id: string, newDetail: string) => {
    setAnalysis((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, detail: newDetail } : item)),
    }));
  };

  const updateItemStatus = (id: string, newStatus: ItemStatus) => {
    setAnalysis((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, status: newStatus } : item)),
    }));
  };

  const toggleChecklist = (id: string) => {
    setAnalysis((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    }));
  };

  const updateChecklistText = (id: string, text: string) => {
    setAnalysis((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, text } : c)),
    }));
  };

  const addChecklistItem = () => {
    if (!newChecklistText.trim()) return;
    setAnalysis((prev) => ({
      ...prev,
      checklist: [
        ...prev.checklist,
        { id: `chk-${Date.now()}`, text: newChecklistText.trim(), done: false, confirmed: false },
      ],
    }));
    setNewChecklistText('');
  };

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedMsg(label);
    setTimeout(() => setCopiedMsg(null), 2200);
  };

  const buildClientQuestionsText = () => {
    const deadlineDate = new Date(Date.now() + deadlineHours * 3600 * 1000).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const header =
      copyMode === 'email'
        ? `Subject: Quick questions to finalize your project brief\n\nHi,\n\nThanks for reaching out! To make sure we build exactly what you need without any surprises, could you quickly reply with your choices for these ${analysis.questions.length} points?\n\n`
        : `Hi! Thanks for sharing your project idea. Before we start, please reply with your quick choices (just A/B/C) for these ${analysis.questions.length} points:\n\n`;

    const body = analysis.questions
      .map(
        (q, idx) =>
          `${idx + 1}. ${q.question}\n   ${q.options.map((opt, i) => `(${String.fromCharCode(65 + i)}) ${opt}`).join('   ')}`
      )
      .join('\n\n');

    const footer = useDeadline
      ? `\n\nNote: Please share your answers by ${deadlineDate} to hold your project slot. If we don't hear back by then, this request will be automatically closed.`
      : '';

    return `${header}${body}${footer}`;
  };

  const buildFullBriefText = () => {
    const confirmed = analysis.items.filter((i) => i.status === 'confirmed');
    const unclear = analysis.items.filter((i) => i.status === 'unclear');
    const missing = analysis.items.filter((i) => i.status === 'missing');

    return [
      `# ${analysis.projectTitle} (Clarity Score: ${analysis.clarityScore}% — ${analysis.riskLevel} Risk)`,
      `\n## Confirmed Requirements\n${confirmed.map((i) => `- ${i.label}: ${i.detail} (Quote: "${i.sourceQuote || 'N/A'}")`).join('\n') || '- None'}`,
      `\n## Unclear Wording\n${unclear.map((i) => `- ${i.label}: ${i.detail} (Quote: "${i.sourceQuote || 'N/A'}")`).join('\n') || '- None'}`,
      `\n## Missing Decisions (To be confirmed)\n${missing.map((i) => `- ${i.label}: ${i.detail}`).join('\n') || '- None'}`,
      `\n## Deliverables Checklist\n${analysis.checklist.map((c) => `[${c.done ? 'x' : ' '}] ${c.text}`).join('\n')}`,
    ].join('\n');
  };

  const saveBriefWithDeadline = () => {
    const deadlineAt = useDeadline
      ? new Date(Date.now() + deadlineHours * 3600 * 1000).toISOString()
      : null;
    const entry: SavedBrief = {
      id: `brief-${Date.now()}`,
      createdAt: new Date().toISOString(),
      deadlineAt,
      status: 'waiting',
      rawRequest,
      analysis,
    };
    const updated = [entry, ...savedBriefs].slice(0, 5);
    setSavedBriefs(updated);
    localStorage.setItem('briefready_saved', JSON.stringify(updated));
    setCopiedMsg('Brief saved to tracker!');
    setTimeout(() => setCopiedMsg(null), 2200);
  };

  const renderHighlightedRequest = () => {
    if (!activeQuote) return rawRequest;
    const idx = rawRequest.toLowerCase().indexOf(activeQuote.toLowerCase());
    if (idx === -1) return rawRequest;
    const before = rawRequest.slice(0, idx);
    const match = rawRequest.slice(idx, idx + activeQuote.length);
    const after = rawRequest.slice(idx + activeQuote.length);
    return (
      <>
        {before}
        <mark className="bg-yellow-200 text-slate-900 px-1 rounded font-medium">{match}</mark>
        {after}
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-10 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-sm">
              BR
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                BRIEFREADY
                <span className="text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                  Zero-Assumption Scope Guard
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Paste a vague client request &rarr; get an editable brief, quote-locked facts, and client-ready questions.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {copiedMsg && (
              <span className="text-xs font-medium bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-md">
                {copiedMsg}
              </span>
            )}
            <button
              onClick={() => copyText(buildFullBriefText(), 'Full Brief copied!')}
              className="text-xs font-medium px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-100 transition cursor-pointer"
            >
              Copy Full Brief
            </button>
            <button
              onClick={saveBriefWithDeadline}
              className="text-xs font-medium px-3 py-2 rounded-md bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
            >
              Save to Tracker
            </button>
          </div>
        </div>
      </header>

      {/* 5-Step Guided Progress Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2 text-xs">
          {[
            { step: 'Step 1', label: 'Paste Request', tab: 'requirements' as const },
            { step: 'Step 2', label: 'Analyze', tab: 'requirements' as const },
            { step: 'Step 3', label: 'Review Brief', tab: 'brief' as const },
            { step: 'Step 4', label: 'Deliverables', tab: 'checklist' as const },
            { step: 'Step 5', label: 'Client Questions', tab: 'questions' as const },
          ].map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setActiveTab(s.tab)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                activeTab === s.tab && idx >= 2
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700'
              }`}
            >
              <span className={`font-bold ${activeTab === s.tab && idx >= 2 ? 'text-white' : 'text-blue-600'}`}>
                {s.step}
              </span>
              <span>{s.label}</span>
              {idx < 4 && <span className="opacity-50 ml-1">&rarr;</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Workspace */}
      <main id="step-paste" className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Panel: Original Request */}
        <section className="lg:col-span-5 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold text-slate-800">1. Original Client Request</h2>
              <div className="flex gap-1.5">
                {SAMPLE_REQUESTS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => handleLoadSample(s.text)}
                    className="text-xs px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={rawRequest}
              onChange={(e) => setRawRequest(e.target.value)}
              rows={6}
              placeholder="Paste client email, WhatsApp message, or project notes here..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAnalyze}
              className="mt-3 w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
            >
              Analyze Request &rarr;
            </button>
          </div>

          {/* Quote-Locked Source Viewer */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quote-Locked Source View
              </h3>
              {activeQuote && (
                <button
                  onClick={() => setActiveQuote(null)}
                  className="text-xs text-blue-600 hover:underline cursor-pointer"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 p-3 rounded-lg border border-slate-200">
              {renderHighlightedRequest()}
            </p>
            <p className="text-[11px] text-slate-400 mt-2">
              Tip: Click any Confirmed or Unclear card on the right to highlight its exact quote here.
            </p>
          </div>

          {/* Quick Step-by-Step Guide */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              How It Works (Step-by-Step)
            </h3>
            <ol className="text-xs text-slate-600 space-y-2">
              <li className="flex items-start gap-2">
                <span className="h-4 w-4 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span><strong className="text-slate-800">Paste &amp; Analyze:</strong> Paste client message above &rarr; click <em>Analyze Request</em>.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-4 w-4 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span><strong className="text-slate-800">Verify Quotes:</strong> Click any card on the right to highlight its exact quote.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-4 w-4 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span><strong className="text-slate-800">Edit &amp; Clarify:</strong> Edit requirements, change status, or add notes.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="h-4 w-4 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">4</span>
                <span><strong className="text-slate-800">Export &amp; Send:</strong> Open <em>Project Brief</em> or <em>Client Questions</em> tabs to copy/PDF.</span>
              </li>
            </ol>
          </div>

          {/* Local Deadline Tracker */}
          {savedBriefs.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Response Deadline Tracker
              </h3>
              <div className="space-y-2">
                {savedBriefs.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <span className="truncate max-w-[190px] font-medium text-slate-700">
                      {b.rawRequest}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        b.status === 'cancelled'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {b.status === 'cancelled' ? 'Auto-Cancelled' : 'Waiting for Client'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Panel: Editable Brief, Checklist & Questions */}
        <section className="lg:col-span-7 space-y-5">
          {/* Clarity & Scope-Risk Score */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <input
                  value={analysis.projectTitle}
                  onChange={(e) => setAnalysis({ ...analysis, projectTitle: e.target.value })}
                  className="text-lg font-bold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none"
                />
                <p className="text-xs text-slate-500">Click any title, detail, or checklist item to edit inline.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-500">Clarity Score</div>
                  <div className="text-lg font-bold text-slate-900">{analysis.clarityScore}%</div>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                    analysis.riskLevel === 'Low'
                      ? 'bg-emerald-100 text-emerald-800'
                      : analysis.riskLevel === 'Medium'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {analysis.riskLevel} Scope Risk
                </span>
              </div>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  analysis.riskLevel === 'Low'
                    ? 'bg-emerald-500'
                    : analysis.riskLevel === 'Medium'
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${analysis.clarityScore}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-medium">
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                {analysis.items.filter((i) => i.status === 'confirmed').length} Confirmed
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                {analysis.items.filter((i) => i.status === 'unclear').length} Unclear
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                {analysis.items.filter((i) => i.status === 'missing').length} Missing
              </span>
            </div>
          </div>

          {/* Right Panel Navigation Tabs */}
          <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
            {[
              { id: 'requirements' as const, label: `Requirements (${analysis.items.length})` },
              { id: 'brief' as const, label: 'Project Brief' },
              { id: 'checklist' as const, label: `Checklist (${analysis.checklist.length})` },
              { id: 'questions' as const, label: `Client Questions (${analysis.questions.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[120px] text-xs font-semibold py-2 px-3 rounded-lg transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Brief Items (Confirmed / Unclear / Missing) */}
          {activeTab === 'requirements' && (
          <div id="step-brief" className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-slate-800">
              Step 3 &amp; 4. Review Brief &amp; Resolve Missing Info
            </h2>
            <div className="space-y-2">
              {analysis.items.map((item: BriefItem, idx: number) => {
                const style = STATUS_STYLES[item.status];
                const animClass = idx % 2 === 0 ? 'animate-slide-left' : 'animate-slide-right';
                return (
                  <div
                    key={item.id}
                    onClick={() => item.sourceQuote && setActiveQuote(item.sourceQuote)}
                    style={{ animationDelay: `${idx * 90}ms` }}
                    className={`p-2.5 rounded-lg border transition cursor-pointer ${style.border} ${style.cardBg} ${animClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${style.badge}`}>
                          {style.label}
                        </span>
                        {item.priority && (
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                              item.priority === 'High'
                                ? 'bg-rose-200 text-rose-900'
                                : item.priority === 'Medium'
                                ? 'bg-amber-200 text-amber-900'
                                : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {item.priority} Priority
                          </span>
                        )}
                        <span className="text-xs font-semibold text-slate-800">{item.label}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.sourceQuote) setActiveQuote(item.sourceQuote);
                          }}
                          disabled={!item.sourceQuote}
                          className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-blue-400 text-slate-700 disabled:opacity-40 cursor-pointer"
                        >
                          View Quote
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const input = document.getElementById(`edit-${item.id}`) as HTMLInputElement | null;
                            input?.focus();
                          }}
                          className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-blue-400 text-slate-700 cursor-pointer"
                        >
                          Edit
                        </button>
                        <select
                          value={item.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateItemStatus(item.id, e.target.value as ItemStatus)}
                          className="text-[11px] border border-slate-300 rounded px-1.5 py-0.5 bg-white"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="unclear">Unclear</option>
                          <option value="missing">Missing</option>
                        </select>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenClarificationId(openClarificationId === item.id ? null : item.id);
                          }}
                          className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-blue-400 text-blue-700 cursor-pointer"
                        >
                          + Add Clarification
                        </button>
                      </div>
                    </div>
                    <input
                      id={`edit-${item.id}`}
                      value={item.detail}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateItemDetail(item.id, e.target.value)}
                      placeholder="Edit requirement..."
                      className="w-full text-sm text-slate-800 bg-white/70 rounded px-2 py-1 border border-transparent focus:border-blue-400 focus:bg-white focus:outline-none"
                    />
                    {(openClarificationId === item.id || clarifications[item.id]) && (
                      <input
                        value={clarifications[item.id] || ''}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setClarifications((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Add clarification note for client/team..."
                        className="mt-1.5 w-full text-xs text-slate-700 bg-white rounded px-2 py-1 border border-blue-200 focus:border-blue-400 focus:outline-none"
                      />
                    )}
                    {item.sourceQuote && (
                      <div className="mt-1.5 text-xs text-slate-600 flex items-center gap-2">
                        <span className="italic">&ldquo;{item.sourceQuote}&rdquo;</span>
                        {item.quoteVerified && (
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                            Verified Quote
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          )}

          {/* Professional Project Brief Document Preview */}
          {activeTab === 'brief' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
                  Project Brief
                </div>
                <div className="text-base font-bold text-slate-900">
                  Project: {analysis.projectTitle}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(buildFullBriefText(), 'Project Brief copied!')}
                  className="text-xs font-medium px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                >
                  Copy Brief
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="text-xs font-medium px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer"
                >
                  Download PDF
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                    <th className="py-2 pr-3 font-semibold">Requirement</th>
                    <th className="py-2 px-3 font-semibold">Status</th>
                    <th className="py-2 pl-3 font-semibold">Notes / Clarification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.items.map((item) => (
                    <tr key={`doc-${item.id}`} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-medium text-slate-800">{item.label}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.status === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.status === 'unclear'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {item.status === 'confirmed'
                            ? 'Confirmed'
                            : item.status === 'unclear'
                            ? 'Needs clarification'
                            : 'Missing'}
                        </span>
                      </td>
                      <td className="py-2 pl-3 text-slate-600">
                        {clarifications[item.id] ? clarifications[item.id] : item.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )}

          {/* Editable Deliverables Checklist */}
          {activeTab === 'checklist' && (
          <div id="step-checklist" className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">Step 4. Editable Deliverables Checklist</h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {analysis.checklist.filter((c) => c.done).length} / {analysis.checklist.length} Done
              </span>
            </div>
            <div className="space-y-2">
              {analysis.checklist.map((chk) => (
                <div
                  key={chk.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-50/80 border border-slate-200 hover:border-blue-300 transition"
                >
                  <input
                    type="checkbox"
                    checked={chk.done}
                    onChange={() => toggleChecklist(chk.id)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <input
                    value={chk.text}
                    onChange={(e) => updateChecklistText(chk.id, e.target.value)}
                    className={`flex-1 text-sm bg-transparent border-b border-transparent focus:border-blue-400 focus:outline-none ${
                      chk.done ? 'line-through text-slate-400' : 'text-slate-800'
                    }`}
                  />
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      chk.confirmed
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {chk.confirmed ? 'Confirmed' : 'To be confirmed'}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                value={newChecklistText}
                onChange={(e) => setNewChecklistText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addChecklistItem()}
                placeholder="Add deliverable item..."
                className="flex-1 text-xs rounded-md border border-slate-300 px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={addChecklistItem}
                className="text-xs font-medium px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                + Add
              </button>
            </div>
          </div>
          )}

          {/* Client-Friendly Multiple-Choice Questions + Response Deadline */}
          {activeTab === 'questions' && (
          <div id="step-questions" className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-800">
                4. Client Questions (Jargon-Free Multiple Choice)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCopyMode('whatsapp')}
                  className={`text-xs px-2.5 py-1 rounded cursor-pointer ${
                    copyMode === 'whatsapp' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  WhatsApp / Chat
                </button>
                <button
                  onClick={() => setCopyMode('email')}
                  className={`text-xs px-2.5 py-1 rounded cursor-pointer ${
                    copyMode === 'email' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Email
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {analysis.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 hover:border-blue-300 transition space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <span className="h-5 w-5 rounded-md bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        Q{idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{q.question}</div>
                        <div className="text-[11px] text-slate-500">{q.reason}</div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        q.priority === 'High'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {q.priority} Priority
                    </span>
                  </div>
                  <div className="pl-7 flex flex-wrap gap-2">
                    {q.options.map((opt, i) => {
                      const isSelected = selectedOptions[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [q.id]: isSelected ? '' : opt,
                            }))
                          }
                          className={`text-xs border px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 font-medium shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-blue-50/40'
                          }`}
                        >
                          <span className="font-bold opacity-80">{String.fromCharCode(65 + i)}.</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Response Deadline Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useDeadline}
                  onChange={(e) => setUseDeadline(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Include Response Deadline (Auto-Cancel if no reply in</span>
                <select
                  value={deadlineHours}
                  onChange={(e) => setDeadlineHours(Number(e.target.value))}
                  className="border border-slate-300 rounded px-1.5 py-0.5 bg-white"
                >
                  <option value={24}>24 hrs</option>
                  <option value={48}>48 hrs</option>
                  <option value={72}>72 hrs</option>
                </select>
                <span>)</span>
              </label>

              <button
                onClick={() => copyText(buildClientQuestionsText(), 'Client Questions copied!')}
                className="text-xs font-semibold px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
              >
                Copy Client Questions
              </button>
            </div>
          </div>
          )}
        </section>
      </main>
    </div>
  );
}
