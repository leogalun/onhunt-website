# Marketing deployment and recovery

**Hold.** No production replacement or push that can initiate first deployment without explicit owner approval of website and release plan. No host files inspected or changed. The bare domain responded over HTTPS as LiteSpeed, so test compatibility on an isolated host, including nested If, ErrorDocument, END, symlink ownership, Options and header rules. A local Apache test cannot certify cPanel.

## Preconditions and isolation

1. Verify ChatGPT publication and configure its official listing URL before first launch. Close docs/LEGAL.md, live pricing and editorial review. Confirm the application and MCP endpoints independently before and after the operation. Record existing redirects, TLS behaviour, domain/subdomain mappings and exact filesystem roots in cPanel Domains. Inspect public_html including hidden files, .htaccess, symlinks, .well-known, email autoconfiguration, cgi-bin, app, MCP, other sites and inherited rules. Identify only old marketing files. Check top-level path collisions against dist. Stop on uncertainty. Take a restorable backup outside the document root with ownership, permissions and rule order. Keep a second authenticated cPanel recovery session independent of Actions.
2. Stage on an equivalent isolated sandbox. Production uses a dedicated folder ~/marketing-releases and a single managed public_html/.onhunt-current symlink. Both parents must be real directories on the same filesystem. Nothing mirrors, cleans or replaces public_html. Do not copy release scripts or private files into the web root. Preserve unrelated paths. Adapt deploy/.htaccess only after inspection, merging existing directives. Constrain compression, headers and rewrites to marketing if shared with other resources. Arrange exact exemptions before redirects. Check LiteSpeed's actual HTTPS signal with any proxy. Test index normalization and direct deep links. Confirm no competing cPanel redirect causes loops. If symlinks or directives are unsupported, keep deployment off until an equivalent switch is tested.
3. Provision a separate key on a secure administrative workstation, e.g. ssh-keygen -t ed25519 -f ~/.ssh/onhunt_marketing_actions. Never reuse app keys. Place deploy/receiver.py outside public_html under an owner-controlled ~/bin, mode 700. Host needs Python 3.9+ with fcntl. Install only the public key in authorized_keys with the prefix below, substituting the verified absolute paths. Disable agent, PTY, port and X11 forwarding.

       restrict,command="/usr/bin/python3 -I /home/USER/bin/receiver.py" ssh-ed25519 PUBLIC_KEY onhunt-marketing

4. In GitHub Settings → Secrets and variables → Actions create repository secrets MARKETING_KEY (private key, including newlines), MARKETING_KNOWN_HOSTS (host key independently verified with provider, bracketed host and port for nonstandard ports). Set variables MARKETING_HOST, MARKETING_PORT, MARKETING_USER. Leave MARKETING_READY absent or 0. No secrets belong in Git, public environment variables or build jobs. Protect main, restrict Actions administration and require review for workflow changes. No website variables or secrets were returned by gh during setup.
5. The restricted receiver accepts only status, publish with expected old and new SHA, or rollback with expected current SHA. It locks, checks the exact marketing marker, validates paths and regular files, limits sizes, refuses stale switches, and never invokes an arbitrary remote shell. Keep home and release parent permissions compatible with the hosting user. Only immutable static files belong in releases. Retain the current, previous and baseline releases. Remove older releases manually after verifying the two pointers and backups.

## Set up automatic deployment from main

Use the [website repository settings](https://github.com/leogalun/onhunt-website/settings/secrets/actions). The app and marketing workflows use separate credentials and release directories. The marketing workflow already builds and validates main while deployment is disabled. No cPanel Git checkout or server-side npm installation is needed.

| Website setting | Type | Value |
|---|---|---|
| MARKETING_READY | Variable | Start with `0`. Set to `1` only after the baseline checks below. |
| MARKETING_HOST | Variable | SSH hostname without protocol. Match the app's CPANEL_HOST only if the host is the same. |
| MARKETING_PORT | Variable | Numeric SSH port, equivalent to CPANEL_PORT. |
| MARKETING_USER | Variable | cPanel user owning the verified onhunt.app root, equivalent to CPANEL_USER. |
| MARKETING_KNOWN_HOSTS | Secret | Complete verified OpenSSH host key line matching this hostname and port. Use the same verified source as CPANEL_KNOWN_HOSTS if the endpoint matches. |
| MARKETING_KEY | Secret | Entire new marketing private key including both boundary lines. |

On your Mac, generate the dedicated noninteractive key once. Choose a new filename if one already exists. The workflow has no passphrase input.

    ssh-keygen -t ed25519 -N '' -C onhunt-marketing -f ~/.ssh/onhunt_marketing_actions
    cat ~/.ssh/onhunt_marketing_actions.pub

Use the public line only with the forced command in step 3 above. Do not separately authorize that key for unrestricted shell access. Upload the receiver using the administrative session. Check the home and Python paths in cPanel Terminal with `echo "$HOME"`, `command -v python3` and `python3 --version`. For MARKETING_KEY, copy locally with `pbcopy < ~/.ssh/onhunt_marketing_actions` and paste directly into the repository secret.

### Prepare a baseline from an approved commit

If using a reviewed website build as the fallback, check out that commit in a clean working copy on your Mac. Use the Node version from .nvmrc. Run the following in a subshell so a failed check stops packaging.

    (
      set -eu
      test -z "$(git status --porcelain)"
      rev=$(git rev-parse HEAD)
      npm ci
      GITHUB_SHA="$rev" npm run build
      test "$(cat dist/revision.txt)" = "$rev"
      npm test
      COPYFILE_DISABLE=1 tar -czf "$HOME/onhunt-$rev.tar.gz" -C dist .
      echo "$rev"
    )

Upload that archive outside public_html into the cPanel home directory. After approval and the preconditions above, run these commands once in cPanel Terminal, replacing the placeholder with the printed SHA. The plain mkdir calls intentionally stop if the target already exists. Inspect any existing installation before continuing.

    (
      set -eu
      rev=VERIFIED_BASELINE_GIT_SHA
      store="$HOME/marketing-releases"
      mkdir "$store"
      printf '%s\n' onhunt.app > "$store/approved-root"
      mkdir "$store/$rev"
      tar -xzf "$HOME/onhunt-$rev.tar.gz" -C "$store/$rev"
      test "$(cat "$store/$rev/revision.txt")" = "$rev"
      test -f "$store/$rev/index.html"
    )

Continue with the pointer setup below. After both links exist, test from your Mac using the same verified host entry in your local known_hosts file. Replace PORT, USER and HOST with the configured values.

    ssh -T -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -i ~/.ssh/onhunt_marketing_actions -p PORT USER@HOST status

Initially both returned IDs should equal the baseline SHA. Publishing the same SHA only verifies the existing release. The first distinct main commit exercises the switch and makes rollback available.

## First approved cutover

If the baseline was prepared above, skip directly to the link commands. Otherwise, after approval, use the separate cPanel administrative session to create ~/marketing-releases and write the single line onhunt.app to ~/marketing-releases/approved-root. Prepare an independently reviewed static baseline with working index.html, error pages, assets and a revision.txt containing its assigned 40-character lowercase hex Git identifier. If the old site cannot serve as that baseline, stage an approved known-good static build and keep the original full backup for emergency recovery. Verify it directly before cutover. The baseline must pass the same smoke checks or be restored manually.

    store="$HOME/marketing-releases"
    rev=VERIFIED_BASELINE_GIT_SHA
    test -f "$store/$rev/index.html" && test "$(cat "$store/$rev/revision.txt")" = "$rev" || exit 1
    ln -s "$store/$rev" "$store/previous" || exit 1
    ln -s "$store/$rev" "$HOME/public_html/.onhunt-current" || exit 1

Install the reviewed merged root rules atomically after backing up the exact old file. The rules stay outside uploaded releases. Test the baseline through the real domain before enabling Actions. Check bare and www HTTPS, HTTP, asset MIME and compression, cache, error body and 404 status in all languages, deep URLs, verification files, mail, app and MCP. Confirm the restricted key returns the two expected IDs with the status command. Do not switch to live Stripe.

Only then set MARKETING_READY to 1 and push the approved main commit, or dispatch deploy on main. The release commit must differ from the baseline to exercise the switch. GitHub runs npm ci, formatting lint, Astro check, static build with link/SEO validation, Chrome/axe, XML checks and release tests. The upload is a compressed static artifact over host-pinned SSH. The receiver publishes by atomic symlink replacement. The workflow checks the live revision, CTA, Slovenian home, sitemap, German 404, canonical redirect and app sign-in. Record the SHA and independently compare MCP and other host resources. After launch each main push runs the same workflow. PRs cannot deploy.

## Recovery

- Verification failure after a switch triggers a guarded rollback to the recorded predecessor and a second smoke test. Network loss, job interruption or lost SSH access can prevent this. Check status and the live revision before retrying.
- Manual release rollback uses GitHub Actions → OnHunt marketing → Run workflow → main → rollback. It skips builds, swaps the two approved targets and verifies the restored release. A second rollback toggles back. Do not run twice accidentally. Disable MARKETING_READY after the operation while investigating.
- For a broken root configuration, restore the backed-up .htaccess and old marketing files through the separate cPanel session. Release rollback does not change .htaccess. Never restore over unrelated app, MCP, certificate or email resources. Recheck all host paths, clear only marketing caches and record the incident.
