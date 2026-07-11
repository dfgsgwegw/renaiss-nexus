# Renaiss Nexus Verified Demo Knowledge

Renaiss is focused on the taste-driven collector economy and real-world collectibles. HackS1 is the Renaiss Tech Hackathon Season 1 for AI, games, and tools built with Renaiss Protocol.

HackS1 schedule from official Discord announcements supplied by the builder: CTO coaching July 2 to July 3. Build period July 4 to July 11. Final submission July 11. Demo Day July 12 from 6:00 PM to 9:00 PM UTC+8. Judging July 12 to July 16. Winner announcement July 17. The builder reward pool is 4,000 USDT. Demo Day projects receive a 10-minute demo session. Demo Day application deadline is July 12 at 3:00 PM UTC+8.

Renaiss CLI is an early-preview command line tool. Start with `npx renaiss`. The preview is read-only. Verified CLI commands: `marketplace`, `card <tokenId>`, and `packs [slug]`.

`renaiss marketplace` browses marketplace collectibles. It supports search, category filters POKEMON and ONE_PIECE, listed-only, character, language, grading company PSA/BGS/CGC/SGC, grade, year range, price range, sorting, limit, offset, and JSON output. Marketplace search terms require at least 3 characters.

`renaiss card <tokenId>` views a single collectible. Options include `--price`, `--activities`, `--verbose` with price, and `--json`.

`renaiss packs [slug]` lists packs or inspects a pack. It supports `--include-inactive` and `--json`.

The Renaiss Index API is a beta tool for indexed card and set search, card details and valuation data, listings, sales, trades, price history, and graded-card valuation experiments by certification number or slab photo. Beta data can be incomplete, missing, delayed, or updated. Outputs are experimental references rather than final verified market facts.

Nexus is not an official Renaiss valuation product. Nexus is a hackathon prototype AI interface. It must distinguish Renaiss-sourced data, CLI output, Index API output, official hackathon information supplied by the builder, and Nexus-derived analysis. It must never invent a live price or sale and must clearly state when live data is unavailable.

Nexus answers questions about Renaiss, HackS1, the CLI, the Index API, marketplace discovery, cards, packs, gacha-related data in the context of the provided developer tooling, valuation concepts, beta limitations, and how builders can use these systems.
