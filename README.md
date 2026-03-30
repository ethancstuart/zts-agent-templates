# ZTS Agent Templates

Free, open-source AI agent templates for non-engineers. Fork, customize, ship.

Built with TypeScript and the [Anthropic SDK](https://docs.anthropic.com/en/docs/sdks). Part of the [Zero to Ship](https://zerotoship.app) ecosystem.

## Templates

| Template | Difficulty | Description |
|----------|-----------|-------------|
| [Daily AI News Digest](./templates/daily-ai-news-digest) | Beginner | Scans RSS feeds, summarizes top AI stories, emails you a daily digest |
| [Council Advisory Agent](./templates/council-advisory-agent) | Intermediate | Multi-persona decision review system — submit a proposal, get structured feedback from multiple AI advisors |
| [Data Monitor Agent](./templates/data-monitor-agent) | Intermediate | Watches metrics and alerts you when thresholds are crossed |
| [PR Review Agent](./templates/pr-review-agent) | Advanced | Reviews GitHub PRs for security, quality, and missing tests |

## Which Template Should I Start With?

**New to agents?** Start with the **Daily AI News Digest**. It's the simplest template — configure RSS feeds, add your API keys, and you have a working agent in 30 minutes.

**Making strategic decisions?** The **Council Advisory Agent** is the most unique template. It runs your proposals through a board of AI advisors with different perspectives. Based on a real system used to make every decision for Zero to Ship.

**Want to automate monitoring?** The **Data Monitor Agent** watches any metric you care about and alerts you only when something needs attention.

**Working with code?** The **PR Review Agent** adds AI-powered code review to your GitHub repos. Best for developers or teams with some engineering experience.

## Quick Start

```bash
# 1. Fork this repo on GitHub

# 2. Clone your fork
git clone https://github.com/YOUR_USERNAME/zts-agent-templates.git
cd zts-agent-templates

# 3. Pick a template
cd templates/daily-ai-news-digest

# 4. Install dependencies
npm install

# 5. Configure environment
cp .env.example .env
# Edit .env with your API keys

# 6. Run
npm start
```

## Prerequisites

- **Node.js 18+** — [Download](https://nodejs.org/)
- **Anthropic API Key** — [Sign up](https://console.anthropic.com)
- **Resend API Key** (for email templates) — [Sign up](https://resend.com) (free tier works)

## Important: Protect Your API Keys

These templates use `.env` files for secrets. Every template includes a `.gitignore` that excludes `.env` from version control.

**Never commit your `.env` file.** If you accidentally push an API key:
1. Rotate it immediately at the provider's dashboard
2. Consider the old key compromised
3. Check your git history and use `git filter-branch` or BFG Repo-Cleaner to remove it

## Data Flow

Every template includes a `DATA_FLOW.md` that explains exactly what data goes where. Read it before running any template. Know what leaves your machine.

## Learn More

- [The Agent Builder Guide](https://zerotoship.app/guides/agent-builder) — Full walkthrough of what agents are and how to build them
- [Zero to Ship Course](https://zerotoship.app) — 16-module course teaching non-engineers to build real products with AI
- [MCP Plugins for Non-Engineers](https://zerotoship.app/resources/mcp-plugins) — Connect your AI tools to external services

## License

MIT License. Use these templates however you want.

---

Built by [Ethan Stuart](https://ethancstuart.com) with [Claude Code](https://claude.ai/code).
