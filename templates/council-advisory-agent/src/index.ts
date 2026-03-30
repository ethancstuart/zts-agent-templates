import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, existsSync, readdirSync, writeFileSync } from "fs";
import { resolve } from "path";
import { DEFAULT_PERSONAS, type Persona } from "./personas.js";

const anthropic = new Anthropic();

function loadPersonas(): Persona[] {
  const personasDir = resolve(process.cwd(), "personas");
  if (!existsSync(personasDir)) return DEFAULT_PERSONAS;

  const files = readdirSync(personasDir).filter((f: string) =>
    f.endsWith(".json")
  );

  if (files.length === 0) return DEFAULT_PERSONAS;

  return files.map((file: string) => {
    const content = readFileSync(resolve(personasDir, file), "utf-8");
    return JSON.parse(content) as Persona;
  });
}

async function getDomainReview(
  persona: Persona,
  proposal: string,
  allPersonas: Persona[]
): Promise<string> {
  const otherMembers = allPersonas
    .filter((p) => p.name !== persona.name)
    .map((p) => `${p.name} (${p.role})`)
    .join(", ");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1500,
    messages: [
      {
        role: "user",
        content: `You are ${persona.name}, a ${persona.role} on an advisory council.

Your expertise: ${persona.expertise}
Your perspective: ${persona.perspective}

You are reviewing the following proposal alongside other council members: ${otherMembers}.

Review focus areas:
${persona.reviewFocus.map((f) => `- ${f}`).join("\n")}

## Proposal

${proposal}

## Your Task

Write your domain review of this proposal. Structure it as:

1. **Domain Assessment** — Your overall read on this proposal from your area of expertise. Be direct and specific.

2. **Recommendations** — 2-4 specific, actionable recommendations. For each one, explain why it matters and what happens if it's ignored.

3. **Risk Flags** — Any risks or blind spots you see that the proposer may not have considered.

4. **Cross-Domain Notes** — Anything you think the other council members should weigh in on from their domains.

Be honest, specific, and constructive. Don't hedge. If something is a bad idea, say so and explain why. If something is strong, say that too.`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  return textBlock?.text ?? "";
}

async function getCouncilDiscussion(
  personas: Persona[],
  proposal: string,
  reviews: Map<string, string>
): Promise<string> {
  const reviewsSummary = Array.from(reviews.entries())
    .map(([name, review]) => `### ${name}\n\n${review}`)
    .join("\n\n---\n\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2000,
    messages: [
      {
        role: "user",
        content: `You are the facilitator of an advisory council. The council has ${personas.length} members:

${personas.map((p) => `- **${p.name}** — ${p.role}: ${p.expertise}`).join("\n")}

They just reviewed this proposal:

${proposal}

Here are their individual reviews:

${reviewsSummary}

## Your Task

Synthesize the council's reviews into a structured discussion section:

1. **Where the Council Agrees** — Identify 3-5 points of consensus across all reviewers. These are the strongest signals.

2. **Where the Council Has Tensions** — Identify 2-3 areas where reviewers disagree or see tradeoffs differently. For each tension, explain both sides and propose a resolution.

3. **Questions for the Proposer** — 3-5 questions the council needs answered before giving a final verdict. These should be specific, not generic.

Be direct and specific. Reference individual council members by name when attributing positions.`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  return textBlock?.text ?? "";
}

async function getUnifiedVerdict(
  personas: Persona[],
  proposal: string,
  reviews: Map<string, string>,
  discussion: string
): Promise<string> {
  const reviewsSummary = Array.from(reviews.entries())
    .map(([name, review]) => `### ${name}\n\n${review}`)
    .join("\n\n---\n\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1500,
    messages: [
      {
        role: "user",
        content: `You are the facilitator delivering the final verdict of an advisory council review.

Council members: ${personas.map((p) => `${p.name} (${p.role})`).join(", ")}

Proposal:
${proposal}

Individual reviews:
${reviewsSummary}

Council discussion:
${discussion}

## Your Task

Deliver the unified council verdict. Structure it as:

## Council Verdict: [Approved / Approved with Conditions / Revise & Resubmit / Rejected]

**Summary:** 2-3 sentences on the overall assessment.

**Conditions (if applicable):** Numbered list of specific conditions that must be met. Each condition should be actionable and measurable.

**Key Tradeoffs:** 2-3 tradeoffs the council weighed, with the reasoning for the chosen direction.

**Recommended Next Steps:** 3-5 concrete next steps, in priority order, with rough time estimates if applicable.

Be decisive. The proposer needs a clear answer, not more ambiguity.`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  return textBlock?.text ?? "";
}

async function main() {
  const proposalPath = process.argv[2];
  let proposal: string;

  if (proposalPath) {
    const fullPath = resolve(process.cwd(), proposalPath);
    if (!existsSync(fullPath)) {
      console.error(`File not found: ${fullPath}`);
      process.exit(1);
    }
    proposal = readFileSync(fullPath, "utf-8");
  } else {
    console.log(
      "Paste your proposal below, then press Ctrl+D when done:\n"
    );
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) {
      chunks.push(chunk);
    }
    proposal = Buffer.concat(chunks).toString("utf-8").trim();
  }

  if (!proposal) {
    console.error("No proposal provided. Usage: npm start -- proposal.md");
    process.exit(1);
  }

  const personas = loadPersonas();
  console.log(
    `\nCouncil assembled: ${personas.map((p) => `${p.name} (${p.role})`).join(", ")}\n`
  );

  // Phase 1: Domain Reviews
  console.log("Phase 1: Domain Reviews...\n");
  const reviews = new Map<string, string>();

  for (const persona of personas) {
    console.log(`  ${persona.name} is reviewing...`);
    const review = await getDomainReview(persona, proposal, personas);
    reviews.set(persona.name, review);
  }

  // Phase 2: Council Discussion
  console.log("\nPhase 2: Council Discussion...\n");
  const discussion = await getCouncilDiscussion(
    personas,
    proposal,
    reviews
  );

  // Phase 3: Unified Verdict
  console.log("Phase 3: Unified Verdict...\n");
  const verdict = await getUnifiedVerdict(
    personas,
    proposal,
    reviews,
    discussion
  );

  // Assemble full review
  const date = new Date().toISOString().split("T")[0];
  const output = `---
date: ${date}
subject: Council Review
members: ${personas.map((p) => p.name).join(", ")}
---

# Council Review

**Date:** ${date}
**Subject:** Proposal Review
**Members:** ${personas.map((p) => `${p.name} (${p.role})`).join(", ")}

---

## Phase 1 — Domain Reviews

${Array.from(reviews.entries())
  .map(([name, review]) => `### ${name}\n\n${review}`)
  .join("\n\n---\n\n")}

---

## Phase 2 — Council Discussion

${discussion}

---

## Phase 3 — Unified Verdict

${verdict}
`;

  // Output to console
  console.log("\n" + "=".repeat(60) + "\n");
  console.log(output);

  // Save to file
  const outputPath = resolve(process.cwd(), `review-${date}.md`);
  writeFileSync(outputPath, output, "utf-8");
  console.log(`\nReview saved to: ${outputPath}`);
}

main().catch(console.error);
