/**
 * Metric Sources Configuration
 *
 * Define your monitoring targets here. Each source implements MetricSource:
 *   - name: Human-readable label for alerts and logs
 *   - check: Async function that returns a numeric value
 *   - threshold: { min?, max? } -- breach triggers an alert
 *   - unit: Display unit for the value (ms, rows, USD, %, etc.)
 *
 * The examples below use mock/simulated data. Replace the check() functions
 * with real implementations for production use.
 */

export interface MetricSource {
  name: string;
  check: () => Promise<number>;
  threshold: { min?: number; max?: number };
  unit: string;
}

// ---------------------------------------------------------------------------
// Example 1: API Latency Check
//
// Measures response time of an HTTP endpoint. Replace the URL with your own.
//
// For a real implementation, you might hit your API's health endpoint:
//   const start = performance.now();
//   await fetch("https://api.yourservice.com/health");
//   return performance.now() - start;
// ---------------------------------------------------------------------------
const apiLatencySource: MetricSource = {
  name: "API Response Time",
  check: async () => {
    const url = process.env.MONITOR_API_URL || "https://httpbin.org/get";
    const start = performance.now();
    try {
      await fetch(url, { signal: AbortSignal.timeout(10_000) });
      return Math.round(performance.now() - start);
    } catch {
      // If the request fails entirely, return a high value to trigger the alert
      return 9999;
    }
  },
  threshold: { max: 500 },
  unit: "ms",
};

// ---------------------------------------------------------------------------
// Example 2: Database Row Count (Simulated)
//
// For a real implementation, query your database:
//   import { Pool } from "pg";
//   const pool = new Pool({ connectionString: process.env.DATABASE_URL });
//   const result = await pool.query("SELECT COUNT(*) FROM pending_jobs");
//   return parseInt(result.rows[0].count, 10);
// ---------------------------------------------------------------------------
const dbRowCountSource: MetricSource = {
  name: "Pending Jobs Queue",
  check: async () => {
    // Simulated: returns a random count between 0 and 200
    return Math.floor(Math.random() * 200);
  },
  threshold: { max: 100 },
  unit: "rows",
};

// ---------------------------------------------------------------------------
// Example 3: Revenue Check (Simulated)
//
// For a real implementation, call your payment provider:
//   import Stripe from "stripe";
//   const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
//   const balance = await stripe.balance.retrieve();
//   return balance.available[0].amount / 100;
// ---------------------------------------------------------------------------
const revenueSource: MetricSource = {
  name: "Daily Revenue",
  check: async () => {
    // Simulated: returns a random revenue between 0 and 5000
    return Math.floor(Math.random() * 5000);
  },
  threshold: { min: 500 },
  unit: "USD",
};

/**
 * Export all metric sources as an array.
 *
 * To add a new source, define it above and add it to this array.
 * To disable a source temporarily, comment it out or remove it.
 */
export const metricSources: MetricSource[] = [
  apiLatencySource,
  dbRowCountSource,
  revenueSource,
];
