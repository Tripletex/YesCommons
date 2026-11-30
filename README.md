# YesCommons

An npm module collection of useful tools for testing and troubleshooting
software in the accounting industry.

See the [reference page](https://tripletex.github.io/YesCommons) in action.

### The reference page

`index.html` is one self-contained page (inline HTML, CSS and JavaScript, no build step) that generates and
validates Norwegian test values. It does more than the library:

- **Organisasjonsnummer** — generated numbers are checked against Brønnøysund's Enhetsregisteret
  (`data.brreg.no`) so they are not in use today; validation shows who holds a number and whether it is active.
- **Fødselsnummer / D-nummer** — generated **synthetic** only (month + 80, the scheme Skatteetaten's test
  environment Tenor uses; D-numbers also day + 40), so a generated number never belongs to a real person.
  Validation recognises every kind and reads out date of birth and gender.
- **Kontonummer and IBAN** — generate both for a random Norwegian bank from `bankregistry.json`, or validate either.
- **KID** (MOD10/MOD11) and **postnummer → poststed** (Bring).
- **Values per click** (1 by default; 10/50/100 give a list with copy-all and CSV download) and a
  **Norwegian/English** toggle.

Everything runs in the browser; the only outside calls are Bring's postcode API and Brønnøysund's register API,
and the page's Content-Security-Policy allows nothing else. GitHub Pages serves it from the root of `master`
(`.nojekyll` makes Pages serve the files as they are). Run it locally with `python -m http.server` in the repo
root and open <http://localhost:8000>.

The previous reference page, built from the npm library with webpack, is kept as `demo.html`
(`npm run build` still uses it as its template).

### Disclaimer

The tools are provided as-is and are for testing purposes only. Every number is
randomly generated and do not represent any real company or other entity.

### About the project

Inspired by [NoCommons](https://github.com/bekkopen/NoCommons), YesCommons provides
tools for generating and validating data specific to Norway and Norwegian Citizens
in the context of business and accounting.

This project is under development and there are many tools to add.
Pull requests are welcomed!

Currently, the project provides tools to:

- Generate "Organisasjonsnummer"
- Generate "Bankkontonummer" - using the bank register registry
- Generate "KID-nummer"
- Generate "Fødselsnummer"
- Validate "Bankkontonummer"
- Validate "KID-nummer"
- Validate "Fødselsnummer"
- "Postnummer -> kommune" look up
