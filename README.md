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

---

## Problem

A CEO receives multiple communications every morning across channels. Some messages are urgent, some are FYI, some are operational, some are personal, and some contradict or update earlier messages.

A simple message summary is not enough because the CEO does not need to read every message. They need to know which issues change what they must do today.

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

The system first classifies every message individually for auditability, then compresses related messages into issue-level summaries for the CEO briefing. This prevents repeated alerts for the same underlying issue while still preserving a full message-level trail.

For example:

- Multiple investor messages are grouped into one Series B due diligence issue
- Earlier engineering updates are linked to the later checkout failure
- Northwind deal updates are linked into one commercial decision
- Resolved Horizon messages are removed from the active CEO queue
- A suspicious login email is treated as a security delegation, not a CEO decision

---

## Key Features

### 1. Message Triage

Every message is classified as:

- Ignore
- Delegate
- Decide

Each triage item includes:

- Category
- Priority
- Reasoning
- Suggested owner
- Draft response or handoff
- Related message IDs
- Confidence score
- Reason codes

### 2. Daily CEO Briefing

The dashboard produces an executive briefing that summarises:

- Main CEO decisions
- Delegated actions
- Key risk flags
- Ignored or resolved items

The briefing is designed to be read quickly, without requiring the CEO to inspect all 20 messages.

### 3. Risk Flags

The system surfaces business risks such as:

- Live revenue/customer risk
- Investor risk
- Security/phishing risk
- Commercial contract risk
- People/employee risk

### 4. Issue-Level Deduplication

The backend classifies all messages individually, while the dashboard and n8n workflow deduplicate related messages into issue-level cards.

This means the system can show both:

- Full message traceability
- Clean executive-level briefing

### 5. n8n Automation Workflow

The project includes an n8n workflow design that demonstrates how the system can be automated.

The local demo workflow follows this pattern:

Manual Trigger  
→ Get Sample Messages  
→ Analyze Messages  
→ Clean CEO Briefing  
→ Briefing Output

In production, the first step could be replaced with Gmail, Slack, WhatsApp Business API, Notion, CRM, or webhook integrations.

### 6. Automated Testing

A custom triage test script verifies that the system reasons correctly across the main cases:

- Newsletter is ignored
- Personal message is ignored
- Suspicious login email is delegated to security
- Checkout failure is treated as a critical CEO decision
- Northwind downgrade is treated as a CEO decision
- Benefits sign-off is treated as a CEO decision
- VP Engineering shortlist is delegated
- Marketing FYI is ignored
- Horizon concern is not escalated after resolution
- Briefing can be deduplicated into issue-level decisions

---

## Tech Stack

| Layer | Tool |
|---|---|
| Frontend | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI Icons | lucide-react |
| Backend API | Next.js API routes |
| Analysis Engine | Deterministic rule-based reasoning engine |
| Automation | n8n |
| Testing | Node.js script |
| Dataset | Local messages.json |

---

## Current Implementation Mode

The current local demo runs in:

```text
rule_engine_only