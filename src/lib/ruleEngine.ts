import { AnalysisResult, Message, TriageItem } from "./types";

function getText(message: Message): string {
  return [
    message.from,
    message.subject ?? "",
    message.channel_name ?? "",
    message.body,
  ]
    .join(" ")
    .toLowerCase();
}

function containsAny(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(term.toLowerCase()));
}

function getRelatedMessageIds(message: Message, messages: Message[]): number[] {
  const text = getText(message);

  const groups = [
    ["checkout", "payment", "api migration", "rollback", "hotfix"],
    ["series b", "investor", "meridian", "revenue projections", "financials"],
    ["northwind", "arr", "contract", "legal team"],
    ["horizon", "timeline", "client", "phased delivery"],
    ["hybrid policy", "benefits", "provider", "people"],
    ["candidate", "shortlist", "interviews", "vp engineering"],
    ["newsletter", "unsubscribe"],
    ["mum", "dad", "sister", "dinner", "lasagne"],
  ];

  const matchedGroup = groups.find((group) => containsAny(text, group));

  if (!matchedGroup) {
    return [message.id];
  }

  return messages
    .filter((item) => containsAny(getText(item), matchedGroup))
    .map((item) => item.id);
}

function classifyMessage(message: Message, messages: Message[]): TriageItem {
  const text = getText(message);
  const relatedMessageIds = getRelatedMessageIds(message, messages);

  if (
    containsAny(text, [
      "verify",
      "unusual sign-in",
      "secure your account",
      "permanently suspended",
      "verify your identity",
    ]) &&
    containsAny(text, ["http", "https", "token", "link"])
  ) {
    return {
      message_id: message.id,
      issue_title: "Suspicious security message",
      category: "Delegate",
      priority: "High",
      reason_codes: ["SECURITY_RISK", "CLEAR_OWNER_EXISTS", "TIME_SENSITIVE"],
      reasoning:
        "This looks like a phishing or suspicious security message. The CEO should not click the link; IT or security should review it.",
      suggested_owner: "IT / Security",
      drafted_response:
        "Please review this suspicious login message and confirm whether any real account alert exists. Do not click the link.",
      related_message_ids: relatedMessageIds,
      confidence: 0.95,
    };
  }

  if (
    containsAny(text, ["checkout", "live transactions", "payment service", "failures"]) &&
    containsAny(text, ["rollback", "hotfix", "need a decision", "need an answer", "next hour"])
  ) {
    return {
      message_id: message.id,
      issue_title: "Checkout/payment failure decision",
      category: "Decide",
      priority: "Critical",
      reason_codes: ["LIVE_REVENUE_RISK", "TIME_SENSITIVE", "CEO_ONLY_DECISION"],
      reasoning:
        "This affects live customer transactions and requires an urgent rollback versus hotfix decision.",
      suggested_owner: "CEO with CTO / Engineering Lead",
      drafted_response:
        "Please prioritise protecting live transactions. Confirm whether the hotfix has passed basic validation; if not, proceed with rollback.",
      related_message_ids: relatedMessageIds,
      confidence: 0.96,
    };
  }

  if (
    containsAny(text, ["series b", "investor", "meridian", "due diligence"]) &&
    containsAny(text, ["financials", "revenue projections", "meeting", "thursday"])
  ) {
    return {
      message_id: message.id,
      issue_title: "Series B investor due diligence",
      category: "Decide",
      priority: "High",
      reason_codes: ["EXTERNAL_STAKEHOLDER", "TIME_SENSITIVE", "CEO_ONLY_DECISION"],
      reasoning:
        "This is investor-facing and linked to due diligence. The CEO should own the external commitment while delegating preparation of the numbers.",
      suggested_owner: "CEO, with Finance / COO preparing projections",
      drafted_response:
        "Thanks. Thursday works. We will make sure the updated revenue projections are ready before the call.",
      related_message_ids: relatedMessageIds,
      confidence: 0.9,
    };
  }

  if (
    containsAny(text, ["northwind", "arr", "contract", "legal team"]) &&
    containsAny(text, ["accept", "push back", "answer by end of day", "renew", "60k", "120k"])
  ) {
    return {
      message_id: message.id,
      issue_title: "Northwind commercial decision",
      category: "Decide",
      priority: "High",
      reason_codes: [
        "LIVE_REVENUE_RISK",
        "EXTERNAL_STAKEHOLDER",
        "TIME_SENSITIVE",
        "CEO_ONLY_DECISION",
      ],
      reasoning:
        "The commercial terms have changed and the customer expects a response soon, so this needs CEO-level judgement.",
      suggested_owner: "CEO with Sales Lead",
      drafted_response:
        "Let's not accept the revised terms without protecting the economics. Please prepare a counter with a renewal option, onboarding fee, or expansion clause.",
      related_message_ids: relatedMessageIds,
      confidence: 0.9,
    };
  }

  if (
    containsAny(text, ["sign-off", "approval", "provider needs confirmation", "lose the rate"]) &&
    containsAny(text, ["benefits", "package", "provider", "friday"])
  ) {
    return {
      message_id: message.id,
      issue_title: "Benefits package approval",
      category: "Decide",
      priority: "High",
      reason_codes: ["CEO_ONLY_DECISION", "TIME_SENSITIVE", "PEOPLE_RISK"],
      reasoning:
        "This requires CEO approval by a deadline and has employee and cost implications.",
      suggested_owner: "CEO for approval; Head of People for preparation",
      drafted_response:
        "Please send a one-page summary of the benefits package changes, cost impact, employee impact, and risks so I can sign off properly.",
      related_message_ids: relatedMessageIds,
      confidence: 0.88,
    };
  }

  if (containsAny(text, ["hybrid policy", "grumbling", "consultation"])) {
    return {
      message_id: message.id,
      issue_title: "Hybrid policy concern",
      category: "Delegate",
      priority: "Medium",
      reason_codes: ["PEOPLE_RISK", "CLEAR_OWNER_EXISTS"],
      reasoning:
        "This is a people risk that should be handled early, but the first response can be owned by the Head of People.",
      suggested_owner: "Head of People",
      drafted_response:
        "Please prepare a short listening plan for the hybrid policy concerns and bring back the main themes and recommended next steps.",
      related_message_ids: relatedMessageIds,
      confidence: 0.84,
    };
  }

  if (containsAny(text, ["candidate", "shortlist", "interviews", "vp engineering"])) {
    return {
      message_id: message.id,
      issue_title: "VP Engineering hiring process",
      category: "Delegate",
      priority: "Medium",
      reason_codes: ["CLEAR_OWNER_EXISTS"],
      reasoning:
        "The CEO may later interview finalists, but the immediate task is scheduling and coordination.",
      suggested_owner: "Head of People / Executive Assistant",
      drafted_response:
        "Please prioritise the strongest candidates and coordinate first-round intro calls.",
      related_message_ids: relatedMessageIds,
      confidence: 0.84,
    };
  }

  if (
    containsAny(text, [
      "newsletter",
      "unsubscribe",
      "mum",
      "dad",
      "sister",
      "dinner",
      "lasagne",
      "no decision needed",
      "no decisions needed",
      "just keeping you in the loop",
      "fyi",
    ])
  ) {
    return {
      message_id: message.id,
      issue_title: "No CEO action needed",
      category: "Ignore",
      priority: "Low",
      reason_codes: ["FYI_ONLY"],
      reasoning:
        "This is informational, personal, or low-value content and does not require CEO involvement.",
      suggested_owner: "No action",
      drafted_response: "No response needed.",
      related_message_ids: relatedMessageIds,
      confidence: 0.84,
    };
  }

  return {
    message_id: message.id,
    issue_title: "General message",
    category: "Ignore",
    priority: "Low",
    reason_codes: ["FYI_ONLY"],
    reasoning:
      "No clear CEO action, risk, deadline, or delegation need was detected.",
    suggested_owner: "No action",
    drafted_response: "No response needed.",
    related_message_ids: relatedMessageIds,
    confidence: 0.7,
  };
}

export function analyzeMessagesWithRules(messages: Message[]): AnalysisResult {
  const sortedMessages = [...messages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const triageItems = sortedMessages.map((message) =>
    classifyMessage(message, sortedMessages)
  );

  const decisions = triageItems.filter((item) => item.category === "Decide");
  const delegations = triageItems.filter((item) => item.category === "Delegate");
  const ignored = triageItems.filter((item) => item.category === "Ignore");

  const flags = triageItems
    .filter((item) => item.priority === "High" || item.priority === "Critical")
    .map((item) => ({
      title: item.issue_title,
      severity: item.priority,
      explanation: item.reasoning,
      related_message_ids: item.related_message_ids,
    }));

  return {
    daily_briefing: {
      headline: `The CEO has ${decisions.length} decision item(s), ${delegations.length} delegated action(s), and ${flags.length} important flag(s) this morning.`,
      decisions_needed: decisions.map(
        (item) => `${item.issue_title}: ${item.reasoning}`
      ),
      delegated_actions: delegations.map(
        (item) => `${item.issue_title}: delegate to ${item.suggested_owner}.`
      ),
      flags: flags.map((flag) => `${flag.title}: ${flag.explanation}`),
      resolved_or_ignored: ignored.map(
        (item) => `${item.issue_title}: ${item.reasoning}`
      ),
    },
    triage_items: triageItems,
    flags,
  };
}
