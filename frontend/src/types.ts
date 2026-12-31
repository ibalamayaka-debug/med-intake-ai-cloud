export type TriageLevel = "urgent" | "soon" | "routine";

export interface FollowupQuestion {
  question: string;
  clinical_purpose: string;
  category: string;
  quick_replies: string[];
}

export interface TermMapping {
  colloquial: string;
  medical_term: string;
  english_term: string;
  significance: string;
}

export interface HpiOpqrst {
  onset: string;
  provocation_palliation: string;
  quality: string;
  radiation: string;
  severity: string;
  timing: string;
  pertinent_positives: string[];
  pertinent_negatives: string[];
}

export interface DifferentialItem {
  condition: string;
  likelihood: string;
  rationale: string;
}

export interface MedicalRecord {
  triage_level: TriageLevel;
  triage_label: string;
  recommended_department: string;
  red_flags: string[];
  chief_complaint: string;
  term_mappings: TermMapping[];
  hpi_opqrst: HpiOpqrst;
  hpi_narrative: string;
  pmh_meds_allergies: {
    past_history: string;
    medications: string;
    allergies: string;
  };
  completeness: {
    score: number;
    collected: string[];
    missing: string[];
  };
  differential_reference: DifferentialItem[];
  suggested_workup: string[];
}

export interface ConsultResponsePayload {
  assistant_reply: string;
  followup_questions: FollowupQuestion[];
  medical_record: MedicalRecord;
}

export interface UiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  followups?: FollowupQuestion[];
  modelUsed?: string;
  latencyMs?: number;
}
