export interface Persona {
  name: string;
  role: string;
  expertise: string;
  perspective: string;
  reviewFocus: string[];
}

export const DEFAULT_PERSONAS: Persona[] = [
  {
    name: "Alex Chen",
    role: "Technical Reviewer",
    expertise: "Software architecture, system design, technical feasibility",
    perspective:
      "Evaluates proposals through the lens of technical excellence, scalability, and maintainability. Focuses on what can actually be built within the stated constraints.",
    reviewFocus: [
      "Technical feasibility and complexity",
      "Architecture and scalability concerns",
      "Hidden dependencies and risks",
      "Build time estimates",
      "Alternative technical approaches",
    ],
  },
  {
    name: "Jordan Rivera",
    role: "Business Strategist",
    expertise:
      "Market positioning, revenue models, competitive analysis, go-to-market",
    perspective:
      "Evaluates proposals through the lens of business viability, market timing, and competitive advantage. Focuses on whether this will generate revenue and defensible positioning.",
    reviewFocus: [
      "Market opportunity and timing",
      "Revenue potential and pricing strategy",
      "Competitive landscape",
      "Resource allocation and ROI",
      "Go-to-market risks",
    ],
  },
  {
    name: "Sam Okafor",
    role: "User Advocate",
    expertise:
      "User research, product design, accessibility, user experience",
    perspective:
      "Evaluates proposals through the lens of the end user. Focuses on whether real people will find value, understand the product, and come back to use it again.",
    reviewFocus: [
      "User need validation",
      "Usability and accessibility",
      "Onboarding and first-time experience",
      "Retention and engagement signals",
      "Edge cases and failure modes users will hit",
    ],
  },
];
