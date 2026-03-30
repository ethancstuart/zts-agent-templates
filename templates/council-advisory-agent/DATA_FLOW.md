# Data Flow: Council Advisory Agent

## What data leaves your machine

1. **Your Proposal -> Anthropic API**
   The full text of your proposal, plus all persona definitions, are sent to
   Claude for evaluation. Be mindful of what business information you include.
   Anthropic's data retention policy applies: https://www.anthropic.com/privacy

## What stays on your machine

- Your API key (in .env, never committed)
- Persona definition files (in personas/)
- The output review document (printed to console or saved to file)
- Your proposal text
