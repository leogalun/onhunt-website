#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export HOME=$tmp
store=$HOME/marketing-releases
root=$HOME/public_html
a=$(printf 'a%.0s' {1..40})
b=$(printf 'b%.0s' {1..40})
mkdir -p "$store/$a" "$root/app" "$root/mcp" "$root/.well-known"
echo untouched > "$root/app/index.html"
echo onhunt.app > "$store/approved-root"
echo "$a" > "$store/$a/revision.txt"
ln -s "$store/$a" "$root/.onhunt-current"
ln -s "$store/$a" "$store/previous"
receiver(){ SSH_ORIGINAL_COMMAND="$1" python3 deploy/receiver.py; }
cp -R dist "$tmp/site"
echo "$b" > "$tmp/site/revision.txt"
python3 - "$tmp/site" "$tmp/site.tar.gz" <<'PY'
import sys,tarfile,pathlib
root=pathlib.Path(sys.argv[1])
with tarfile.open(sys.argv[2],"w:gz") as t:
 for f in root.rglob('*'):
  if f.is_file(): t.add(f,arcname=str(f.relative_to(root)))
PY
receiver "publish $a $b" < "$tmp/site.tar.gz"
[[ $(receiver status) == "$b $a" ]]
if receiver "rollback $a" 2>/dev/null; then exit 1; fi
receiver "rollback $b"
[[ $(receiver status) == "$a $b" ]]
[[ $(cat "$root/app/index.html") == untouched && -d $root/mcp && -d $root/.well-known ]]
echo 'Release and rollback OK'
