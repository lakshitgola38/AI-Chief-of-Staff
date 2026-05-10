# AI Chief of Staff: CEO Morning Triage System

## Overview

AI Chief of Staff is a web-based morning triage system designed for a busy CEO receiving fragmented communications across email, Slack, and WhatsApp.

The system analyses incoming messages, separates noise from meaningful action, identifies which items require CEO attention, drafts responses or handoffs, surfaces risks, and produces a concise daily briefing.

The goal of this project is not to build a generic inbox summariser. The goal is to build a decision-focused operating layer that helps the CEO understand:

- What requires their personal decision
- What can be delegated
- What can be safely ignored
- What risks need visibility
- What changed, superseded, or resolved earlier information

The key product idea is simple:

> The CEO should not read more messages. The CEO should see fewer, better decisions.

---

## Problem

A CEO receives multiple communications every morning across different channels. These messages often include a mix of:

- Investor requests
- Internal operational updates
- Engineering incidents
- Client delivery concerns
- Hiring coordination
- Commercial deal updates
- People/team issues
- Personal messages
- Newsletters and low-value noise
- Security or phishing risks

A simple message summary is not enough because the CEO does not need every message repeated back to them. They need a system that can identify which issues change what they need to do today.

This system solves that by classifying every message into one of three categories:

| Category | Meaning |
|---|---|
| Ignore | No CEO involvement needed |
| Delegate | Action is needed, but another owner should handle it |
| Decide | CEO must act personally |

---

## Core Design Philosophy

Quality of thinking matters more than completeness.

This project is built around CEO attention allocation, not inbox completion.

The system first classifies every message individually for auditability. Then it compresses related messages into issue-level summaries for the CEO briefing. This prevents repeated alerts for the same underlying issue while preserving the full message-level trail.

For example:

- Multiple investor messages are grouped into one Series B due diligence issue
- Earlier engineering updates are linked to the later checkout/payment failure
- Northwind deal updates are linked into one commercial decision
- Resolved Horizon messages are removed from the active CEO decision queue
- A suspicious login email is treated as a security delegation, not a CEO decision

The operating question behind every classification is:

> Does this message change what the CEO needs to do today?

---

## Key Features

### 1. Message Triage

Every message is classified as one of:

- Ignore
- Delegate
- Decide

Each triage item includes:

- Message ID
- Issue title
- Category
- Priority
- Reason codes
- Human-readable reasoning
- Suggested owner
- Draft response or handoff
- Related message IDs
- Confidence score

This ensures every message has a clear explanation and action path.

---

### 2. Daily CEO Briefing

The dashboard produces an executive briefing that summarises:

- Main CEO decisions
- Delegated actions
- Key risk flags
- Ignored or resolved items

The briefing is designed to be read quickly without requiring the CEO to inspect every message.

---

### 3. Draft Responses and Handoffs

Every message includes a drafted response or handoff.

Examples:

- CEO decision items receive a suggested response or decision note
- Delegated items receive a handoff draft for the relevant owner
- Ignored items receive a no-response-needed note for traceability

This directly supports the requirement that every message includes:

- which category it belongs to
- why it belongs there
- what response or handoff should happen

---

### 4. Risk Flags

The system surfaces business risks such as:

- Live revenue/customer risk
- Investor risk
- Security/phishing risk
- Commercial contract risk
- People/employee risk
- Client delivery risk

Flags are separate from triage category.

For example, a phishing email is not a CEO decision, but it is still a high-priority risk flag and should be delegated to IT/security.

---

### 5. Issue-Level Deduplication

The backend classifies all messages individually. The dashboard and n8n workflow then deduplicate related items into issue-level briefing cards.

This means the system supports both:

- Full message traceability
- Clean executive-level briefing

Example:

```text
Message-level audit:
Message 1  → Series B investor due diligence
Message 10 → Series B investor due diligence
Message 18 → Series B investor due diligence

CEO briefing:
One Series B investor due diligence issue
```

This prevents the CEO from seeing the same issue repeated multiple times while still keeping the full trail available.

---

### 6. Gemini + Rule Guardrails

The API route supports a hybrid reasoning mode:

```text
Rule engine baseline
  ↓
Gemini semantic analysis
  ↓
Rule-based guardrail merge
  ↓
Final triage output
```

The deterministic rule engine protects critical cases such as:

- Suspicious login/phishing messages
- Live checkout/payment failures
- Personal/non-business messages
- Obvious FYI/newsletter noise
- High-priority operational risks

Gemini is used to improve:

- Semantic understanding
- Issue grouping
- Reasoning quality
- Drafted responses
- Generalisation to unseen wording

If Gemini is unavailable, overloaded, rate-limited, or returns invalid output, the system safely falls back to the deterministic rule engine.

This makes the system more reliable than a pure LLM workflow.

---

### 7. n8n Automation Workflow

The project includes a local n8n workflow design that demonstrates how the system can be automated.

The demo workflow follows this pattern:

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

n8n is not bundled into the Next.js frontend. It runs separately and calls the app’s API endpoint.

In production, the first step could be replaced with integrations such as:

- Gmail
- Slack
- WhatsApp Business API
- Notion
- CRM tools
- Webhooks
- Internal ticketing systems

This demonstrates how the project can move from a local demo to a real operating workflow.

---

### 8. Automated Testing

A custom triage test script verifies that the system reasons correctly across the main cases.

The tests check that:

- The sample messages API returns data
- The dataset contains 20 messages
- The analysis API returns structured JSON
- All 20 messages are triaged
- Every triage item has required fields
- Every message has a drafted response or handoff
- Newsletter messages are ignored
- Personal messages are ignored
- Suspicious login email is delegated to security
- Checkout failure is treated as a critical CEO decision
- Northwind downgrade is treated as a CEO decision
- Benefits sign-off is treated as a CEO decision
- VP Engineering shortlist is delegated
- Marketing FYI is ignored
- Horizon concern is not escalated after resolution
- Core decision and risk categories are present
- Briefing output can be converted into issue-level summaries

The test suite supports both:

```text
rule_engine_only
gemini_with_rule_guardrails
```

---

## Tech Stack

| Layer | Tool |
|---|---|
| Frontend | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Icons | lucide-react |
| Backend API | Next.js API routes |
| Deterministic Logic | Rule-based reasoning engine |
| Optional LLM Layer | Gemini API |
| Automation | n8n |
| Testing | Node.js script |
| Dataset | Local messages.json |

---

## Current Implementation Modes

The system supports two execution modes.

### 1. Rule Engine Only

```text
rule_engine_only
```

This mode uses deterministic business rules.

It is:

- Stable
- Explainable
- Fast
- Usable without an external API key
- Suitable as a fallback

### 2. Gemini With Rule Guardrails

```text
gemini_with_rule_guardrails
```

This mode runs when a valid Gemini API key is available.

The flow is:

```text
messages.json
  ↓
ruleEngine.ts baseline
  ↓
geminiAnalyzer.ts semantic analysis
  ↓
mergeResults.ts guardrail merge
  ↓
final output
```

The rule engine remains important even when Gemini is active because it protects high-risk cases.

---

## Project Structure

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

## Main Files

### `src/lib/types.ts`

Defines the input and output contract for the system.

Important types include:

- `Message`
- `TriageCategory`
- `Priority`
- `ReasonCode`
- `TriageItem`
- `Flag`
- `DailyBriefing`
- `AnalysisResult`

This keeps the rule engine, API route, dashboard, n8n workflow, and tests aligned around the same output shape.

---

### `src/lib/ruleEngine.ts`

Contains the deterministic reasoning engine.

It uses business signals rather than hardcoded message IDs.

Examples:

| Signal | Output |
|---|---|
| Checkout + payment failure + rollback/hotfix | Decide + Critical |
| Investor + financials + deadline | Decide |
| Suspicious login + verification link | Delegate + Security flag |
| Newsletter/unsubscribe | Ignore |
| Personal/family message | Ignore |
| Benefits approval + provider deadline | Decide |
| VP Engineering shortlist/interviews | Delegate |
| Northwind + contract/legal/ARR change | Decide |

The rule engine gives the system a reliable fallback and makes the decision logic explainable.

---

### `src/lib/geminiAnalyzer.ts`

Runs Gemini semantic analysis when a Gemini API key is available.

It asks Gemini to return structured triage output and validates that:

- every input message has one triage item
- every original message ID is preserved
- the output contains daily briefing, triage items, and flags

If Gemini fails, the API route falls back to the deterministic rule engine.

---

### `src/lib/mergeResults.ts`

Merges Gemini output with rule-engine guardrails.

The merge layer protects critical rule-based classifications such as:

- Critical checkout/payment risk
- Security/phishing risk
- Personal/non-business messages

This prevents the LLM from weakening important safety or operational rules.

---

### `src/app/api/analyze/route.ts`

Main analysis API.

It accepts:

```json
{
  "messages": []
}
```

It returns:

- daily briefing
- triage items
- flags
- execution mode

The route supports both rule-only and Gemini-enhanced modes.

---

### `src/app/api/sample-messages/route.ts`

Returns the local `messages.json` dataset.

This is useful for:

- local testing
- n8n workflow demo
- API validation

---

### `src/app/page.tsx`

Main dashboard UI.

The dashboard shows:

- total message count
- unique decision count
- delegation count
- ignored/resolved count
- daily briefing
- critical decision queue
- delegated actions
- flags panel
- full triage table with category, reason, owner, draft/handoff, and related message IDs

The dashboard uses deterministic local analysis for stable rendering, while the API supports Gemini-enhanced analysis.

---

## API Routes

### 1. Sample Messages API

```text
GET /api/sample-messages
```

Returns the local messages dataset.

Example output:

```json
{
  "messages": [],
  "count": 20,
  "source": "local_messages_json"
}
```

---

### 2. Analyze API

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

or:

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
  "mode": "gemini_with_rule_guardrails"
}
```

---

## How to Run Locally

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd ai-chief-of-staff
```

### 2. Install dependencies

```bash
npm install
```

### 3. Add environment variables

Create a `.env.local` file in the project root.

For rule-engine-only mode:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash-lite
```

For Gemini-enhanced mode:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash-lite
```

Important: `.env.local` should never be committed to GitHub.

### 4. Run the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## How to Test the API

### Test with empty messages

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"messages":[]}'
```

Expected result:

```text
mode: rule_engine_only
0 triage items
```

or, if Gemini is enabled:

```text
mode: gemini_with_rule_guardrails
0 triage items
```

### Test with the real dataset

```bash
node -e "const messages=require('./src/data/messages.json'); fetch('http://localhost:3000/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages})}).then(r=>r.json()).then(j=>{console.log('Mode:',j.mode); console.log('Headline:',j.daily_briefing.headline); console.log('Triage items:',j.triage_items.length); console.log('Flags:',j.flags.length); if(j.gemini_error) console.log('Gemini error:',j.gemini_error);})"
```

Expected result:

```text
Triage items: 20
```

The mode depends on whether Gemini is active and available.

---

## Automated Triage Tests

Run:

```bash
npm run test:triage
```

This runs:

```text
scripts/test-triage.mjs
```

Expected final output:

```text
All triage tests passed.
```

The tests check both strict message-level behaviours and higher-level business reasoning.

---

## n8n Automation Demo

The project includes a local n8n workflow design.

### Start n8n

```bash
npx n8n
```

Open:

```text
http://localhost:5678
```

### Workflow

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

### Node 1: Manual Trigger

Used to manually start the demo workflow.

### Node 2: Get Sample Messages

HTTP Request node:

```text
GET http://localhost:3000/api/sample-messages
```

### Node 3: Analyze Messages

HTTP Request node:

```text
POST http://localhost:3000/api/analyze
```

Body:

```json
{
  "messages": "{{ messages from previous node }}"
}
```

### Node 4: Clean CEO Briefing

Code node that deduplicates repeated message-level results into issue-level briefing output.

### Node 5: Briefing Output

Final cleaned output includes:

- Headline
- Decision count
- Delegation count
- Flag count
- Messages processed
- Ignored/resolved count
- Mode

This demonstrates how the system can move from local JSON to a production workflow where Gmail, Slack, WhatsApp, or webhook integrations feed the same analysis API.

---

## Same-Issue Message Handling

The system handles related messages in two layers.

### 1. Message-Level Auditability

Every original message receives its own triage item.

Example:

```text
Message 1  → Series B investor due diligence
Message 10 → Series B investor due diligence
Message 18 → Series B investor due diligence
```

This keeps the system auditable and satisfies the requirement to classify every message.

### 2. Issue-Level CEO Briefing

The dashboard and n8n workflow deduplicate related items into a cleaner issue-level briefing.

Example:

```text
Messages 1, 10, 18 → one Series B investor issue
Messages 2, 9, 16 → one checkout/payment issue
Messages 12, 19 → one Northwind commercial issue
Messages 5, 6, 17 → one Horizon project issue
```

This means the CEO sees one active issue, while the system still preserves the full trail.

---

## Example CEO Decisions Detected

The system identifies the main decision issues, including:

1. Checkout/payment failure decision
2. Series B investor due diligence
3. Northwind commercial decision
4. Benefits package approval

It also identifies delegated actions such as:

1. Suspicious security message to IT/security
2. VP Engineering interview scheduling to People/Ops

---

## Why the Hybrid Approach Matters

A pure rule engine is explainable but can be brittle on unseen wording.

A pure LLM workflow is flexible but can be inconsistent on safety-critical decisions.

This project combines both:

```text
Rules = safety, consistency, fallback
Gemini = semantic reasoning, generalisation, better drafts
Merge layer = guardrails
```

That makes the system more robust for real-world use.

---

## Limitations

This is an MVP built for assessment/demo purposes.

Current limitations:

- Uses a local `messages.json` dataset
- Does not yet connect to live Gmail, Slack, or WhatsApp
- Drafted responses are generated for review, not delivery
- n8n is a local workflow demo, not bundled into the web app
- Gemini availability depends on API access and model availability
- The dashboard uses deterministic local analysis for stable rendering, while the API supports Gemini-enhanced analysis
- No persistent database is currently used
- No authentication layer is currently included

---

## Production Roadmap

If moved toward production, the next steps would be:

1. Add authenticated Gmail, Slack, and WhatsApp integrations
2. Add persistent storage with Supabase/Postgres
3. Add user authentication and role-based access
4. Add CEO feedback loop to learn preferences
5. Add calendar awareness for scheduling conflicts
6. Add Slack/email delivery for the daily briefing
7. Add approval workflow before any response is sent
8. Add audit logging for every classification and action
9. Add richer semantic issue clustering
10. Add monitoring for LLM failures, latency, and fallback rates
11. Add workspace-specific owner mapping
12. Add escalation thresholds configurable by company

---

## Why This Approach

A basic summariser tells the CEO what every message says.

This system asks:

```text
Does this message change what the CEO needs to do today?
```

That shift is the core product thinking behind the project.

The final output is not a longer inbox. It is a shorter decision queue backed by a full audit trail.