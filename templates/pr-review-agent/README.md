# PR Review Agent v0.1 (Beta)

An AI-powered code review agent that fetches pull request diffs from GitHub, analyzes them with Claude, and posts structured review comments back to the PR.

## Quick Start

```bash
cp .env.example .env
# Fill in your API keys in .env

npm install
npm start -- 42   # Review PR #42
```

## What It Reviews

- **Security issues** -- hardcoded secrets, injection vulnerabilities, unsafe patterns
- **Code quality** -- complexity, duplication, error handling, performance
- **Missing tests** -- new logic without corresponding test coverage
- **Naming conventions** -- unclear variable/function names, inconsistent style
- **Accessibility** -- missing ARIA attributes, semantic HTML issues (for frontend PRs)

## GitHub Token Setup

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Generate a new token (classic) with the `repo` scope
3. Set it as `GITHUB_TOKEN` in your `.env` file

The token needs `repo` scope to read private repository PRs and post comments.

## Configuring Review Strictness

Set the `REVIEW_STRICTNESS` environment variable to control how thorough the review is:

| Level | Behavior |
|---|---|
| `lenient` | Focus on critical issues only (security, bugs). Skip style nits. |
| `standard` | Balanced review covering all categories. **(default)** |
| `strict` | Flag everything including minor style issues and suggestions. |

```bash
REVIEW_STRICTNESS=strict npm start -- 42
```

## Webhook Setup for Automated Reviews

To run the agent automatically on new PRs:

1. Set up a webhook endpoint (e.g., with Express, Hono, or a serverless function)
2. Configure a GitHub webhook for the `pull_request` event (action: `opened`, `synchronize`)
3. In your webhook handler, extract the PR number and invoke this agent

Example with a simple webhook handler:

```typescript
// In your webhook server:
import { execSync } from "child_process";

app.post("/webhook", (req, res) => {
  const { action, number } = req.body;
  if (action === "opened" || action === "synchronize") {
    execSync(`cd /path/to/pr-review-agent && npm start -- ${number}`);
  }
  res.sendStatus(200);
});
```

For production, use a job queue instead of `execSync`.

## Manual Usage

```bash
# Review a specific PR
npm start -- 42

# With strict review
REVIEW_STRICTNESS=strict npm start -- 42

# With lenient review
REVIEW_STRICTNESS=lenient npm start -- 42
```

## Environment Variables

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude reviews |
| `GITHUB_TOKEN` | GitHub personal access token with `repo` scope |
| `GITHUB_OWNER` | GitHub repository owner (username or org) |
| `GITHUB_REPO` | GitHub repository name |
| `REVIEW_STRICTNESS` | Review strictness level: `lenient`, `standard`, `strict` (default: `standard`) |
