import Anthropic from "@anthropic-ai/sdk";
import { Resend } from "resend";
import Parser from "rss-parser";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/** RSS feeds to pull articles from. Add or remove entries to customize. */
const RSS_FEEDS = [
  {
    name: "TechCrunch AI",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    name: "The Verge AI",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
  {
    name: "Anthropic Blog",
    url: "https://www.anthropic.com/rss.xml",
  },
  {
    name: "OpenAI Blog",
    url: "https://openai.com/blog/rss.xml",
  },
  {
    name: "MIT Technology Review AI",
    url: "https://www.technologyreview.com/topic/artificial-intelligence/feed",
  },
];

/** Max articles to take from each individual feed. */
const MAX_ARTICLES_PER_FEED = 5;

/** How many stories Claude should select for the final digest. */
const MAX_DIGEST_STORIES = 8;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Article {
  title: string;
  link: string;
  source: string;
  snippet: string;
  pubDate: string;
}

interface DigestStory {
  headline: string;
  summary: string;
  source: string;
  link: string;
}

// ---------------------------------------------------------------------------
// Step 1 — Fetch RSS feeds
// ---------------------------------------------------------------------------

async function fetchFeeds(): Promise<Article[]> {
  const parser = new Parser();
  const articles: Article[] = [];

  for (const feed of RSS_FEEDS) {
    try {
      const result = await parser.parseURL(feed.url);
      const items = (result.items ?? []).slice(0, MAX_ARTICLES_PER_FEED);

      for (const item of items) {
        articles.push({
          title: item.title ?? "Untitled",
          link: item.link ?? "",
          source: feed.name,
          snippet: (item.contentSnippet ?? item.content ?? "").slice(0, 300),
          pubDate: item.pubDate ?? new Date().toISOString(),
        });
      }
    } catch (error) {
      console.warn(`Failed to fetch ${feed.name}: ${error}`);
    }
  }

  // Most recent articles first
  return articles.sort(
    (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
  );
}

// ---------------------------------------------------------------------------
// Step 2 — Ask Claude to curate and summarize
// ---------------------------------------------------------------------------

async function generateDigest(articles: Article[]): Promise<string> {
  const anthropic = new Anthropic();

  const articleList = articles
    .map(
      (a, i) =>
        `${i + 1}. [${a.source}] ${a.title}\n   ${a.snippet}\n   ${a.link}`
    )
    .join("\n\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [
      {
        role: "user",
        content: `You are a concise AI news editor. Below are ${articles.length} recent articles from AI/tech news sources.

Select the ${MAX_DIGEST_STORIES} most important and interesting stories. For each one, write:
- A clear, engaging headline (you can rephrase the original)
- A 2-3 sentence summary explaining why it matters
- The source name and link

Format your response as a JSON array of objects with fields: headline, summary, source, link

Articles:

${articleList}`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  return textBlock?.text ?? "[]";
}

// ---------------------------------------------------------------------------
// Step 3 — Build the email HTML
// ---------------------------------------------------------------------------

function buildEmailHtml(digestJson: string, date: string): string {
  let stories: DigestStory[];

  try {
    // Claude sometimes wraps the JSON in a markdown code block — handle both
    const jsonMatch = digestJson.match(/\[[\s\S]*\]/);
    stories = JSON.parse(jsonMatch?.[0] ?? "[]");
  } catch {
    console.warn("Failed to parse digest JSON. Sending empty digest.");
    stories = [];
  }

  const storyHtml = stories
    .map(
      (s) => `
    <tr>
      <td style="padding: 16px 0; border-bottom: 1px solid #333;">
        <a href="${s.link}" style="color: #6366f1; text-decoration: none; font-size: 16px; font-weight: 600;">
          ${s.headline}
        </a>
        <p style="color: #ccc; margin: 6px 0 4px; font-size: 14px; line-height: 1.5;">
          ${s.summary}
        </p>
        <span style="color: #888; font-size: 12px;">${s.source}</span>
      </td>
    </tr>`
    )
    .join("");

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin: 0; padding: 0; background: #000;">
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #e0e0e0; background: #0a0a0a; padding: 24px; border-radius: 12px;">
    <h1 style="color: #fff; font-size: 22px; margin-top: 0;">AI News Digest</h1>
    <p style="color: #888; margin-bottom: 20px;">${date} &middot; ${stories.length} stories</p>
    <table style="width: 100%; border-collapse: collapse;">
      ${storyHtml}
    </table>
    <p style="color: #666; font-size: 12px; margin-top: 24px; border-top: 1px solid #333; padding-top: 12px;">
      Generated by your AI News Digest agent &middot;
      <a href="https://zerotoship.app/agents" style="color: #6366f1;">Built with Zero to Ship</a>
    </p>
  </div>
</body>
</html>`.trim();
}

// ---------------------------------------------------------------------------
// Step 4 — Send the email
// ---------------------------------------------------------------------------

async function sendDigest(html: string, date: string): Promise<void> {
  const resend = new Resend(process.env.RESEND_API_KEY);

  const { error } = await resend.emails.send({
    from: process.env.DIGEST_FROM_EMAIL ?? "AI Digest <digest@example.com>",
    to: process.env.DIGEST_TO_EMAIL ?? "you@example.com",
    subject: `AI News Digest — ${date}`,
    html,
  });

  if (error) {
    throw new Error(`Resend error: ${JSON.stringify(error)}`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("Fetching RSS feeds...");
  const articles = await fetchFeeds();
  console.log(
    `Found ${articles.length} articles across ${RSS_FEEDS.length} feeds`
  );

  if (articles.length === 0) {
    console.log("No articles found. Skipping digest.");
    return;
  }

  console.log("Generating digest with Claude...");
  const digestJson = await generateDigest(articles);

  const date = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const html = buildEmailHtml(digestJson, date);

  console.log("Sending digest email...");
  await sendDigest(html, date);

  console.log("Digest sent successfully!");
}

main().catch((err) => {
  console.error("Digest failed:", err);
  process.exit(1);
});
