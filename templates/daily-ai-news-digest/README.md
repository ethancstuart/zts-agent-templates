# Daily AI News Digest

An agent that fetches the latest AI news from RSS feeds, uses Claude to pick the top stories, and emails you a clean daily digest.

Run it once manually or schedule it to run every morning. No dashboard, no app -- just a curated email in your inbox.

## What It Does

1. Pulls recent articles from 5 AI/tech RSS feeds (TechCrunch AI, The Verge AI, Anthropic Blog, OpenAI Blog, MIT Technology Review)
2. Sends the articles to Claude, which selects the 8 most important stories and writes concise summaries
3. Builds a clean, dark-themed HTML email and sends it to you via Resend

## Prerequisites

- **Node.js 18+** -- Download from https://nodejs.org
- **Anthropic API key** -- Get one at https://console.anthropic.com
- **Resend API key** -- Sign up free at https://resend.com (includes 100 emails/day)
- **A verified domain on Resend** (or use their test address `onboarding@resend.dev` for testing)

## Setup

1. **Clone or copy this folder** to your machine.

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Create your `.env` file** by copying the example:

   ```bash
   cp .env.example .env
   ```

4. **Fill in your `.env` values:**

   ```
   ANTHROPIC_API_KEY=sk-ant-your-actual-key
   RESEND_API_KEY=re_your-actual-key
   DIGEST_TO_EMAIL=you@youremail.com
   DIGEST_FROM_EMAIL=digest@yourverifieddomain.com
   ```

5. **Run it:**

   ```bash
   npm start
   ```

   You should see output like:

   ```
   Fetching RSS feeds...
   Found 23 articles across 5 feeds
   Generating digest with Claude...
   Sending digest email...
   Digest sent successfully!
   ```

## Configuration

### Adding or removing RSS feeds

Open `src/index.ts` and edit the `RSS_FEEDS` array near the top of the file:

```typescript
const RSS_FEEDS = [
  { name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  // Add your own feeds here:
  { name: "Hacker News", url: "https://hnrss.org/frontpage" },
];
```

Any valid RSS or Atom feed URL will work. The `name` field is just a label shown in the digest.

### Changing how many stories appear

Two constants at the top of `src/index.ts` control this:

- `MAX_ARTICLES_PER_FEED` -- How many articles to pull from each feed (default: 5)
- `MAX_DIGEST_STORIES` -- How many stories Claude selects for the final digest (default: 8)

### Changing the AI model

The `generateDigest` function uses `claude-sonnet-4-20250514` by default. You can swap to any model available on your Anthropic plan by changing the `model` field.

## Scheduling

### Option A: Local crontab (Mac/Linux)

Run your digest every morning at 7 AM:

```bash
crontab -e
```

Add this line (adjust the path to wherever you cloned this project):

```
0 7 * * * cd /path/to/daily-ai-news-digest && /usr/local/bin/node node_modules/.bin/tsx src/index.ts >> /tmp/digest.log 2>&1
```

Make sure your `.env` file is in the project directory -- the agent reads it automatically via the Anthropic SDK.

### Option B: Vercel Cron

1. Deploy this project to Vercel
2. Wrap the `main()` function in an API route handler
3. Add a `vercel.json` with a cron schedule:

   ```json
   {
     "crons": [
       {
         "path": "/api/digest",
         "schedule": "0 12 * * *"
       }
     ]
   }
   ```

### Option C: GitHub Actions

Create `.github/workflows/digest.yml`:

```yaml
name: Daily AI Digest
on:
  schedule:
    - cron: '0 12 * * *'
  workflow_dispatch:

jobs:
  digest:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm install
      - run: npm start
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
          RESEND_API_KEY: ${{ secrets.RESEND_API_KEY }}
          DIGEST_TO_EMAIL: ${{ secrets.DIGEST_TO_EMAIL }}
          DIGEST_FROM_EMAIL: ${{ secrets.DIGEST_FROM_EMAIL }}
```

## Customization Ideas

- **Change the email style** -- Edit the `buildEmailHtml` function. It's plain HTML/CSS, no framework needed.
- **Add a "top story" highlight** -- Ask Claude to pick one standout story and format it differently.
- **Filter by topic** -- Add keywords to your Claude prompt to focus on specific areas (e.g., "focus on open-source AI and developer tools").
- **Send to Slack instead** -- Replace the Resend email call with a Slack webhook POST.
- **Add more feeds** -- Any RSS/Atom feed works. Try Hacker News (`https://hnrss.org/frontpage`), ArXiv AI (`http://arxiv.org/rss/cs.AI`), or your favorite newsletters.

## Troubleshooting

- **"Failed to fetch [feed name]"** -- The RSS feed might be temporarily down or the URL might have changed. The agent will skip it and continue with the other feeds.
- **Empty digest** -- If all feeds fail, the agent exits without sending an email. Check your internet connection and that the feed URLs are still valid.
- **Email not arriving** -- Verify your Resend API key and that your sending domain is verified in the Resend dashboard. Check spam folders.
- **Anthropic API error** -- Make sure your API key is valid and you have credits available at https://console.anthropic.com.
