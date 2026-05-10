export type Channel = "email" | "slack" | "whatsapp";

export type Message = {
  id: number;
  channel: Channel;
  from: string;
  to?: string;
  subject?: string;
  channel_name?: string;
  timestamp: string;
  body: string;
};

export type TriageCategory = "Ignore" | "Delegate" | "Decide";

export type Priority = "Low" | "Medium" | "High" | "Critical";

export type ReasonCode =
  | "CEO_ONLY_DECISION"
  | "LIVE_REVENUE_RISK"
  | "EXTERNAL_STAKEHOLDER"
  | "TIME_SENSITIVE"
  | "CLEAR_OWNER_EXISTS"
  | "FYI_ONLY"
  | "SUPERSEDED_BY_LATER_MESSAGE"
  | "RESOLVED_BY_LATER_MESSAGE"
  | "SECURITY_RISK"
  | "PEOPLE_RISK"
  | "PERSONAL_NON_BUSINESS";

export type TriageItem = {
  message_id: number;
  issue_title: string;
  category: TriageCategory;
  priority: Priority;
  reason_codes: ReasonCode[];
  reasoning: string;
  suggested_owner: string;
  drafted_response: string;
  related_message_ids: number[];
  confidence: number;
};

export type Flag = {
  title: string;
  severity: Priority;
  explanation: string;
  related_message_ids: number[];
};

export type DailyBriefing = {
  headline: string;
  decisions_needed: string[];
  delegated_actions: string[];
  flags: string[];
  resolved_or_ignored: string[];
};

export type AnalysisResult = {
  daily_briefing: DailyBriefing;
  triage_items: TriageItem[];
  flags: Flag[];
};