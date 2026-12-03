# YesCommons

An npm module collection of useful tools for testing and troubleshooting
software in the accounting industry.

See the [reference page](https://tripletex.github.io/YesCommons) in action.

### The library

`src/index.ts` is the package's entry point. The library can:

- **Organisasjonsnummer** — generate, validate, look up in Brønnøysund's Enhetsregisteret
  (`lookupOrgnr`: unit, sub-unit, deleted or free) and generate a number the register does not know
  (`generateFreeOrgnr`). Real numbers start with 8 or 9 (`generateRealOrgnr`); `generateSyntheticOrgnr`
  uses the 2 and 3 ranges that Brønnøysund and Skatteetaten's Tenor keep for synthetic test organisations,
  and `isSyntheticOrgnr` recognises them.
- **Fødselsnummer / D-nummer** — generate **synthetic** numbers (`generateSyntheticFnr`: month + 80, the
  scheme Skatteetaten's test environment Tenor uses; D-numbers also day + 40), so a generated number never
  belongs to a real person. `parseFnr` recognises fødselsnummer, D-, H-, FH- and synthetic numbers and reads
  out date of birth and gender. `generateClassicFnr` makes fødselsnummer, D-, H- and FH-numbers in
  the real format, with an optional date of birth and gender; like the older `generateFnr` family, its numbers
  can belong to real people.
- **Kontonummer and IBAN** — generate for a random bank, a named bank or a registry number
  (from `src/data/bankregistry.json`), validate either form, convert to IBAN, list the banks.
- **KID** — generate and validate MOD10 and MOD11.
- **Postnummer → poststed** — live at Bring (`lookupPostalCode`) or offline from the bundled table
  (`postnummer`).

The online lookups take a `fetch` function as an optional last argument.

### The reference page

`src/page` is the reference page: `index.html` (markup and CSS), `app.ts` (reads the form and calls the
library, nothing else) and `texts.ts` (every text in Norwegian and English). webpack bundles it with the
library into `dist/`. Everything runs in the browser; the only outside calls are Bring's postcode API and
Brønnøysund's register API, and the page's Content-Security-Policy allows nothing else.

The fødselsnummer generator makes synthetic numbers unless you pick the real-format number system, which adds
H- and FH-numbers and shows a warning. The bank picker keeps its choice in the address, for example
<https://tripletex.github.io/YesCommons/?bank=DNB%20Bank%20ASA&regnr=1503>.

### Development

```bash
npm ci           # Node version in .nvmrc
npm test         # compiles the tests with tsc and runs them with node --test
npm run build    # lib/ (the npm package) and dist/ (the page)
npm start        # the page on http://localhost:3001
```

`.github/workflows/ci.yml` runs the type check, format check, tests and both builds on every pull request.
`.github/workflows/pages.yml` runs the same job on `master` and publishes `dist/` to GitHub Pages.

The data files are updated by hand: `npm run download-bankregistry` for the bank registry (bits.no) and
`node going_postal.js` for the postcode table (Bring). Check the diff: the bank registry has entries added by
hand.

### Disclaimer

The tools are provided as-is and are for testing purposes only. Every number is
randomly generated and do not represent any real company or other entity.

### About the project

Inspired by [NoCommons](https://github.com/bekkopen/NoCommons), YesCommons provides
tools for generating and validating data specific to Norway and Norwegian Citizens
in the context of business and accounting.

This project is under development and there are many tools to add.
Pull requests are welcomed!
