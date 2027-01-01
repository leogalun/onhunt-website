python3 -I - <<'PY'
from pathlib import Path
import hashlib, os, re, secrets, shutil, subprocess, tempfile, time

home = Path.home().resolve()
root = home / "public_html"
rules = root / ".htaccess"
live = root / ".onhunt-current"
if root.is_symlink() or rules.is_symlink() or not live.is_symlink():
    raise SystemExit("Unexpected website layout. Nothing changed.")
if live.resolve().parent != home / "marketing-releases":
    raise SystemExit("Unexpected release directory. Nothing changed.")
before = rules.read_bytes()
if hashlib.sha256(before).hexdigest() != "a62affafb51e70d152830695d06752bf98636a657892a9e9dc41813f0644e461":
    raise SystemExit("Current .htaccess differs from the original. Nothing changed.")
config = before.decode()
config = config[:config.index(" ErrorDocument")] + config[config.index(" <IfModule mod_headers.c>"):]
insert = config.index("# Merged pages")
patch = r'''# Internal error request. Keep the missing URL and 404 status in the browser.
ErrorDocument 404 /404.shtml
RewriteCond %{THE_REQUEST} "\s/+(sl|de|hr|sr|bs)(?:/|[?\s])"
RewriteRule ^404\.shtml$ .onhunt-current/%1/404/index.html [END]
RewriteRule ^404\.shtml$ .onhunt-current/404/index.html [END]

'''
after = (config[:insert] + patch + config[insert:]).encode()
if hashlib.sha256(after).hexdigest() != "d6d845c545c6c8be73298516c54d6c58c0cb48bae0e29a7a6e6e6dfe4444f549":
    raise SystemExit("Patch mismatch. Nothing changed.")
backup = Path(tempfile.mkdtemp(prefix="onhunt-404-", dir=home))
shutil.copy2(rules, backup / "original")
print("Backup:", backup / "original", flush=True)

def install(data):
    stage = backup / "staged"
    stage.write_bytes(data)
    shutil.copymode(rules, stage)
    os.replace(stage, rules)

def verify(path, code, expected):
    for attempt in range(3):
        url = "https://onhunt.app" + path + "?check=" + secrets.token_hex(6)
        result = subprocess.run(["curl", "-q", "-sS", "--max-time", "10",
            "-w", "%{http_code}", url], capture_output=True)
        if result.returncode == 0 and result.stdout[-3:] == code and expected in result.stdout[:-3]:
            print(code.decode(), path, "OK", flush=True)
            return
        time.sleep(2)
    raise RuntimeError("Unexpected status or body for " + path + " (" + str(result.stdout[-3:]) + ")")

rev = (live / "revision.txt").read_bytes().strip()
verify("/revision.txt", b"200", rev)
try:
    install(after)
    verify("/", b"200", b"app.onhunt.app/auth/register")
    for lang in ("de", "en", "sl", "hr", "bs", "sr"):
        prefix = "/" if lang == "en" else "/" + lang + "/"
        page = (live / prefix.strip("/") / "404/index.html").read_bytes()
        title = re.search(b"<title>.*?</title>", page).group()
        verify(prefix + "missing-" + secrets.token_hex(6) + "/", b"404", title)
    verify("/revision.txt", b"200", rev)
except BaseException:
    if rules.read_bytes() == after:
        install(before)
        print("Restored original .htaccess.", flush=True)
    raise
print("Verified all six OnHunt 404 pages.")
PY
