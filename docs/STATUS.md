# Delivery record · 31 December 2026

**Local review only.** No push, customer access, checkout, Supabase calls, production replacement, GitHub configuration changes or sibling changes. Keep the release gate off pending approval. This is a working preview with unresolved publication checks.

| Phase | Result |
|---|---|
| 1 | Empty main initialized locally, AGENTS.md, Astro 7.5.5, strict TypeScript, npm lock, [app evidence](PRODUCT.md). |
| 2 | [Qualitative regional research, competitor map and six-month calendar](SEARCH.md). No paid keyword metrics. |
| 3 | Official logo, local font, light theme, responsive navigation and illustrated landscape. Native HTML disclosures. |
| 4 | Six homepages with signup, actual board preview, interactive application journey and guided onboarding, AI example, costs, privacy, resources, FAQ and footer. |
| 5 | Guided setup and eight tools, integration overview, Claude and ChatGPT via MCP. 66 real app interface screenshots using 18 fictional opportunities, one profile, four CV variants, four letters, synthetic assessments and stage-based reminder dates. Titles and example data inside the app are fictional candidate input. |
| 6 | Pricing, contact, about, support, FAQs. 12 action costs, first successful import allowance and three seed bundles checked against sibling SQL. Prices from owner screenshot. Live checkout status still needs verification. |
| 7 | Seven standalone legal drafts and a company section on Contact in each locale. [Legal review and missing evidence](LEGAL.md) required before publication. |
| 8 | Two original articles per locale, downloadable examples in editable text, RSS, structured data and related links. Publication dates are draft review dates until first release. |
| 9 | en, de, sl, hr, sr-Latn, bs. 28 regular pages, two articles and a 404 for each. Native editorial and legal sign-off pending. |
| 10 | [180-URL map](SITEMAP.md), six XML sitemaps and feeds, JSON-LD, canonicals, alternates, direct answers and robots controls. |
| 11 | [Workflow, hosting runbook and recovery](RELEASE.md) prepared. Local Apache and simulated filesystem tests passed. Actual cPanel tree unavailable, root reports LiteSpeed. No repository Actions secret or variable names returned. |
| 12 | Local tests below. Pending production verification, human accessibility review and sign-off. |

## Launch articles

| Locale | First article | Second article |
|---|---|---|
| en | Weekly application review | Tailoring a CV with evidence |
| de | Bewerbungen organisieren | Bewerbung per E-Mail in Österreich |
| sl | Življenjepis za prvo zaposlitev | Iskanje zaposlitve v Avstriji |
| hr | Životopis za prvi posao | Molba za posao u Sloveniji |
| sr-Latn | CV za prvi posao | Motivaciono pismo za posao u Sloveniji |
| bs | CV za prvi posao | Provjera oglasa u Njemačkoj |

## Interior layouts

Shared section spacing, responsive type, article illustrations, FAQ spacing and screenshot viewer across locales. Feature pages separate the first action from supporting advice. Related links use titles, while the blog index retains summaries. Article contents expand on demand. Contact rows and credit packages stack on phones. The billing catalog remains unchanged.

## Consolidation and hero motion

Contact includes the company notice, address, registration and tax details. Resources includes the guide sequence and examples. Support includes the full FAQ and its structured data. The footer links straight to each section. Apache tests check 18 retired URLs, each with a trailing slash, without a slash and with index.html, for one-hop permanent redirects and corresponding section IDs. The redirects belong to the marketing host configuration, outside the static Astro preview.

Hero motion follows scroll position in both directions. Each bird has a different wingbeat distance and phase. The flock and flight area stay horizontally anchored. The trail starts with four dashes and grows in path order around a compact loop, finishing after 82px of scrolling on phones and 175px on larger screens. Two clouds move independently around the sun. The mountains and forests retain their depth. Nothing runs on a timer. With reduced motion or JavaScript disabled the illustration stays still with the completed trail. Motion is strongest on the first swipe, particularly on the narrow crop. At 200px of scroll, Chrome measured 47px of relative vertical motion between sun and foreground on 320px and 390px phones, 28px at 768px and 53px at 1440px.

Breadcrumbs use the app’s single-line current page on phones. From 768px, parent links use 12px chevrons and 44px touch targets. The desktop legal row keeps the company notice, privacy, terms and cookies on the right. Payments, processors, deletion and accessibility remain linked in the footer columns.

## Homepage copy

The approved Slovenian headline “Na lovu za službo? Ne izgubi sledi.” pairs with a description of AI-assisted CV and cover letter preparation and application tracking. Localized headlines also appear above the closing registration link. Refreshed all six sharing images and the page inventory. Chrome rendered the H1 in two lines in every locale at 320, 375, 390, 430, 640, 768, 1024 and 1440px.

The five-step walkthrough introduces David Novak as a fictional designer looking for work in Vienna. The six locales use the same name in captions, profile data and downloadable documents. Regenerated 42 WebP screenshots with local fixture data and the six corresponding AVIF board variants. Reviewed the Slovenian walkthrough at 390px and 1440px.

## Checkout example

David’s fictional checkout redesign now runs through the five-step story, the AI editing example, the English tailoring article and all twelve downloads. The app screenshots use the same text as the downloads. The CV opens on work experience and the letter opens on its body. A larger view includes the document preview. Refreshed 36 localized images including setup and profile screens using intercepted local fixture data. The build compares each CV example with its corresponding revision.

## Social profiles

The shared footer links to Instagram and Facebook at onhuntapp and LinkedIn at company/onhunt. The build checks the three owner-supplied destinations and accessible link labels across all 186 HTML pages. Inline icons load without requests to social networks. Local Chrome checks at 320, 390, 768 and 1440px confirmed 44px link widths. The legal row stays separate.

## Local evidence

- Earlier Chrome layout pass across the original 204 routes at 320, 768, 1024 and 1440px found no horizontal overflow. Visually reviewed English desktop, German tablet and narrow phone layouts, and Slovenian mobile previews.

- Clean npm ci, zero reported npm vulnerabilities, Prettier lint, Astro check (zero errors, warnings or hints), 186 HTML routes, 12,487 checks of internal references including alternate URLs and assets. XML parsed with xmllint. Reproducible checks in scripts. Patched CSS selector overrides should be revisited with Astro and SVGO updates.
- Chrome via Playwright. 234 renders across 390, 768, 1440 and 1920px. All routes at 390, homes at each size, German desktop pages. All five stages of the journey and setup tested across six mobile locales. Homepage, guided setup and feature screenshot previews focus on the relevant app area and provide a full view with keyboard dismissal and focus return. Scroll tests cover 320, 390 and 1440px, reversing to the top and turning on reduced motion mid-scroll. Keyboard skip link, focus restoration, reduced motion, JS-off pricing switch, six error locales, no unexpected outgoing requests or horizontal overflow in this suite. 24 axe scans on sampled pages with WCAG rules, no violations. This does not certify WCAG or cover Safari, Firefox, assistive technology or the separate app.
- Apache 2.4.67 local loopback with simulated TLS flag. Verified localized error status and body, 301 destinations, cache headers, test certificate path, app-host bypass and revision marker. Forced-command release simulation switched SHA, rejected a stale rollback and restored predecessor without touching unrelated test paths. No live SSH, network-failure rehearsal, GitHub runner or host validation.
- Signed-out GETs returned HTTP 200 on app sign-in, signup, reset, account and AI credits routes. No actual account or transaction tested. Claude listing is owner-confirmed but returned a 403 browser challenge to automation. Bosnian ARZ page appeared in search, direct requests timed out. Check both from a normal target-market connection. Other cited article destinations returned 200.
- Earlier local mobile Lighthouse 13.9.1, one lab sample per page on Astro preview. Scores in order performance, accessibility, best practices, SEO. Lab interaction sample from six menu and disclosure clicks recorded a maximum event duration of 80 ms. No field INP, LCP or CLS is available. Repeat after production caching and actual hosting are in place.

| Route | Scores | LCP | CLS |
|---|---|---|---|
| /sl/ | 100 / 100 / 100 / 100 | 1.36 s | 0.001 |
| /pricing/ | 100 / 100 / 100 / 100 | 0.76 s | 0.001 |
| /blog/ | 100 / 100 / 100 / 100 | 0.91 s | 0.002 |
| / | 100 / 100 / 100 / 100 | 1.39 s | 0.059 |

Additional manual screenshot inspection covered 320px German, 390px Croatian and Slovenian, 768px Bosnian, 1280px Serbian, 1440px Slovenian and 1920px English. Sampled homepage loads returned zero localStorage entries and no document cookies. These observations apply to the static preview, not production hosting.

## Handoff sequence

1. Confirm the operator evidence, legal text and actual billing catalog. Verify the two external destinations in a regular browser. Review regional copy, article dates and wording of the optional AI cost.
2. Inspect cPanel with dedicated access, back up selectively, rehearse LiteSpeed rules and release recovery. Review screenshots and plan with owner. No first push or replacement until approved.
3. After launch verify actual headers, revision, errors, SMTP, subdomains and cross-device flows. Submit sitemaps, check field metrics when data exist, then use the monthly regional calendar. Keep analytics off unless separately reviewed.

## Heading review · 1 January 2027

Removed automatic H1 hyphenation on subpages and sized long compounds to the title column. The German article title keeps E‑Mail together. Checked all 180 subpage titles at 13 widths from 320 to 1440 pixels in local Chrome. No split words or horizontal heading overflow remained. Added browser regression checks for rendered subpage titles. The owner reviewed the site. First deployment remains pending release plan approval.

## Automatic first deployment · 1 January 2027

The owner verified the domain marker, root rules and two separate restricted SSH commands in cPanel. The updated receiver still needs to be installed. The website now accepts an empty release history and creates its first live pointer after archive validation. A second distinct release enables rollback. The publisher skips superseded main commits. Local tests used the real publisher and receiver with simulated SSH, GitHub and HTTP responses. First publish, repeat, update, rollback, failed checks and invalid initial state checks passed. The build validated 186 pages and browser tests reported 234 renders and 24 scans with no errors. No live switch or push was performed.

## First production release and 404 routing

The first published SHA bd2d93b passed build checks and served all 180 sitemap URLs. GitHub run 53111361606 failed verification because the provider served a Slovenian error template for German missing URLs. The release remained active. Replaced the nested error rules locally with one internal 404.shtml route. The Apache harness checks 18 missing URLs against the exact generated files, including nested pages and missing assets in all six languages. Simulated installer success and restoration on an incorrect 200 response passed. Lint, Astro checks, build, release simulation, 234 renders and 24 scans passed. The root change needs cPanel installation and live verification.

The first cPanel migration returned a mismatched German 404 body and restored the original rules. A replacement installer probes a PHP 404 handler before switching. Local Apache with PHP-FPM passed all 18 response comparisons and confirmed handler execution. The static Apache fallback passed too. Simulated installation and rollback on a wrong-title 404 passed. Live verification is pending.
