import Anthropic from "@anthropic-ai/sdk";
import { Resend } from "resend";
import { metricSources, type MetricSource } from "./sources.js";

// ---------------------------------------------------------------------------
// Minimum polling interval (milliseconds).
//
// This safeguard prevents accidental rapid-fire execution that could overload
// monitored services, exhaust API rate limits, generate duplicate alerts, or
// rack up unnecessary costs. If you run this agent more frequently than this
// interval, it will skip execution and warn you.
//
// Default: 60000ms (1 minute). Adjust with caution.
// ---------------------------------------------------------------------------
const MIN_POLL_INTERVAL = 60_000;

const LAST_RUN_KEY = "__data_monitor_last_run";

interface BreachedMetric {
  source: MetricSource;
  value: number;
  breach: string;
}

function checkPollingInterval(): boolean {
  const now = Date.now();
  const lastRun = parseInt(
    process.env[LAST_RUN_KEY] || "0",
    10
  );

  if (lastRun > 0 && now - lastRun < MIN_POLL_INTERVAL) {
    const waitSec = Math.ceil((MIN_POLL_INTERVAL - (now - lastRun)) / 1000);
    console.warn(
      `[SKIP] Polling too fast. Wait ${waitSec}s before next run. ` +
      `(MIN_POLL_INTERVAL = ${MIN_POLL_INTERVAL}ms)`
    );
    return false;
  }

  process.env[LAST_RUN_KEY] = String(now);
  return true;
}

function evaluateThreshold(
  value: number,
  threshold: { min?: number; max?: number }
): string | null {
  if (threshold.max !== undefined && value > threshold.max) {
    return `above maximum (${value} > ${threshold.max})`;
  }
  if (threshold.min !== undefined && value < threshold.min) {
    return `below minimum (${value} < ${threshold.min})`;
  }
  return null;
}

async function getAIAnalysis(
  client: Anthropic,
  breached: BreachedMetric[]
): Promise<string> {
  const metricSummary = breached
    .map(
      (m) =>
        `- ${m.source.name}: ${m.value} ${m.source.unit} (${m.breach})`
    )
    .join("\n");

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a systems monitoring assistant. The following metrics have breached their thresholds:\n\n${metricSummary}\n\nFor each breached metric, provide:\n1. A brief analysis of likely causes (2-3 sentences)\n2. Recommended investigation steps (2-3 bullet points)\n\nBe concise and actionable. Do not repeat the metric values back.`,
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  return textBlock ? textBlock.text : "No analysis available.";
}

async function sendAlertEmail(
  resend: Resend,
  breached: BreachedMetric[],
  analysis: string
): Promise<void> {
  const toEmail = process.env.ALERT_TO_EMAIL;
  const fromEmail = process.env.ALERT_FROM_EMAIL;

  if (!toEmail || !fromEmail) {
    console.error(
      "[ERROR] ALERT_TO_EMAIL and ALERT_FROM_EMAIL must be set to send alerts."
    );
    return;
  }

  const metricLines = breached
    .map(
      (m) =>
        `${m.source.name}: ${m.value} ${m.source.unit} -- ${m.breach}`
    )
    .join("\n");

  const body = `METRIC ALERT\n${"=".repeat(50)}\n\nThe following metrics have breached their thresholds:\n\n${metricLines}\n\n${"=".repeat(50)}\nAI ANALYSIS\n${"=".repeat(50)}\n\n${analysis}\n\n--\nData Monitor Agent v0.1`;

  const { error } = await resend.emails.send({
    from: fromEmail,
    to: [toEmail],
    subject: `[ALERT] ${breached.length} metric(s) breached thresholds`,
    text: body,
  });

  if (error) {
    console.error("[ERROR] Failed to send alert email:", error);
  } else {
    console.log(`[EMAIL] Alert sent to ${toEmail}`);
  }
}

async function main(): Promise<void> {
  console.log("Data Monitor Agent v0.1");
  console.log("=".repeat(50));

  if (!checkPollingInterval()) {
    process.exit(0);
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("[ERROR] ANTHROPIC_API_KEY is required.");
    process.exit(1);
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("[ERROR] RESEND_API_KEY is required.");
    process.exit(1);
  }

  const anthropic = new Anthropic();
  const resend = new Resend(process.env.RESEND_API_KEY);

  const breached: BreachedMetric[] = [];

  console.log(`\nChecking ${metricSources.length} metric(s)...\n`);

  for (const source of metricSources) {
    try {
      const value = await source.check();
      const breach = evaluateThreshold(value, source.threshold);

      if (breach) {
        console.log(`  [BREACH] ${source.name}: ${value} ${source.unit} -- ${breach}`);
        breached.push({ source, value, breach });
      } else {
        console.log(`  [OK]     ${source.name}: ${value} ${source.unit}`);
      }
    } catch (err) {
      console.error(`  [ERROR]  ${source.name}: ${err}`);
    }
  }

  console.log(`\n${"=".repeat(50)}`);
  console.log(`Summary: ${breached.length} breach(es) out of ${metricSources.length} metric(s)`);

  if (breached.length === 0) {
    console.log("All metrics within thresholds. No alerts sent.");
    return;
  }

  console.log("\nGenerating AI analysis...");
  const analysis = await getAIAnalysis(anthropic, breached);
  console.log("\n--- AI Analysis ---");
  console.log(analysis);
  console.log("-------------------\n");

  console.log("Sending alert email...");
  await sendAlertEmail(resend, breached, analysis);

  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
