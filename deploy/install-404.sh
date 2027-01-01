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
insert = config.index('<If "%{HTTP_HOST}')
patch = r'''# On LiteSpeed, handle misses before the hosting provider's error page.
# Only enable this route when the dedicated handler has been installed.
RewriteCond %{DOCUMENT_ROOT}/onhunt-404.php -f
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ onhunt-404.php [END]

'''
handler = root / "onhunt-404.php"
if handler.exists() or handler.is_symlink():
    raise SystemExit("Handler already exists. Nothing changed.")
source = r'''<?php
// Only read prebuilt pages. Never include a file or echo the missing URL.
http_response_code(404);
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

$prefix = '';
if (preg_match('~^/+(sl|de|hr|sr|bs)(?:/|[?]|$)~', $_SERVER['REQUEST_URI'] ?? '', $match)) {
    $prefix = $match[1] . '/';
}
$page = __DIR__ . '/.onhunt-current/' . $prefix . '404/index.html';
if (is_readable($page)) {
    readfile($page);
} else {
    echo '404';
}
'''.encode()
if hashlib.sha256(source).hexdigest() != "75f85f45d17105c03276f8afb723153f823703a4691188ca36e62d42dc7f2249":
    raise SystemExit("Handler mismatch. Nothing changed.")
after = (config[:insert] + patch + config[insert:]).encode()
if hashlib.sha256(after).hexdigest() != "4e2462b7f6c7636f44be18846116c841167a1a49021dab36da8065b721adb460":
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
        title = re.search(rb"<title>([^<]{0,120})", result.stdout)
        print("Check failed:", path, "curl", result.returncode, "HTTP", result.stdout[-3:],
              "title", title[1].decode(errors="replace") if title else "(missing)", flush=True)
        time.sleep(2)
    raise RuntimeError("Unexpected status or body for " + path + " (" + str(result.stdout[-3:]) + ")")

rev = (live / "revision.txt").read_bytes().strip()
verify("/revision.txt", b"200", rev)
stage = backup / "handler"
stage.write_bytes(source)
stage.chmod(0o644)
os.link(stage, handler)
try:
    # Verify PHP runs and can read the symlink before changing any routes.
    verify("/onhunt-404.php", b"404", (live / "404/index.html").read_bytes().strip())
    if rules.read_bytes() != before:
        raise RuntimeError("Root configuration changed during verification.")
    install(after)
    verify("/", b"200", b"app.onhunt.app/auth/register")
    verify("/sl/cenik/", b"200", b'lang="sl"')
    verify("/sitemap.xml", b"200", b"<sitemapindex")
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
    if handler.exists() and handler.samefile(stage):
        handler.unlink()
        print("Removed temporary 404 handler.", flush=True)
    raise
stage.unlink()
print("Verified all six OnHunt 404 pages.")
PY
