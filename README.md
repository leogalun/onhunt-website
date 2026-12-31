# OnHunt marketing

Static Astro, strict TypeScript and Markdown. No application checkout required. Use Node 26.13.1 (nvm use), npm ci and npm run dev. The project is local until approved. Never publish dist to a shared root with delete enabled.

    npm run lint
    npm run check
    npm run build
    npm test
    bash scripts/releases.sh
    npm run preview -- --host 127.0.0.1 --port 4321

Open http://127.0.0.1:4321/ after build. Chrome stable is required for Playwright. Preview serves generated files. Use the explicit /sl/404/ route for design review. Apache controls actual errors. macOS developers can run bash scripts/apache.sh on loopback with stock Apache and port 18479 free. The local harness emulates the TLS flag. Never copy that test flag to production. Run node scripts/visual.mjs after creating preview/ and starting preview. Use node scripts/interaction.mjs for a small synthetic timing sample.

## Editing

- src/site.ts holds page identifiers, language codes, groups, URLs and integrations. src/locales has one catalog per language. Text keys correspond to IDs and ID plus Text for the page body. A tilde separates paragraphs. Question and action strings are ordered delimited lists. Preserve action order with src/pricing.ts. Routes currently derive from titles. Freeze the old slug in path() and add an explicit permanent redirect ahead of the generic rules if any published URL changes. Update tests, llms.txt and smoke URLs together.
- Add a locale via a complete JSON catalog imported into catalog, update code(), prefix(), test and verifier lists, article collection, localized ErrorDocument, thumbnails and downloads. Add documents and language-specific search research. Validate metadata, German or longer lines and reciprocal alternates. Missing article translations go to the target blog index in the switcher and are excluded from hreflang. x-default is English where available and a consistent available version for local-only topics.
- Duplicate a Markdown entry under src/articles/LANG/. Use a unique file and URL slug, category, localized tags, source, accurate date and optional updated date only after substantive revision. Use topic to pair equivalent pages. Headings start at H2. Verify each outbound reference, examples and editorial rights. Update the launch draft dates to actual publication. Category illustrations live in public/. Add a new SVG when introducing a category and validate with the build. The current two articles per language fit one page. Introduce numbered static pagination as the archive grows.
- Site-wide metadata and schema live in Head.astro. The production build runs scripts/verify.mjs to validate and write RSS, sitemap index, six maps and revision marker. Run node scripts/verify.mjs --report to refresh docs/SITEMAP.md. robots.txt and llms.txt are explicit public files. Revalidate crawler policies quarterly.
- Keep unconfirmed package quotes null. Verify a redacted authenticated live catalog (mode, enabled products, gross minor units, currency and tax). For verified two-decimal currencies enter quote with currency and minor. Adapt conversion for other minor-unit conventions. Refresh price wording in all catalogs. Run node scripts/prices.mjs ../onhunt as an optional local comparison of SQL seed values only. It never authenticates. Do not expose private functions or secrets.
- To publish a new assistant, verify the live listing and tools, then replace the null listing URL in src/site.ts, review the private draft in docs/PRODUCT.md, localize any extra instructions and revise the explicit publication guard in scripts/verify.mjs for the verified listing. Run the full suite. No provider SDK needed.
- Artwork uses the official stacked mark, locally bundled Manrope, brand #13599A and CSS tokens in src/style.css. The light design keeps paper and app screenshots consistent. No theme persistence. Shared layout caps at 1180px, responsive navigation at 1020px, columns collapse at 760px and mobile art at 640px. Use native disclosure controls, visible keyboard focus and reduced motion. Do not rely on screenshots to convey essential instructions.
- scripts/capture.mjs is an optional asset-authoring tool. It caches the public app shell and static assets, intercepts backend traffic and injects scripts/demo.mjs fixtures locally. Never connect real accounts. Review every regenerated screenshot. scripts/social.mjs generates local social PNGs and smaller AVIF board variants against the built preview. Rebuild after refreshing assets. No runtime network dependency on the app.

## Records

[Progress and tests](docs/STATUS.md) · [Inventory](docs/PRODUCT.md) · [Search strategy and calendar](docs/SEARCH.md) · [Page inventory](docs/SITEMAP.md) · [Legal review](docs/LEGAL.md) · [Deployment and rollback](docs/RELEASE.md)
