# Marketing deployment and recovery

**Hold.** No production replacement or push that can initiate first deployment without explicit owner approval of website and release plan. The owner supplied the cPanel directory listing and file checksums. No live deployment has been tested. The bare domain responded over HTTPS as LiteSpeed, so test compatibility on an isolated host, including nested If, ErrorDocument, END, symlink ownership, Options and header rules. A local Apache test cannot certify cPanel.

## Preconditions and isolation

1. Verify ChatGPT publication and configure its official listing URL before first launch. Close docs/LEGAL.md, live pricing and editorial review. Confirm the application and MCP endpoints independently before and after the operation. Record existing redirects, TLS behaviour, domain/subdomain mappings and exact filesystem roots in cPanel Domains. Inspect public_html including hidden files, .htaccess, symlinks, .well-known, email autoconfiguration, cgi-bin, app, MCP, other sites and inherited rules. Identify only old marketing files. Check top-level path collisions against dist. Stop on uncertainty. Take a restorable backup outside the document root with ownership, permissions and rule order. Keep a second authenticated cPanel recovery session independent of Actions.
2. Stage on an equivalent isolated sandbox. Production uses a dedicated folder ~/marketing-releases and a single managed public_html/.onhunt-current symlink. Both parents must be real directories on the same filesystem. Nothing mirrors, cleans or replaces public_html. Do not copy release scripts or private files into the web root. Preserve unrelated paths. Adapt deploy/.htaccess only after inspection, merging existing directives. Constrain compression, headers and rewrites to marketing if shared with other resources. Arrange exact exemptions before redirects. Check LiteSpeed's actual HTTPS signal with any proxy. Test index normalization and direct deep links. Confirm no competing cPanel redirect causes loops. If symlinks or directives are unsupported, keep deployment off until an equivalent switch is tested.
3. Provision a separate key on a secure administrative workstation, e.g. ssh-keygen -t ed25519 -f ~/.ssh/onhunt_marketing_actions. Never reuse app keys. Place deploy/receiver.py outside public_html under an owner-controlled ~/bin, mode 700. Host needs Python 3.9+ with fcntl. Install only the public key in authorized_keys with the prefix below, substituting the verified absolute paths. Disable agent, PTY, port and X11 forwarding.

       restrict,command="/usr/bin/python3 -I /home/USER/bin/receiver.py" ssh-ed25519 PUBLIC_KEY onhunt-marketing

4. In GitHub Settings → Secrets and variables → Actions create repository secrets MARKETING_KEY (private key, including newlines), MARKETING_KNOWN_HOSTS (host key independently verified with provider, bracketed host and port for nonstandard ports). Set variables MARKETING_HOST, MARKETING_PORT, MARKETING_USER. Leave MARKETING_READY absent or 0. No secrets belong in Git, public environment variables or build jobs. Protect main, restrict Actions administration and require review for workflow changes. No website variables or secrets were returned by gh during setup.
5. The restricted receiver accepts only status, publish with expected old and new SHA, or rollback with expected current SHA. It locks, checks the exact marketing marker, validates paths and regular files, limits sizes, refuses stale switches, and never invokes an arbitrary remote shell. Keep home and release parent permissions compatible with the hosting user. Only immutable static files belong in releases. Retain the current and previous releases. Remove older releases manually after verifying the two pointers and backups.

## Set up automatic deployment from main

Use the [website repository settings](https://github.com/leogalun/onhunt-website/settings/secrets/actions). The app and marketing workflows use separate credentials and release directories. The marketing workflow already builds and validates main while deployment is disabled. No cPanel Git checkout or server-side npm installation is needed.

| Website setting | Type | Value |
|---|---|---|
| MARKETING_READY | Variable | Start with `0`. Set to `1` only after the first deployment checks below. |
| MARKETING_HOST | Variable | SSH hostname without protocol. Match the app's CPANEL_HOST only if the host is the same. |
| MARKETING_PORT | Variable | Numeric SSH port, equivalent to CPANEL_PORT. |
| MARKETING_USER | Variable | cPanel user owning the verified onhunt.app root, equivalent to CPANEL_USER. |
| MARKETING_KNOWN_HOSTS | Secret | Complete verified OpenSSH host key line matching this hostname and port. Use the same verified source as CPANEL_KNOWN_HOSTS if the endpoint matches. |
| MARKETING_KEY | Secret | Entire new marketing private key including both boundary lines. |

On your Mac, generate the dedicated noninteractive key once. Choose a new filename if one already exists. The workflow has no passphrase input.

    ssh-keygen -t ed25519 -N '' -C onhunt-marketing -f ~/.ssh/onhunt_marketing_actions
    cat ~/.ssh/onhunt_marketing_actions.pub

Use the public line only with the forced command in step 3 above. Do not separately authorize that key for unrestricted shell access. Upload the receiver using the administrative session. Check the home and Python paths in cPanel Terminal with `echo "$HOME"`, `command -v python3` and `python3 --version`. For MARKETING_KEY, copy locally with `pbcopy < ~/.ssh/onhunt_marketing_actions` and paste directly into the repository secret.

### Prepare the empty site once

Use cPanel File Manager to install the current deploy/receiver.py outside public_html in ~/bin. Keep the existing restricted SSH entry when replacing the receiver. Confirm ~/marketing-releases/approved-root is a regular file containing onhunt.app. The reviewed public_html/.htaccess must be installed first. On the first deployment only .htaccess and the optional .well-known directory may be present in public_html. Keep backups outside the document root. Leave .onhunt-current and previous absent.

In cPanel Terminal run

    chmod 700 "$HOME/bin/receiver.py"
    SSH_ORIGINAL_COMMAND=status /usr/bin/python3 -I "$HOME/bin/receiver.py"

Expect `none none` for the empty site. If it already shows a release, inspect it before proceeding. Never delete links to force a first deployment. Verify SSH using the restricted private key from your Mac with the verified host entry in known_hosts, substituting the configured values.

    ssh -T -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -i ~/.ssh/onhunt_marketing_actions -p PORT USER@HOST status

### First approved deployment

After approval, set MARKETING_READY to 1 and push main or run the deploy operation on main. Pull requests cannot deploy. GitHub builds, tests, checks for a newer main commit and uploads the static archive over host-pinned SSH. The receiver validates it before creating public_html/.onhunt-current. There is no manual baseline upload. Status now reports `SHA none`. Repeating the same SHA only verifies it. The next distinct deployment records the previous SHA and enables rollback.

The workflow checks revision.txt, the registration link, Slovenian home, sitemap, German 404, canonical redirect and app sign-in. Independently confirm the release SHA, bare and www HTTPS, deep links, caching, localized errors, mail, app and MCP. Do not change Stripe.

## Recovery

- If the first deployment fails verification, the workflow reports failure. There is no previous release to restore. Inspect status and revision.txt, correct the issue and rerun verification or deploy a corrected commit. A switched first release stays active.
- Verification failure after a later switch triggers a guarded rollback to the recorded predecessor and a second smoke test. Network loss, job interruption or lost SSH access can prevent this. Check status and the live revision before retrying.
- Manual release rollback uses GitHub Actions → OnHunt marketing → Run workflow → main → rollback. It skips builds, swaps the two approved targets and verifies the restored release. A second rollback toggles back. Do not run twice accidentally. Disable MARKETING_READY after the operation while investigating.
- For a broken root configuration, restore the backed-up .htaccess and old marketing files through the separate cPanel session. Release rollback does not change .htaccess. Never restore over unrelated app, MCP, certificate or email resources. Recheck all host paths, clear only marketing caches and record the incident.

## Localized 404 migration

The LiteSpeed host returned the wrong 404 body with both nested ErrorDocument directives and an internal /404.shtml handler. The revised installer adds a small, standalone PHP handler for missing paths only. The site and release archives stay static. The handler returns HTTP 404 and reads one of six existing HTML files from the active release. It never evaluates user input or includes executable release files.

Run TEST_PHP_404=1 bash scripts/apache.sh locally with PHP-FPM to exercise the handler. For the original root rules only, paste deploy/install-404.sh into cPanel Terminal. The script checks file hashes, backs up the old rules outside public_html and probes the handler before switching rules. It checks the homepage, revision, pricing, sitemap and six unique missing URLs. A failed check restores the original rules if unchanged and removes the newly installed handler. If interrupted, inspect the backup path printed before the switch. Neither root file is managed by the release receiver.

After the installer passes, verify the live error pages independently and rerun the failed deployment job for the same SHA while it is still main. The publisher verifies an already-active SHA without replacing that release.
