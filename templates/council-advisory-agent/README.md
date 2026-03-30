# Council Advisory Agent

A multi-persona advisory council that reviews your proposals, strategies, and decisions from multiple expert perspectives — then synthesizes their feedback into a unified verdict.

Based on a real advisory board system used for strategic product and business decisions.

## What It Does

You submit a proposal. The council reviews it.

Instead of getting one opinion, you get a structured review from multiple expert personas — each with their own domain expertise, blind spots, and review criteria. The council then discusses where they agree, where they disagree, and delivers a final verdict with concrete next steps.

## How It Works

The agent runs a 3-phase review process:

### Phase 1: Domain Reviews

Each council member independently reviews your proposal from their area of expertise. They assess feasibility, flag risks, and make specific recommendations. No groupthink — each persona reviews in isolation.

### Phase 2: Council Discussion

The agent synthesizes all individual reviews into a structured discussion: where the council agrees, where there are tensions between perspectives, and what questions remain unanswered.

### Phase 3: Unified Verdict

The council delivers a final verdict — **Approved**, **Approved with Conditions**, **Revise & Resubmit**, or **Rejected** — along with key tradeoffs considered and prioritized next steps.

## Default Personas

The template ships with three council members:

| Name | Role | Focus |
|------|------|-------|
| **Alex Chen** | Technical Reviewer | Architecture, feasibility, scalability, build estimates |
| **Jordan Rivera** | Business Strategist | Market positioning, revenue, competitive analysis, GTM |
| **Sam Okafor** | User Advocate | UX, accessibility, onboarding, retention, edge cases |

## Customizing Personas

You can replace or extend the default council by adding JSON files to a `personas/` directory in the project root.

Each persona file should follow this structure:

```json
{
  "name": "Morgan Zhang",
  "role": "Security & Compliance Reviewer",
  "expertise": "Application security, data privacy, regulatory compliance",
  "perspective": "Evaluates proposals through the lens of security posture and regulatory risk. Focuses on what could go wrong with data handling and what compliance requirements apply.",
  "reviewFocus": [
    "Data handling and privacy implications",
    "Authentication and authorization concerns",
    "Regulatory compliance requirements",
    "Attack surface and threat modeling",
    "Incident response readiness"
  ]
}
```

Drop one or more `.json` files into `personas/` and the agent will use those instead of the defaults.

## Setup

```bash
npm install
cp .env.example .env
# Add your Anthropic API key to .env
```

## Usage

### Review a proposal from a file

```bash
npm start -- proposal.md
```

### Review a proposal from stdin

```bash
npm start
# Paste your proposal, then press Ctrl+D
```

### Try the example proposal

```bash
npm start -- src/example-proposal.md
```

## Example Output

```
Council assembled: Alex Chen (Technical Reviewer), Jordan Rivera (Business Strategist), Sam Okafor (User Advocate)

Phase 1: Domain Reviews...

  Alex Chen is reviewing...
  Jordan Rivera is reviewing...
  Sam Okafor is reviewing...

Phase 2: Council Discussion...

Phase 3: Unified Verdict...

============================================================

---
date: 2025-01-15
subject: Council Review
members: Alex Chen, Jordan Rivera, Sam Okafor
---

# Council Review

## Phase 1 — Domain Reviews

### Alex Chen
**Domain Assessment:** The newsletter proposal is technically straightforward...

### Jordan Rivera
**Domain Assessment:** The market timing for an AI-focused newsletter is strong...

### Sam Okafor
**Domain Assessment:** The proposed content mix addresses real user needs...

## Phase 2 — Council Discussion

**Where the Council Agrees:** All three members see strong potential in...

## Phase 3 — Unified Verdict

## Council Verdict: Approved with Conditions

**Summary:** The council recommends moving forward with the newsletter...

Review saved to: review-2025-01-15.md
```

The full review is both printed to the console and saved as a markdown file for reference.

## Data Flow

See [DATA_FLOW.md](DATA_FLOW.md) for details on what data is sent to the Anthropic API and what stays on your machine.
