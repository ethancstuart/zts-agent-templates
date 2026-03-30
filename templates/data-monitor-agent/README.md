# Data Monitor Agent v0.1 (Beta)

An AI-powered monitoring agent that watches configurable metrics, detects threshold breaches, uses Claude to analyze potential causes, and sends alert emails via Resend.

## Quick Start

```bash
cp .env.example .env
# Fill in your API keys in .env

npm install
npm start
```

## How It Works

1. Runs through each configured metric source
2. Checks current values against min/max thresholds
3. When a threshold is breached, asks Claude to analyze the situation
4. Sends an email alert with metric data and AI analysis
5. Prints a summary to the console

## Configuring Metrics and Thresholds

Edit `src/sources.ts` to define your metric sources. Each source implements the `MetricSource` interface:

```typescript
{
  name: "API Response Time",
  check: async () => { /* return a number */ },
  threshold: { max: 500 },  // alert if value exceeds 500
  unit: "ms"
}
```

Threshold options:
- `{ max: 500 }` -- alert when value goes above 500
- `{ min: 10 }` -- alert when value drops below 10
- `{ min: 10, max: 500 }` -- alert when value is outside the range

## Adding Custom Data Sources

Replace the mock functions in `src/sources.ts` with real checks. Examples:

- **API latency**: Use `fetch()` to hit your endpoint and measure response time
- **Database metrics**: Query your database for row counts, queue depth, etc.
- **Revenue/billing**: Call your payment provider's API
- **Disk/memory**: Use `os` module or shell commands
- **Third-party status**: Hit status page APIs

See the comments in `src/sources.ts` for detailed examples.

## Scheduling

This agent runs once per invocation. To run it on a schedule:

- **cron**: `*/5 * * * * cd /path/to/agent && npm start`
- **systemd timer**: Create a timer unit that runs the start script
- **Cloud scheduler**: AWS EventBridge, GCP Cloud Scheduler, etc.
- **PM2**: `pm2 start npm --name monitor -- start --cron "*/5 * * * *"`

## Minimum Polling Interval

The agent enforces a `MIN_POLL_INTERVAL` of 60 seconds (60000ms). This prevents accidental rapid-fire polling that could:

- Overload monitored services with health check requests
- Burn through API rate limits on Anthropic and Resend
- Generate duplicate alerts for the same incident
- Incur unnecessary costs

If you need sub-minute monitoring, adjust the constant in `src/index.ts` -- but understand the tradeoffs.

## Environment Variables

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude analysis |
| `RESEND_API_KEY` | Resend API key for sending alert emails |
| `ALERT_TO_EMAIL` | Email address to receive alerts |
| `ALERT_FROM_EMAIL` | Sender email address (must be verified in Resend) |
