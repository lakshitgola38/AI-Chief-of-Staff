# AI Chief of Staff

## 1. Project Overview

This project is a web-based morning triage system that helps a CEO review communications across multiple channels such as email, Slack, and WhatsApp.

The system reads incoming messages, classifies them by required action, highlights important risks, generates draft responses or handoffs, and produces a short daily briefing.

The aim is not to summarise every message. The aim is to reduce the CEO’s communication load into a smaller set of clear decisions, delegations, and risks.

---

## 2. Problem Framing

A CEO receives many messages every morning. Some are important, some are operational, some are personal, and some are simply noise.

The challenge is that important decisions are often hidden inside fragmented communication across different channels.

A useful system should answer:

- Does this require the CEO’s personal attention?
- Can someone else handle it?
- Can it be ignored safely?
- Is there any risk the CEO should know about?
- Are multiple messages actually part of the same issue?

The system therefore classifies messages into three categories:


| Category | Meaning                                           |
| -------- | ------------------------------------------------- |
| Ignore   | No CEO action is needed                           |
| Delegate | Action is needed, but another owner can handle it |
| Decide   | The CEO needs to make or confirm a decision       |


---

## 3. Product Approach

The project is built around one core idea:

```text
The CEO should not receive a longer inbox.
The CEO should receive a shorter decision queue.
```

To support this, the system works at two levels:

### Message-level triage

Every message is classified individually. This keeps the output auditable and makes it clear why each message was handled in a certain way.

### Issue-level briefing

Related messages are grouped into broader issues so the daily briefing stays concise. This avoids repeating the same underlying topic multiple times.

This structure keeps both:

- detailed traceability
- executive-level clarity

---

## 4. System Flow

```mermaid
flowchart TD
    A[Input messages] --> B[Normalize message fields]
    B --> C[Rule-based triage engine]
    C --> D[Optional Gemini semantic analysis]
    D --> E[Rule guardrail merge]
    C --> E
    E --> F[Structured API output]
    F --> G[Dashboard]
    F --> H[n8n workflow demo]
```



The rule engine always runs first. Gemini is optional and improves semantic interpretation when a valid API key is available. If Gemini fails or is unavailable, the system falls back to the rule engine.

---

## 5. Classification Logic

The classification is based on business signals rather than fixed message IDs.

The system looks for signals such as:

- urgency
- explicit decision requests
- financial or commercial impact
- customer or operational risk
- investor or external stakeholder involvement
- people or approval-related issues
- security or suspicious-link patterns
- clear ownership by another function
- explicit no-action or FYI wording
- personal or low-value content

This makes the logic more transferable to new messages.

Example logic:


| Signal                             | Likely Output        |
| ---------------------------------- | -------------------- |
| Live customer or revenue impact    | Decide               |
| External stakeholder deadline      | Decide               |
| Approval or sign-off required      | Decide               |
| Clear owner exists outside the CEO | Delegate             |
| Suspicious link or security alert  | Delegate + Risk flag |
| FYI or newsletter-style content    | Ignore               |
| Personal/non-business message      | Ignore               |


---

## 6. Generalisability

The system is designed to avoid hardcoded message-to-output mapping.

Instead of relying only on specific examples from the sample dataset, the rule engine looks for broader business patterns. This allows the same logic to work when the wording changes.

For example, an urgent technical issue may be described in different ways:

```text
checkout failure
payment disruption
transaction errors
rollback decision
live customer impact
```

The wording may change, but the underlying business signal is similar: there is a live operational risk that may need a decision.

The optional Gemini layer improves this further by helping with semantic interpretation, issue grouping, and drafted response quality.

The intended design is:

```text
Rules handle high-confidence business signals.
Gemini improves flexibility for unseen wording.
The merge layer protects critical classifications.
```

This is not a full production-grade generalisation layer yet, but the architecture is built so the system can be improved without changing the whole application.

---

## 7. Key Features

### Dashboard

The dashboard includes:

- total messages
- unique decision issues
- delegated actions
- ignored/resolved count
- daily briefing
- decision queue
- delegated action cards
- risk flags
- full triage table

### Full Triage Table

Every message includes:

- message ID
- issue title
- category
- priority
- reasoning
- suggested owner
- draft response or handoff
- related message IDs

### Draft Responses and Handoffs

Every message has a draft response or handoff.

This is important because the system should not only classify messages. It should also make the next action easier.

Examples of output types:

- decision note for the CEO
- handoff message for another owner
- security escalation note
- no-response-needed note for ignored items

---

## 8. Gemini and Rule Guardrails

The system supports two modes.

### Rule engine only

```text
rule_engine_only
```

This mode uses deterministic logic. It is stable, explainable, and works without an external API key.

### Gemini with rule guardrails

```text
gemini_with_rule_guardrails
```

This mode uses Gemini for semantic analysis and then merges the result with the rule engine output.

The rule engine protects important cases such as:

- security risks
- live operational risk
- personal messages
- obvious low-value noise
- high-confidence escalation cases

This avoids relying completely on an LLM for critical decisions.

The hybrid approach is useful because:

```text
Rules provide consistency.
Gemini provides flexibility.
Guardrails preserve safety.
```

If Gemini is unavailable, overloaded, or returns invalid output, the API falls back to the rule engine.

---

## 9. Tech Stack


| Area              | Tool                        |
| ----------------- | --------------------------- |
| Frontend          | Next.js                     |
| Language          | TypeScript                  |
| Styling           | Tailwind CSS                |
| Icons             | lucide-react                |
| Backend           | Next.js API routes          |
| Core logic        | Rule-based reasoning engine |
| Optional AI layer | Gemini API                  |
| Automation demo   | n8n                         |
| Testing           | Node.js script              |
| Data              | Local messages.json         |


---

## 10. Project Structure

```text
ai-chief-of-staff/
  scripts/
    test-triage.mjs

  src/
    app/
      api/
        analyze/
          route.ts
        sample-messages/
          route.ts
      page.tsx

    data/
      messages.json

    lib/
      geminiAnalyzer.ts
      mergeResults.ts
      ruleEngine.ts
      types.ts

  README.md
  package.json
```

---

## 11. Main Files

### `src/lib/types.ts`

Defines the core input and output types used across the project.

Key types include:

- `Message`
- `TriageItem`
- `Flag`
- `DailyBriefing`
- `AnalysisResult`

This keeps the dashboard, API routes, rule engine, Gemini layer, and tests aligned.

### `src/lib/ruleEngine.ts`

Contains the deterministic triage logic.

It identifies business signals and returns structured classifications with reasoning, owner, draft response, and related message IDs.

### `src/lib/geminiAnalyzer.ts`

Runs optional Gemini analysis when an API key is available.

It is used to improve semantic understanding and response quality.

### `src/lib/mergeResults.ts`

Combines Gemini output with rule-engine guardrails.

Critical classifications from the rule engine are protected so the LLM cannot weaken important risk handling.

### `src/app/api/analyze/route.ts`

Main analysis API.

It accepts a messages array and returns structured triage output.

### `src/app/page.tsx`

Main dashboard page.

It displays the daily briefing, decisions, delegations, flags, and full triage table.

---

## 12. API Routes

### Sample Messages API

```text
GET /api/sample-messages
```

Returns the local sample dataset.

### Analyze API

```text
POST /api/analyze
```

Expected request body:

```json
{
  "messages": []
}
```

Returns:

```json
{
  "daily_briefing": {
    "headline": "",
    "decisions_needed": [],
    "delegated_actions": [],
    "flags": [],
    "resolved_or_ignored": []
  },
  "triage_items": [],
  "flags": [],
  "mode": "rule_engine_only"
}
```

The mode may also be:

```text
gemini_with_rule_guardrails
```

if Gemini is enabled and available.

---

## 13. How to Run Locally

### Install dependencies

```bash
npm install
```

### Create environment file

Create `.env.local` in the root folder.

For rule-engine-only mode:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash-lite
```

For Gemini mode:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash-lite
```

The app works without a Gemini key because the rule engine is the fallback.

### Start the app

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 14. Testing

Run:

```bash
npm run test:triage
```

The test script checks that:

- the sample messages API works
- the analysis API returns structured output
- all messages are triaged
- required output fields are present
- every message has a drafted response or handoff
- important business risk categories are detected
- the output can be converted into an issue-level briefing

Expected final output:

```text
All triage tests passed.
```

To test the API manually with the real dataset:

```bash
node -e "const messages=require('./src/data/messages.json'); fetch('http://localhost:3000/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages})}).then(r=>r.json()).then(j=>{console.log('Mode:',j.mode); console.log('Headline:',j.daily_briefing.headline); console.log('Triage items:',j.triage_items.length); console.log('Flags:',j.flags.length); if(j.gemini_error) console.log('Gemini error:',j.gemini_error);})"
```

Expected:

```text
Triage items: 20
```

---

## 15. n8n Automation Demo

The n8n workflow demonstrates how the same analysis API could be used in an automated process.

```text
Manual Trigger
  ↓
Get Sample Messages
  ↓
Analyze Messages
  ↓
Clean CEO Briefing
  ↓
Briefing Output
```

To run n8n locally:

```bash
npx n8n
```

Open:

```text
http://localhost:5678
```

The current workflow is a local demo. In a production setting, the first step could be replaced by live integrations such as Gmail, Slack, WhatsApp Business API, CRM systems, or internal webhooks.

---

## 16. Assumptions

I made the following assumptions while building the MVP:

- The CEO wants a short decision briefing, not a full inbox summary.
- Every message should still be classified individually for traceability.
- Draft responses should be suggestions, not automatically sent.
- Some operational items should be delegated even if they are important.
- Security-related items should be flagged and routed to the right owner rather than handled directly by the CEO.
- Live integrations were out of scope for the MVP, so the sample JSON file is used as the input source.

---

## 17. Limitations

This is an MVP, so there are limitations:

- The input is a local dataset rather than live email, Slack, or WhatsApp data.
- The dashboard uses local deterministic analysis for stable rendering.
- The Gemini layer depends on API availability and model reliability.
- No database is currently used.
- No authentication layer is included.
- Draft responses are not sent automatically.
- The n8n workflow is a local demo rather than a deployed automation.
- Some grouping still relies on rule-based business signals.

---

## 18. How I Would Improve It

If I continued building this into a production system, I would improve it in this order:

1. Connect live Gmail, Slack, and WhatsApp sources.
2. Store messages, classifications, and actions in a database.
3. Add authentication and role-based access.
4. Add company-specific owner mapping.
5. Add calendar awareness for scheduling conflicts.
6. Add approval workflows before drafts are sent.
7. Add a feedback loop so the CEO can correct classifications.
8. Improve semantic issue grouping using embeddings or LLM-based clustering.
9. Track model failures, latency, and fallback rates.
10. Add configurable escalation thresholds for different organisations.

---

## 19. Summary

The system is designed to turn fragmented morning communications into a smaller set of decisions, delegations, risks, and ignored noise.

The main design choice was to separate:

```text
message-level auditability
```

from:

```text
issue-level executive briefing
```

This keeps the output useful for the CEO while preserving the reasoning trail behind every classification.