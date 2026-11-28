# Git Command Flow Builder

An interactive step-by-step wizard designed to visualize complex Git workflows in real-time. Select customized strategies for branching, committing, merging, rebasing, and pushing to see instant command console generation and live repository graph changes.

**Live Demo:** [git-command-flow-builder.vercel.app](https://git-command-flow-builder.vercel.app/)

---

## Key Features

*   **Interactive Guided Sandbox:** Navigate through structured Git milestone tracks using an intuitive step-by-step setup.
*   **Live Repository Visualizer:** Watch branches, commits, merges, and rebases form an interactive CSS/SVG layout instantly.
*   **Dynamic Command Console:** Custom names and description values replace execution placeholders on the fly. One-click copying enabled.
*   **Multi-Strategy Workflows:** Evaluate alternative outcomes such as Fast-Forward vs. Explicit Merges, and Standard vs. Force/Lease Pushing.
*   **Sidebar State-Locking:** Lock blueprints safely during ongoing configurations to prevent accidental configuration breakages.

---

## Tech Stack

*   **Core:** React 19 & TypeScript
*   **Styling:** Tailwind CSS v4 (First-party Vite compilation plugin)
*   **Icons:** Lucide React
*   **Bundler:** Vite
*   **Deployment:** Vercel

---

## Project Architecture (Atomic & Domain-Driven)

```text
src/
├── components/             # Reusable UI Primitives
│   ├── ui/                 # Atoms (Button, Badge, Card, Input)
│   └── common/             # Shell Layouts (Navbar, Sidebar)
├── features/               # Domain-driven Modules
│   └── flow-builder/
│       ├── components/     # Feature components (FlowCanvas, TerminalPreview)
│       ├── hooks/          # Custom calculation hooks (useGitGraph)
│       ├── store/          # Local storage persist stores (flowStore)
│       └── utils/          # Command substitution engine (gitCommandGenerator)
├── hooks/                  # Global shared hooks (useLocalStorage)
└── utils/                  # Workflow presets & helpers (flowPresets, cn)
```

---

## Getting Started

### Prerequisites

*   Node.js `^20.19.0 || >=22.12.0` (matches the `engines` field in `package.json`; required by Vite 8)
*   npm (the repo ships a `package-lock.json` lockfile)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/mmy-lana/git-command-flow-builder.git
   cd git-command-flow-builder
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   ```

5. Run the test suites (template-engine unit tests + injection regression tests):
   ```bash
   npm test
   ```

6. Lint the project:
   ```bash
   npm run lint
   ```

---

## License

Licensed under the [MIT License](LICENSE). The `license` field in `package.json` matches (`MIT`).

---
