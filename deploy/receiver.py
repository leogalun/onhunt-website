"""Forced command. Install outside the document root after inspecting the host."""
import fcntl
import os
from pathlib import Path
import re
import shutil
import sys
import tarfile
import tempfile

home = Path.home()
root = home / "public_html"
store = home / "marketing-releases"
live = root / ".onhunt-current"
previous = store / "previous"


def require(condition):
    if not condition:
        raise SystemExit("Unexpected release state or input")


def valid(value):
    return re.fullmatch(r"[a-f0-9]{40}", value)


def current(link):
    # A missing pointer is normal before the first or second release.
    # A dangling symlink or an unexpected file is always an error.
    try:
        link.lstat()
    except FileNotFoundError:
        return "none"
    require(link.is_symlink())
    path = Path(os.readlink(link))
    require(path.parent == store and valid(path.name) and not path.is_symlink())
    require((path / "revision.txt").read_text().strip() == path.name)
    return path.name


def point(link, revision):
    temp = store / ("switch-" + link.name)
    temp.unlink(missing_ok=True)
    temp.symlink_to(store / revision)
    os.replace(temp, link)


def unpack(revision):
    dest = store / revision
    require(not dest.is_symlink())
    temp = Path(tempfile.mkdtemp(dir=store))
    try:
        total = count = 0
        with tarfile.open(fileobj=sys.stdin.buffer, mode="r|gz") as archive:
            for item in archive:
                total += item.size
                count += 1
                require(total <= 64000000 and count < 5000 and item.isfile())
                require(re.fullmatch(r"[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*[.a-zA-Z0-9_-]*\.(?:html|css|js|woff2|webp|avif|png|svg|ico|txt|xml)", item.name))
                path = temp / item.name
                path.parent.mkdir(parents=True, exist_ok=True)
                with path.open("xb") as output:
                    shutil.copyfileobj(archive.extractfile(item), output)
        require((temp / "revision.txt").read_text().strip() == revision)
        for file in ("index.html", "sl/index.html", "404/index.html", "sitemap.xml", "robots.txt"):
            require((temp / file).is_file())
        temp.chmod(0o755)
        if not dest.exists():
            temp.rename(dest)
        else:
            require((dest / "revision.txt").read_text().strip() == revision)
    finally:
        if temp.exists():
            shutil.rmtree(temp)


os.umask(0o022)
require(all(d.is_dir() and not d.is_symlink() for d in (root, store)))
require((store / "approved-root").read_text().strip() == "onhunt.app")
lock = (store / "lock").open("a")
fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
active = current(live)
old = current(previous)
if active == "none":
    require(old == "none")
    require((root / ".htaccess").is_file())
    require(all(p.name in {".htaccess", ".well-known"} for p in root.iterdir()))
args = os.environ.get("SSH_ORIGINAL_COMMAND", "").split()
if args == ["status"]:
    print(active, old)
elif len(args) == 3 and args[0] == "publish":
    _, expected, new = args
    require(expected == active and valid(new) and new != active)
    unpack(new)
    if active != "none":
        point(previous, active)
    point(live, new)
elif args == ["rollback", active] and old != "none" and active != old:
    point(live, old)
    point(previous, active)
else:
    raise SystemExit("No permitted operation")
