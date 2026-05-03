# Project Memory (Lessons Learned)

This is a living record of mistakes made, corrections received, and patterns learned within the specific project.

## Document Maintenance Protocol (2026-02-26)

- **Pattern**: Architecture documentation drifted from codebase reality (e.g., README claiming the system is purely deterministic while incorporating ML features).
- **Rule**: Whenever introducing new core features like Machine Learning or Generative AI, always update the primary documentation (README, architecture diagrams) to reflect the new state. Also add to `decisions.md` (ADR) explaining the rationale behind major architectural shifts.
