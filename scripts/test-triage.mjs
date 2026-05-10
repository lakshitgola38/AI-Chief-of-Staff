const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

function pass(name) {
  return { status: "PASS", test: name, detail: "" };
}

function fail(name, detail) {
  return { status: "FAIL", test: name, detail };
}

function expect(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function uniqueBy(items, keyFn) {
  const map = new Map();

  for (const item of items) {
    const key = keyFn(item);

    if (!map.has(key)) {
      map.set(key, item);
    }
  }

  return Array.from(map.values());
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);

  if (!response.ok) {
    const text = await response.text();

    throw new Error(
      `Request failed: ${response.status} ${response.statusText}\n${text}`
    );
  }

  return response.json();
}

async function main() {
  const results = [];

  let messages;
  let analysis;

  try {
    const sampleResponse = await fetchJson(`${BASE_URL}/api/sample-messages`);
    messages = sampleResponse.messages;

    results.push(pass("Sample messages API returns data"));
  } catch (error) {
    results.push(
      fail(
        "Sample messages API returns data",
        error instanceof Error ? error.message : String(error)
      )
    );
  }

  try {
    expect(Array.isArray(messages), "messages should be an array");
    expect(
      messages.length === 20,
      `expected 20 messages, got ${messages.length}`
    );

    results.push(pass("Dataset contains 20 messages"));
  } catch (error) {
    results.push(
      fail(
        "Dataset contains 20 messages",
        error instanceof Error ? error.message : String(error)
      )
    );
  }

  try {
    analysis = await fetchJson(`${BASE_URL}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages }),
    });

    results.push(pass("Analyze API returns JSON output"));
  } catch (error) {
    results.push(
      fail(
        "Analyze API returns JSON output",
        error instanceof Error ? error.message : String(error)
      )
    );
  }

  if (!analysis || !Array.isArray(analysis.triage_items)) {
    console.table(results);
    console.error("\nStopping because analysis output is missing.");
    process.exit(1);
  }

  const byId = new Map(
    analysis.triage_items.map((item) => [item.message_id, item])
  );

  function getMessage(id) {
    const item = byId.get(id);

    expect(item, `message ${id} not found in triage output`);

    return item;
  }

  function expectCategory(id, category) {
    const item = getMessage(id);

    expect(
      item.category === category,
      `message ${id} expected category ${category}, got ${item.category}`
    );
  }

  function expectPriority(id, priority) {
    const item = getMessage(id);

    expect(
      item.priority === priority,
      `message ${id} expected priority ${priority}, got ${item.priority}`
    );
  }

  function expectReasonCode(id, reasonCode) {
    const item = getMessage(id);

    expect(
      item.reason_codes.includes(reasonCode),
      `message ${id} expected reason code ${reasonCode}, got ${item.reason_codes.join(
        ", "
      )}`
    );
  }

  const testCases = [
    {
      name: "All 20 messages are triaged",
      run: () => {
        expect(
          analysis.triage_items.length === 20,
          `expected 20 triage items, got ${analysis.triage_items.length}`
        );
      },
    },
    {
      name: "Every triage item has the required output fields",
      run: () => {
        const incompleteItems = analysis.triage_items.filter((item) => {
          return (
            typeof item.message_id !== "number" ||
            !item.issue_title ||
            !item.category ||
            !item.priority ||
            !Array.isArray(item.reason_codes) ||
            !item.reasoning ||
            !item.suggested_owner ||
            !Array.isArray(item.related_message_ids) ||
            typeof item.confidence !== "number"
          );
        });

        expect(
          incompleteItems.length === 0,
          `incomplete triage items: ${incompleteItems
            .map((item) => item.message_id)
            .join(", ")}`
        );
      },
    },
    {
      name: "Every message has a drafted response or handoff",
      run: () => {
        const missingDrafts = analysis.triage_items.filter((item) => {
          return (
            !item.drafted_response ||
            typeof item.drafted_response !== "string" ||
            item.drafted_response.trim().length === 0
          );
        });

        expect(
          missingDrafts.length === 0,
          `messages missing drafted responses: ${missingDrafts
            .map((item) => item.message_id)
            .join(", ")}`
        );
      },
    },
    {
      name: "Newsletter message is ignored",
      run: () => {
        expectCategory(11, "Ignore");
      },
    },
    {
      name: "Personal family message is ignored",
      run: () => {
        expectCategory(7, "Ignore");
      },
    },
    {
      name: "Suspicious login email is delegated to security",
      run: () => {
        expectCategory(4, "Delegate");
        expectReasonCode(4, "SECURITY_RISK");
      },
    },
    {
      name: "Checkout failure is a critical CEO decision",
      run: () => {
        expectCategory(16, "Decide");
        expectPriority(16, "Critical");
        expectReasonCode(16, "LIVE_REVENUE_RISK");
      },
    },
    {
      name: "Northwind value downgrade is a CEO decision",
      run: () => {
        expectCategory(19, "Decide");
        expectReasonCode(19, "LIVE_REVENUE_RISK");
      },
    },
    {
      name: "Benefits sign-off is a CEO decision",
      run: () => {
        expectCategory(13, "Decide");
        expectReasonCode(13, "PEOPLE_RISK");
      },
    },
    {
      name: "VP Engineering shortlist is delegated",
      run: () => {
        expectCategory(8, "Delegate");
      },
    },
    {
      name: "Marketing Q2 update is ignored",
      run: () => {
        expectCategory(14, "Ignore");
      },
    },
    {
      name: "Horizon concern is not escalated to CEO queue",
      run: () => {
        expectCategory(6, "Ignore");
        expectCategory(17, "Ignore");
      },
    },
    {
      name: "Investor financials are treated as CEO decision",
      run: () => {
        expectCategory(1, "Decide");
        expectCategory(18, "Decide");
      },
    },
    {
      name: "Decision output contains the core executive decision cases",
      run: () => {
        const decisions = analysis.triage_items.filter(
          (item) => item.category === "Decide"
        );

        const decisionText = decisions
          .map((item) => `${item.issue_title} ${item.reasoning}`)
          .join(" ")
          .toLowerCase();

        expect(
          decisionText.includes("checkout") || decisionText.includes("payment"),
          "expected checkout/payment decision to be present"
        );

        expect(
          decisionText.includes("investor") ||
            decisionText.includes("series b") ||
            decisionText.includes("revenue projections"),
          "expected investor/Series B decision to be present"
        );

        expect(
          decisionText.includes("northwind") ||
            decisionText.includes("contract") ||
            decisionText.includes("arr"),
          "expected Northwind/commercial decision to be present"
        );

        expect(
          decisionText.includes("benefits") ||
            decisionText.includes("sign-off") ||
            decisionText.includes("approval"),
          "expected benefits approval decision to be present"
        );
      },
    },
    {
      name: "Risk output contains the core executive risk categories",
      run: () => {
        const flagText = analysis.flags
          .map((flag) => `${flag.title} ${flag.explanation}`)
          .join(" ")
          .toLowerCase();

        expect(
          flagText.includes("security") ||
            flagText.includes("phishing") ||
            flagText.includes("login"),
          "expected security/phishing risk to be present"
        );

        expect(
          flagText.includes("checkout") ||
            flagText.includes("payment") ||
            flagText.includes("transaction"),
          "expected checkout/payment risk to be present"
        );

        expect(
          flagText.includes("northwind") ||
            flagText.includes("contract") ||
            flagText.includes("commercial"),
          "expected Northwind/commercial risk to be present"
        );

        expect(
          flagText.includes("people") ||
            flagText.includes("benefits") ||
            flagText.includes("hybrid"),
          "expected people/benefits risk to be present"
        );
      },
    },
    {
      name: "Briefing can be converted into issue-level decision view",
      run: () => {
        const decisions = analysis.triage_items.filter(
          (item) => item.category === "Decide"
        );

        const uniqueDecisions = uniqueBy(
          decisions,
          (item) => item.issue_title
        );

        expect(
          uniqueDecisions.length >= 4,
          `expected at least 4 unique decision issues, got ${uniqueDecisions.length}`
        );

        expect(
          uniqueDecisions.length <= decisions.length,
          "unique decision count should not exceed raw decision count"
        );
      },
    },
    {
      name: "Flags can be converted into executive risk view",
      run: () => {
        const uniqueFlags = uniqueBy(analysis.flags, (flag) => flag.title);

        expect(
          uniqueFlags.length >= 4,
          `expected at least 4 unique flags, got ${uniqueFlags.length}`
        );

        expect(
          uniqueFlags.length <= analysis.flags.length,
          "unique flag count should not exceed raw flag count"
        );
      },
    },
  ];

  for (const testCase of testCases) {
    try {
      testCase.run();
      results.push(pass(testCase.name));
    } catch (error) {
      results.push(
        fail(
          testCase.name,
          error instanceof Error ? error.message : String(error)
        )
      );
    }
  }

  console.table(results);

  const failedTests = results.filter((result) => result.status === "FAIL");

  const uniqueDecisionIssues = uniqueBy(
    analysis.triage_items.filter((item) => item.category === "Decide"),
    (item) => item.issue_title
  );

  const uniqueFlags = uniqueBy(analysis.flags, (flag) => flag.title);

  console.log("\nSummary");
  console.log("-------");
  console.log(`Mode: ${analysis.mode}`);
  console.log(`Messages processed: ${analysis.triage_items.length}`);
  console.log(`Raw flags: ${analysis.flags.length}`);
  console.log(`Unique decision issues: ${uniqueDecisionIssues.length}`);
  console.log(`Unique flags: ${uniqueFlags.length}`);

  if (analysis.gemini_error) {
    console.log(`Gemini fallback note: ${analysis.gemini_error}`);
  }

  if (failedTests.length > 0) {
    console.error(`\n${failedTests.length} test(s) failed.`);
    process.exit(1);
  }

  console.log("\nAll triage tests passed.");
}

main().catch((error) => {
  console.error("Test runner failed:");
  console.error(error);
  process.exit(1);
});