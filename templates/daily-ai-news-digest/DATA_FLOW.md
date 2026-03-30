# Data Flow: Daily AI News Digest

## What data leaves your machine

1. **RSS Feeds -> Your Machine**
   Your agent fetches public RSS feeds. No authentication required.

2. **Article Text -> Anthropic API**
   Article titles, descriptions, and links are sent to Claude for summarization.
   Anthropic's data retention policy applies: https://www.anthropic.com/privacy

3. **Digest HTML -> Resend API**
   The formatted digest email is sent via Resend to your configured email address.
   Resend's privacy policy applies: https://resend.com/legal/privacy-policy

## What stays on your machine

- Your API keys (in .env, never committed)
- Raw RSS feed data (fetched fresh each run, not stored)
- Configuration (feed URLs, email addresses)
