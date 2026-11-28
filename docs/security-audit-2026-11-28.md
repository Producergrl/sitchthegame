# Sitch audit, November 28, 2026

## Verified

- Real server-verified beta access, full ten-card quiz, custom answer submission, guidance, completion, fresh replay, and saved-session resume.
- All age groups and discussion, quiz, and roleplay modes checked; public legal and recovery pages remain accessible without a key.
- Forged legacy unlock flags do not unlock; verification outages preserve the saved key but deny access.
- Protected card service rejects missing keys with 400 and invalid keys with 403, without card data.
- All 332 cards exactly match the pre-migration built data, including questions, answers, guidance, identifiers, and ordering.
- Browser runtime errors: none in verified flows. Latest automatic compilation: successful.
- 45 tests passed; the pre-existing optional domain-health test remains skipped.
- Production dependency scanner reports no known vulnerabilities. Zod resolves to 4.6.7.

## Changes

- Play Again starts a fresh ten-card Quick Play quiz; same-path session navigation remounts rather than retaining completion state.
- Corrected smoke-test Play Now matching and made it actually submit a custom answer and advance.
- Paid cards moved outside the public application import graph. Cloud checks the purchase before returning cards, held only in memory; player progress remains local.
- Open pages revalidate purchases every five minutes and on focus/visibility return after a one-minute cooldown.
- Compatible dependency refreshes applied without forcing transitive versions.

## Limitations and remaining work

- Revocation is bounded, not immediate: an already-open page may continue until its next check. Paid buyers can still copy content already delivered to their device. No browser game can recall downloaded content.
- Full npm audit reports 19 development-tool dependency entries, including Vite, Vitest/tinypool, esbuild, glob/minimatch, typography parser, TypeScript lint tooling, and Drizzle tooling. Some require major upgrades or upstream range changes. Larger tool changes await user approval; do not describe the entire dependency tree as clean.
- The play-through used a real beta code, not a new paid Gumroad purchase. Refund UI verification used a simulated revoked response after real beta unlock.
- Device audio quality and microphone permissions on physical iPhone/Android devices were not verified by headless browser tests.
- Publish the frontend to remove question data from the currently published app. Previously published assets or copies cannot be recalled.