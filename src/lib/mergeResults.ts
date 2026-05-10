import { AnalysisResult, TriageItem } from "./types";

function shouldProtectRuleItem(item: TriageItem): boolean {
  return (
    item.priority === "Critical" ||
    item.reason_codes.includes("SECURITY_RISK") ||
    item.reason_codes.includes("PERSONAL_NON_BUSINESS")
  );
}

function mergeReasonCodes(aiItem: TriageItem, ruleItem: TriageItem) {
  return Array.from(new Set([...aiItem.reason_codes, ...ruleItem.reason_codes]));
}

export function mergeGeminiWithRuleGuardrails(
  geminiResult: AnalysisResult,
  ruleResult: AnalysisResult
): AnalysisResult {
  const finalItems = [...geminiResult.triage_items];

  for (const ruleItem of ruleResult.triage_items) {
    const existingIndex = finalItems.findIndex(
      (item) => item.message_id === ruleItem.message_id
    );

    if (existingIndex === -1) {
      finalItems.push(ruleItem);
      continue;
    }

    const geminiItem = finalItems[existingIndex];

    if (shouldProtectRuleItem(ruleItem)) {
      finalItems[existingIndex] = {
        ...geminiItem,
        category: ruleItem.category,
        priority: ruleItem.priority,
        reason_codes: mergeReasonCodes(geminiItem, ruleItem),
        reasoning: ruleItem.reasoning,
        suggested_owner: ruleItem.suggested_owner,
        drafted_response: ruleItem.drafted_response,
        related_message_ids: Array.from(
          new Set([...geminiItem.related_message_ids, ...ruleItem.related_message_ids])
        ).sort((a, b) => a - b),
        confidence: Math.max(geminiItem.confidence, ruleItem.confidence),
      };
    }
  }

  const protectedFlags = ruleResult.flags.filter(
    (flag) => flag.severity === "Critical" || flag.severity === "High"
  );

  const finalFlags = [...geminiResult.flags];

  for (const ruleFlag of protectedFlags) {
    const exists = finalFlags.some((flag) => flag.title === ruleFlag.title);

    if (!exists) {
      finalFlags.push(ruleFlag);
    }
  }

  const decisions = finalItems.filter((item) => item.category === "Decide");
  const delegations = finalItems.filter((item) => item.category === "Delegate");
  const ignored = finalItems.filter((item) => item.category === "Ignore");

  return {
    daily_briefing: {
      headline: `The CEO has ${decisions.length} decision item(s), ${delegations.length} delegated action(s), and ${finalFlags.length} important flag(s) this morning.`,
      decisions_needed: decisions.map(
        (item) => `${item.issue_title}: ${item.reasoning}`
      ),
      delegated_actions: delegations.map(
        (item) => `${item.issue_title}: delegate to ${item.suggested_owner}.`
      ),
      flags: finalFlags.map((flag) => `${flag.title}: ${flag.explanation}`),
      resolved_or_ignored: ignored.map(
        (item) => `${item.issue_title}: ${item.reasoning}`
      ),
    },
    triage_items: finalItems.sort((a, b) => a.message_id - b.message_id),
    flags: finalFlags,
  };
}