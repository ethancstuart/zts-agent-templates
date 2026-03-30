import Anthropic from "@anthropic-ai/sdk";
import { Octokit } from "@octokit/rest";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

type StrictnessLevel = "lenient" | "standard" | "strict";

const STRICTNESS_PROMPTS: Record<StrictnessLevel, string> = {
  lenient:
    "Focus only on critical issues: security vulnerabilities, bugs that would break functionality, and data loss risks. Ignore style nits and minor suggestions.",
  standard:
    "Provide a balanced review. Flag security issues, bugs, code quality problems, missing tests, and naming issues. Skip purely cosmetic suggestions unless they hurt readability.",
  strict:
    "Be thorough. Flag everything including security issues, bugs, code quality, missing tests, naming conventions, style inconsistencies, accessibility issues, and minor improvement suggestions.",
};

function getStrictness(): StrictnessLevel {
  const env = process.env.REVIEW_STRICTNESS?.toLowerCase();
  if (env === "lenient" || env === "standard" || env === "strict") {
    return env;
  }
  return "standard";
}

// ---------------------------------------------------------------------------
// GitHub helpers
// ---------------------------------------------------------------------------

interface PRData {
  title: string;
  body: string | null;
  diff: string;
  url: string;
}

async function fetchPR(
  octokit: Octokit,
  owner: string,
  repo: string,
  prNumber: number
): Promise<PRData> {
  const { data: pr } = await octokit.pulls.get({
    owner,
    repo,
    pull_number: prNumber,
  });

  // Fetch the diff using the media type header
  const { data: diff } = await octokit.pulls.get({
    owner,
    repo,
    pull_number: prNumber,
    mediaType: { format: "diff" },
  });

  return {
    title: pr.title,
    body: pr.body,
    diff: diff as unknown as string,
    url: pr.html_url,
  };
}

async function postReviewComment(
  octokit: Octokit,
  owner: string,
  repo: string,
  prNumber: number,
  review: string
): Promise<string> {
  const { data: comment } = await octokit.issues.createComment({
    owner,
    repo,
    issue_number: prNumber,
    body: review,
  });

  return comment.html_url;
}

// ---------------------------------------------------------------------------
// AI review
// ---------------------------------------------------------------------------

function buildReviewPrompt(pr: PRData, strictness: StrictnessLevel): string {
  const description = pr.body
    ? `## PR Description\n${pr.body}`
    : "_No description provided._";

  return `You are a senior software engineer performing a code review on a pull request.

## PR Title
${pr.title}

${description}

## Diff
\`\`\`diff
${pr.diff}
\`\`\`

## Review Instructions
${STRICTNESS_PROMPTS[strictness]}

Structure your review with these sections (use markdown headers). Skip any section where you have no findings:

### Security Issues
Look for hardcoded secrets, injection vulnerabilities, unsafe deserialization, missing auth checks, exposed internal details.

### Bugs & Code Quality
Look for logic errors, unhandled edge cases, missing error handling, performance issues, code duplication, unnecessary complexity.

### Missing Tests
Identify new logic, branches, or error paths that lack test coverage.

### Naming & Conventions
Flag unclear variable/function names, inconsistent naming patterns, or violations of common conventions.

### Accessibility
For frontend changes: missing ARIA attributes, poor semantic HTML, keyboard navigation issues, color contrast.

### Summary
End with a 1-2 sentence overall assessment and a verdict: APPROVE, REQUEST_CHANGES, or COMMENT.

Be specific. Reference file names and line numbers from the diff when possible. Be constructive, not nitpicky.`;
}

async function getAIReview(
  client: Anthropic,
  pr: PRData,
  strictness: StrictnessLevel
): Promise<string> {
  const prompt = buildReviewPrompt(pr, strictness);

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  return textBlock ? textBlock.text : "Unable to generate review.";
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("PR Review Agent v0.1");
  console.log("=".repeat(50));

  // Parse PR number from CLI args
  const prNumber = parseInt(process.argv[2], 10);
  if (!prNumber || isNaN(prNumber)) {
    console.error("Usage: npm start -- <pr-number>");
    console.error("Example: npm start -- 42");
    process.exit(1);
  }

  // Validate environment
  const requiredEnv = [
    "ANTHROPIC_API_KEY",
    "GITHUB_TOKEN",
    "GITHUB_OWNER",
    "GITHUB_REPO",
  ] as const;

  for (const key of requiredEnv) {
    if (!process.env[key]) {
      console.error(`[ERROR] ${key} is required. See .env.example`);
      process.exit(1);
    }
  }

  const owner = process.env.GITHUB_OWNER!;
  const repo = process.env.GITHUB_REPO!;
  const strictness = getStrictness();

  console.log(`\nRepository: ${owner}/${repo}`);
  console.log(`PR: #${prNumber}`);
  console.log(`Strictness: ${strictness}`);

  const anthropic = new Anthropic();
  const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

  // Fetch PR
  console.log("\nFetching PR...");
  let pr: PRData;
  try {
    pr = await fetchPR(octokit, owner, repo, prNumber);
  } catch (err) {
    console.error(`[ERROR] Failed to fetch PR #${prNumber}:`, err);
    process.exit(1);
  }

  console.log(`Title: ${pr.title}`);
  console.log(`URL: ${pr.url}`);
  console.log(`Diff size: ${pr.diff.length} characters`);

  // Truncate very large diffs to avoid exceeding token limits
  const MAX_DIFF_CHARS = 100_000;
  if (pr.diff.length > MAX_DIFF_CHARS) {
    console.warn(
      `[WARN] Diff exceeds ${MAX_DIFF_CHARS} chars. Truncating for review.`
    );
    pr.diff = pr.diff.slice(0, MAX_DIFF_CHARS) + "\n\n[... diff truncated ...]";
  }

  // Generate review
  console.log("\nGenerating AI review...");
  const review = await getAIReview(anthropic, pr, strictness);

  // Print to console
  console.log(`\n${"=".repeat(50)}`);
  console.log("REVIEW");
  console.log("=".repeat(50));
  console.log(review);
  console.log("=".repeat(50));

  // Post to GitHub
  const commentHeader = `## AI Code Review (${strictness})\n\n`;
  const commentFooter = `\n\n---\n_Generated by PR Review Agent v0.1_`;
  const fullComment = commentHeader + review + commentFooter;

  console.log("\nPosting review to GitHub...");
  try {
    const commentUrl = await postReviewComment(
      octokit,
      owner,
      repo,
      prNumber,
      fullComment
    );
    console.log(`[OK] Review posted: ${commentUrl}`);
  } catch (err) {
    console.error("[ERROR] Failed to post review comment:", err);
    process.exit(1);
  }

  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
