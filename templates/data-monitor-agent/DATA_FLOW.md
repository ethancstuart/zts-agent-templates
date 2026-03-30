# Data Flow

```
+-------------------+       +-------------------+       +-------------------+
| Metric Sources    |       | Anthropic API     |       | Resend Email API  |
| (configured data  | ----> | (Claude analyzes  | ----> | (alert emails     |
|  sources queried) |       |  breached metrics)|       |  sent to team)    |
+-------------------+       +-------------------+       +-------------------+
```

## Step-by-step

1. **Query Data Sources** -- Each configured `MetricSource` runs its `check()` function to fetch the current value. Sources can be API endpoints, database queries, or any async operation that returns a number.

2. **Evaluate Thresholds** -- Each metric's current value is compared against its configured `min` and `max` thresholds. Metrics within bounds are logged and skipped.

3. **AI Analysis** -- Breached metrics are sent to the Anthropic API (Claude). The model receives the metric name, current value, threshold, and unit, then generates a brief analysis of likely causes and recommended investigation steps.

4. **Send Alerts** -- For any breached metrics, an alert email is composed containing the raw metric values and Claude's analysis, then sent via the Resend API to the configured recipient.

5. **Console Summary** -- A summary of all checked metrics and their status is printed to the console regardless of whether alerts were sent.
