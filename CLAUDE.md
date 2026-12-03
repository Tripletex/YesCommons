# YesCommons

- The reference page (`src/page`) calls only the library's public API (`src/index.ts`). New features go
  into the library first, with tests, then onto the page. Never copy check-digit or lookup logic into the
  page.
- Every page text is a key in both `no` and `en` in `src/page/texts.ts` (a test checks this).
- The page generates synthetic fødselsnummer and D-numbers by default. Real-format numbers (fødselsnummer,
  D-, H- and FH-numbers, which may belong to real people) only when the user picks that number system, with
  a warning shown.
- The page generates synthetic organisation numbers (Brønnøysund's and Tenor's 2 and 3 ranges) by default. The
  real ranges (8 and 9), checked against Enhetsregisteret, only when the user picks them.
- No inline scripts in `src/page/index.html`: the Content-Security-Policy has no `'unsafe-inline'` for
  scripts.
- `npm test`, `npm run typecheck`, `npm run format:check` and `npm run build` must pass; CI runs them on
  every pull request.
