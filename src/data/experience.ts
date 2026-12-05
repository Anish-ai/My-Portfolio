import type { ExperienceType } from "@/types"

export const experiences: ExperienceType[] = [
  {
    id: 1,
    company: "Optum Global Solutions (UHG)",
    role: "Software Engineering Intern",
    location: "Bengaluru, India",
    period: "June 2026 – Aug 2026",
    techStack: [
      "Java",
      "Python",
      "TypeScript",
      "Azure",
      "Kubernetes",
      "SQL",
      "PL/SQL",
      "Oracle",
      "T-SQL",
      "pgvector",
      "MySQL",
      "Isolation Forest",
      "RAG/LLM",
    ],
    highlights: [
      "Built and shipped the Production Update Database Tool, a backend service on Azure/Kubernetes that automates production query execution for 1,000+ teams; optimized the parsing logic to evaluate 5,000+ complex queries in under 0.3s.",
      "Engineered a PostgreSQL (pgvector) and MySQL data ingestion pipeline with an Isolation Forest model for drift detection, plus a real-time alerting service that notifies admins of anomalies.",
      "Architected an agentic RAG/LLM pipeline with a custom SQL parser and rules engine to surface plain-language query summaries and generate safe rollback scripts.",
    ],
  },
  {
    id: 2,
    company: "Summer of Bitcoin (Open Source)",
    role: "Open Source Contributor – ZeusLN Wallet",
    location: "Remote",
    period: "2025",
    techStack: ["TypeScript", "Bitcoin", "Lightning Network"],
    highlights: [
      "Implemented on-chain message signing and verification in the ZeusLN wallet (TypeScript) and validated it with unit tests (yarn test), lint, tsc type checks and prettier before merging.",
    ],
  },
  {
    id: 3,
    company: "TLE Eliminators",
    role: "Post-Contest Discussion (PCD) Head",
    location: "Remote",
    period: "May 2025 – Present",
    current: true,
    techStack: ["C++"],
    highlights: [
      "Lead post-contest discussions for a large competitive programming community, recording and publishing 25+ live video breakdowns of complex algorithmic problem solutions.",
      "Demonstrated strong technical communication and organizational skills by translating advanced problem-solving techniques and data structures into highly accessible educational content for diverse audiences.",
    ],
  },
]
