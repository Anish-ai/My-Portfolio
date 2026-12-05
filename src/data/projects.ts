import type { ProjectType } from "@/types";

export const projects: ProjectType[] = [
  {
    id: 1,
    title: "FirstRow",
    skills: ["Java 21", "Spring Boot 3.5", "Spring Security", "PostgreSQL 16", "Flyway", "React", "TypeScript", "Docker", "GitHub Actions", "Grafana", "k6"],
    links: {
      github: "https://github.com/Anish-ai/firstrow",
      live: "https://first-row-book.vercel.app",
      docs: "https://firstrow.onrender.com/swagger-ui.html",
    },
    description:
      "A full-stack concurrent seat booking platform (REST API + React UI). Prevents double booking under contention with an atomic conditional SQL UPDATE and a partial unique index: 0 double bookings in a 200-user k6 load test (200 seats sold in ~1s, p95 < 220 ms). Retry-safe checkout with idempotency keys, 5-minute seat holds via lazy expiry, per-user token-bucket rate limiting and RFC 7807 errors. 112 backend tests (JUnit 5, Mockito, Testcontainers; 98% line coverage) including a 50-thread race test, CI/CD on GitHub Actions, Micrometer metrics with a Grafana dashboard and Prometheus alerts, and an accessible keyboard-friendly seat map.",
    thumbnail: "/stack/firstrow.png",
    note: "0 double bookings under load",
    date: "Nov 2026",
  },
  {
    id: 2,
    title: "OneIITP",
    skills: ["React Native", "Next.js", "TypeScript", "Firebase", "Azure AD", "Google Sheets API", "Vercel"],
    links: {
      live: "https://oneattend.vercel.app/",
      playstore: "https://play.google.com/store/apps/details?id=com.oneiitp.app",
      appstore: "https://apps.apple.com/in/app/oneiitp/id6742688561"
    },
    description:
      "Official IIT Patna student app, built, launched and maintained end to end in production for 3,000+ active users: 4,000+ downloads, 30,000+ reads, a 4.9/5 rating and a 40% rise in engagement. Features a QR-based anti-proxy attendance system with auto-refreshing codes that cut proxy attendance by 90%, the OneAttend web portal for professor-side attendance analytics, and live bus schedules synced via the Google Sheets REST API.",
    thumbnail: "/stack/oneiitp.png",
    note: "used by 3,000+ students",
    date: "Aug 2024",
  },
  {
    id: 3,
    title: "Facility Routing Engine",
    skills: ["Next.js", "React 19", "TypeScript", "Zustand", "Canvas API", "A*/Dijkstra", "Vercel"],
    links: {
      github: "https://github.com/Anish-ai/facility-routing-engine",
      live: "https://evacu-aid-routing-engine.vercel.app/"
    },
    description:
      "An indoor navigation system modeled as a weighted graph, implementing A* and Dijkstra algorithms for optimal pathfinding. Features emergency-aware routing for fire, medical, security, smoke, and hazmat scenarios with dynamic rerouting around hazardous zones. Includes constraint-based routing rules such as fire-safe routing, emergency-zone avoidance, and stair preference over lifts during fire scenarios.",
    thumbnail: "/stack/facility-routing.png",
    date: "Mar 2026",
  },
  {
    id: 4,
    title: "Mock Interview AI",
    skills: ["Next.js", "Tailwind CSS", "TypeScript", "Gemini API", "Murf AI", "WebRTC", "face-api.js"],
    links: {
      github: "https://github.com/Anish-ai/AI-Interviewer",
      live: "https://mockinterviewai.vercel.app/"
    },
    description:
      "Mock Interview AI is an advanced browser-based platform that simulates realistic interviews using voice-based interaction, facial expression tracking, and dynamic and detailed feedback to help students improve communication skills and confidence.",
    thumbnail: "/stack/mockinterview.png",
    date: "Dec 2025",
  },
  {
    id: 5,
    title: "WinRegi",
    skills: ["Python", "PyQt", "SQLite", "Windows API", "Registry", "NLP", "Machine Learning"],
    links: {
      github: "https://github.com/Anish-ai/WinRegi/",
    },
    description:
      "AI-powered Windows control center that applies settings and registry tweaks via natural language queries. Features Windows API integration, secure registry modifications, PowerShell automation, and SQLite-based persistent user preferences. Impact: Enhanced Windows settings navigation, improving accessibility and productivity.",
    thumbnail: "/stack/winregi.png",
    date: "Nov 2025",
  },
  {
    id: 6,
    title: "CollabNest",
    skills: ["Next.js", "TypeScript", "Prisma", "Firebase", "Node.js", "PostgreSQL", "WebSockets", "Tailwind CSS"],
    links: {},
    description:
      "A platform for IIT Patna students to share ideas and form teams. Features skill-based project matching, real-time messaging via WebSockets, Firebase OAuth authentication with role-based access, and an admin dashboard for project moderation.",
    thumbnail: "/stack/collabnest.png",
    date: "Oct 2025",
  },
  {
    id: 7,
    title: "VaultX",
    skills: ["Next.js", "Node.js", "Express.js", "PostgreSQL", "Prisma", "Tailwind CSS", "JWT", "Nodemailer"],
    links: {
      live: "https://cyber-insec-casseopeia.vercel.app/",
    },
    description:
      "A secure digital banking platform with MFA, asset transfers, investment management, and loan applications. Features JWT authentication, OTP verification, and real-time notifications. Built with Next.js, Express.js, and PostgreSQL for scalability and security.",
    thumbnail: "/stack/vaultx.png",
    date: "Sep 2025",
  }
];