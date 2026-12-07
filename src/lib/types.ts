export type ItemStatus = 'confirmed' | 'unclear' | 'missing';

export interface BriefItem {
  id: string;
  category: 'Deliverable' | 'Feature' | 'Constraint' | 'Timeline' | 'Responsibility' | 'Budget';
  label: string;
  detail: string;
  status: ItemStatus;
  priority?: 'High' | 'Medium' | 'Low';
  sourceQuote?: string;
  quoteVerified?: boolean;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  confirmed: boolean;
}

export interface ClientQuestion {
  id: string;
  priority: 'High' | 'Medium';
  question: string;
  options: string[];
  reason: string;
}

export interface BriefAnalysis {
  projectTitle: string;
  clarityScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  items: BriefItem[];
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
}

export interface SavedBrief {
  id: string;
  createdAt: string;
  deadlineAt: string | null;
  status: 'waiting' | 'cancelled' | 'confirmed';
  rawRequest: string;
  analysis: BriefAnalysis;
}
