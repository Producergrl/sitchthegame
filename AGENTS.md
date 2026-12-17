# Architecture rules

- Mount play sessions with the router location key so replay, setup, and next-session navigation cannot retain completed-game state.
- Paid cards and adult safety guidance live only in the game-content Cloud function; public modules contain deck metadata and empty in-memory collections populated after server purchase verification, never persisted.
- Keep the original card sources in supabase/_content-source and preserve the function's generated cards.json when updating content so wording and card identifiers stay stable.
- Both Cloud license endpoints use the shared verifier with the original request so content access retains the same purchase checks and per-visitor rate limits.- Build in-app play links from the active session's decks, age and mode with URL-encoded values, never fixed ones, so replay keeps the family's choices and the "10+" age survives the query string.
- The locked screen shows only owner-approved public copy and a public sample question, never content from the paid card set, so the paywall keeps its meaning.
- Preview-only paid content uses game-content-preview with its own payload and the shared purchase verifier; deploy it independently so unfinished release content never changes the published game's content.
- Build both card payloads with supabase/_content-source/build-cards.ts from cards.original.json, the editorial overlay files and the pilot, never by editing cards.json by hand, so ids and questions stay stable and held situations stay marked.
