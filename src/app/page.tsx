import messagesData from "../data/messages.json";
import { analyzeMessagesWithRules } from "../lib/ruleEngine";
import { Flag, Message, TriageItem } from "../lib/types";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  UserCheck,
  Inbox,
} from "lucide-react";

function categoryStyle(category: string) {
  if (category === "Decide") {
    return "border-red-200 bg-red-100 text-red-800";
  }

  if (category === "Delegate") {
    return "border-amber-200 bg-amber-100 text-amber-800";
  }

  return "border-slate-200 bg-slate-100 text-slate-700";
}

function priorityStyle(priority: string) {
  if (priority === "Critical") {
    return "bg-red-600 text-white";
  }

  if (priority === "High") {
    return "bg-red-100 text-red-800";
  }

  if (priority === "Medium") {
    return "bg-amber-100 text-amber-800";
  }

  return "bg-slate-100 text-slate-700";
}

function uniqueByIssue(items: TriageItem[]) {
  const map = new Map<string, TriageItem>();

  items.forEach((item) => {
    const key = `${item.category}-${item.issue_title}`;
    map.set(key, item);
  });

  return Array.from(map.values());
}

function uniqueFlags(flags: Flag[]) {
  const map = new Map<string, Flag>();

  flags.forEach((flag) => {
    map.set(flag.title, flag);
  });

  return Array.from(map.values());
}

export default function Home() {
  const messages = messagesData as Message[];
  const analysis = analyzeMessagesWithRules(messages);

  const allDecisions = analysis.triage_items.filter(
    (item) => item.category === "Decide"
  );

  const allDelegations = analysis.triage_items.filter(
    (item) => item.category === "Delegate"
  );

  const allIgnored = analysis.triage_items.filter(
    (item) => item.category === "Ignore"
  );

  const decisions = uniqueByIssue(allDecisions);
  const delegations = uniqueByIssue(allDelegations);
  const flags = uniqueFlags(analysis.flags);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <section className="mx-auto max-w-7xl px-6 py-8">
        <header className="mb-8 border-b border-slate-800 pb-6">
          <p className="mb-3 text-sm uppercase tracking-[0.35em] text-slate-400">
            AI Chief of Staff
          </p>

          <h1 className="text-4xl font-semibold tracking-tight">
            Morning CEO Briefing
          </h1>

          <p className="mt-3 max-w-3xl text-slate-300">
            A decision-focused dashboard that turns multi-channel messages into
            CEO actions, delegated handoffs, risk flags, and ignored noise.
          </p>
        </header>

        <section className="mb-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Total messages</p>
              <Inbox className="h-5 w-5 text-slate-500" />
            </div>

            <p className="mt-3 text-3xl font-semibold">{messages.length}</p>

            <p className="mt-1 text-xs text-slate-500">
              Full triage table below
            </p>
          </div>

          <div className="rounded-2xl border border-red-900/50 bg-red-950/30 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-red-200">Unique decisions</p>
              <ShieldAlert className="h-5 w-5 text-red-300" />
            </div>

            <p className="mt-3 text-3xl font-semibold">{decisions.length}</p>

            <p className="mt-1 text-xs text-red-200/70">
              CEO attention required
            </p>
          </div>

          <div className="rounded-2xl border border-amber-900/50 bg-amber-950/30 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-amber-200">Delegations</p>
              <UserCheck className="h-5 w-5 text-amber-300" />
            </div>

            <p className="mt-3 text-3xl font-semibold">{delegations.length}</p>

            <p className="mt-1 text-xs text-amber-200/70">
              Clear owner exists
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Ignored / resolved</p>
              <CheckCircle2 className="h-5 w-5 text-emerald-300" />
            </div>

            <p className="mt-3 text-3xl font-semibold">{allIgnored.length}</p>

            <p className="mt-1 text-xs text-slate-500">
              Removed from CEO queue
            </p>
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-slate-800 bg-white p-6 text-slate-950">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <h2 className="text-2xl font-semibold">Daily Briefing</h2>
          </div>

          <p className="mb-5 text-lg font-medium">
            The CEO has {decisions.length} main decision issue
            {decisions.length === 1 ? "" : "s"}, {delegations.length} delegated
            action{delegations.length === 1 ? "" : "s"}, and {flags.length} key
            risk flag{flags.length === 1 ? "" : "s"} this morning.
          </p>

          <div className="grid gap-6 lg:grid-cols-3">
            <div>
              <h3 className="mb-2 font-semibold">Decisions Needed</h3>

              <ul className="space-y-2 text-sm text-slate-700">
                {decisions.map((item) => (
                  <li
                    key={item.issue_title}
                    className="rounded-xl bg-red-50 p-3"
                  >
                    <span className="font-semibold">{item.issue_title}:</span>{" "}
                    {item.reasoning}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 font-semibold">Delegated Actions</h3>

              <ul className="space-y-2 text-sm text-slate-700">
                {delegations.map((item) => (
                  <li
                    key={item.issue_title}
                    className="rounded-xl bg-amber-50 p-3"
                  >
                    <span className="font-semibold">{item.issue_title}:</span>{" "}
                    delegate to {item.suggested_owner}.
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 font-semibold">Risk Flags</h3>

              <ul className="space-y-2 text-sm text-slate-700">
                {flags.map((flag) => (
                  <li key={flag.title} className="rounded-xl bg-slate-100 p-3">
                    <span className="font-semibold">{flag.title}:</span>{" "}
                    {flag.explanation}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mb-8">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-400" />
            <h2 className="text-2xl font-semibold">Critical Decisions Queue</h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {decisions.map((item) => (
              <article
                key={item.issue_title}
                className="rounded-2xl border border-red-900/50 bg-red-950/30 p-5"
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                    Decide
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyle(
                      item.priority
                    )}`}
                  >
                    {item.priority}
                  </span>

                  <span className="text-xs text-slate-400">
                    Related messages: {item.related_message_ids.join(", ")}
                  </span>
                </div>

                <h3 className="mb-2 text-xl font-semibold">
                  {item.issue_title}
                </h3>

                <p className="mb-4 text-sm leading-6 text-slate-300">
                  {item.reasoning}
                </p>

                <div className="rounded-xl bg-slate-950 p-4">
                  <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
                    Draft Response
                  </p>

                  <p className="text-sm leading-6 text-slate-200">
                    {item.drafted_response || "No response needed."}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <div className="mb-4 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-amber-300" />
            <h2 className="text-2xl font-semibold">Delegated Actions</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {delegations.map((item) => (
              <article
                key={item.issue_title}
                className="rounded-2xl border border-amber-900/50 bg-amber-950/30 p-5"
              >
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    Delegate
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyle(
                      item.priority
                    )}`}
                  >
                    {item.priority}
                  </span>
                </div>

                <h3 className="mb-2 text-lg font-semibold">
                  {item.issue_title}
                </h3>

                <p className="mb-2 text-sm leading-6 text-slate-300">
                  {item.reasoning}
                </p>

                <p className="mb-4 text-sm text-slate-400">
                  Owner: {item.suggested_owner}
                </p>

                <div className="rounded-xl bg-slate-950 p-4">
                  <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
                    Handoff Draft
                  </p>

                  <p className="text-sm leading-6 text-slate-200">
                    {item.drafted_response || "No response needed."}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <h2 className="text-2xl font-semibold">Flags Panel</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {flags.map((flag) => (
              <article
                key={flag.title}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{flag.title}</h3>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyle(
                      flag.severity
                    )}`}
                  >
                    {flag.severity}
                  </span>
                </div>

                <p className="text-sm leading-6 text-slate-300">
                  {flag.explanation}
                </p>

                <p className="mt-3 text-xs text-slate-500">
                  Related messages: {flag.related_message_ids.join(", ")}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-300" />
            <h2 className="text-2xl font-semibold">Full Triage Table</h2>
          </div>

          <p className="mb-4 text-sm text-slate-400">
            All 20 messages are retained here for traceability. The briefing
            above deduplicates related messages into issue-level decisions.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1500px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 pr-4">Message ID</th>
                  <th className="py-3 pr-4">Issue</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Priority</th>
                  <th className="py-3 pr-4">Reason</th>
                  <th className="py-3 pr-4">Owner</th>
                  <th className="py-3 pr-4">Draft / Handoff</th>
                  <th className="py-3 pr-4">Related</th>
                </tr>
              </thead>

              <tbody>
                {analysis.triage_items.map((item) => (
                  <tr
                    key={item.message_id}
                    className="border-b border-slate-800 align-top"
                  >
                    <td className="py-4 pr-4 text-slate-400">
                      #{item.message_id}
                    </td>

                    <td className="max-w-[220px] py-4 pr-4 font-medium">
                      {item.issue_title}
                    </td>

                    <td className="py-4 pr-4">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${categoryStyle(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                    </td>

                    <td className="py-4 pr-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyle(
                          item.priority
                        )}`}
                      >
                        {item.priority}
                      </span>
                    </td>

                    <td className="max-w-md py-4 pr-4 text-slate-300">
                      {item.reasoning}
                    </td>

                    <td className="max-w-[220px] py-4 pr-4 text-slate-300">
                      {item.suggested_owner}
                    </td>

                    <td className="max-w-md py-4 pr-4 text-slate-300">
                      {item.drafted_response || "No response needed."}
                    </td>

                    <td className="py-4 pr-4 text-slate-400">
                      {item.related_message_ids.join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-3 text-xl font-semibold">Decision Logic</h2>

          <p className="max-w-4xl text-sm leading-6 text-slate-300">
            The system classifies every message individually for auditability,
            then deduplicates related messages into issue-level briefing cards.
            This prevents the CEO briefing from repeating the same investor or
            commercial issue multiple times while still preserving the full
            message-level trail below.
          </p>
        </section>
      </section>
    </main>
  );
}