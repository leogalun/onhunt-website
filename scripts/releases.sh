#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export HOME=$tmp
store=$HOME/marketing-releases
root=$HOME/public_html
a=$(printf 'a%.0s' {1..40})
b=$(printf 'b%.0s' {1..40})
mkdir -p "$store" "$root/.well-known" "$HOME/app" "$HOME/mcp" "$tmp/bin"
echo untouched > "$HOME/app/index.html"
echo onhunt.app > "$store/approved-root"
cp deploy/.htaccess "$root/.htaccess"
cp deploy/.htaccess "$tmp/expected-rules"
cp -R dist "$tmp/dist"
cp deploy/{receiver.py,publish.sh} "$tmp/"
cd "$tmp"
receiver(){ SSH_ORIGINAL_COMMAND="$1" python3 -I receiver.py; }
reject(){ if "$@" >/dev/null 2>&1; then echo "Unexpected success: $*"; exit 1; fi; }

# Run the actual publisher and receiver without network access or credentials.
cat >bin/ssh <<'SH'
#!/bin/bash
SSH_ORIGINAL_COMMAND="${!#}" exec python3 -I receiver.py
SH
cat >bin/gh <<'SH'
#!/bin/bash
echo "${HEAD_SHA:-$GITHUB_SHA}"
SH
cat >bin/curl <<'SH'
#!/bin/bash
site="$HOME/public_html/.onhunt-current"
case "$*" in
  *revision.txt*)
    [[ $(cat "$site/revision.txt") != "${FAIL_SHA:-}" ]] || exit 1
    cat "$site/revision.txt" ;;
  *www.onhunt.app/pricing*) printf 'https://onhunt.app/pricing/' ;;
  *app.onhunt.app/auth/sign-in*) exit 0 ;;
  *de/missing-*) cp "$site/de/404/index.html" "${5}"; printf 404 ;;
  */sitemap.xml*) cp "$site/sitemap.xml" "${!#}" ;;
  */sl/*) cp "$site/sl/index.html" "${!#}" ;;
  *) cp "$site/index.html" "${!#}" ;;
esac
SH
printf '#!/bin/bash\nexit 0\n' >bin/sleep
chmod +x bin/*
export PATH="$tmp/bin:$PATH" HOST=localhost PORT=22 ACCOUNT=test DEPLOY_KEY=test HOST_KEYS=test
export GITHUB_RUN_ID=1 GITHUB_STEP_SUMMARY="$tmp/summary" GITHUB_REPOSITORY=test/site
publish(){
  echo "$2" > dist/revision.txt
  OPERATION="$1" GITHUB_SHA="$2" bash publish.sh
}

[[ $(receiver status) == 'none none' ]]
touch "$root/index.html"
reject receiver status
rm "$root/index.html"
ln -s "$store/$a" "$root/.onhunt-current"
reject receiver status
rm "$root/.onhunt-current"
reject receiver "rollback none"
reject receiver "publish $a $b" </dev/null
reject publish rollback "$a"
HEAD_SHA=$b publish deploy "$a"
[[ $(receiver status) == 'none none' ]]
publish deploy "$a"
[[ $(receiver status) == "$a none" ]]
publish deploy "$a"
reject publish rollback "$a"
reject receiver "rollback $a"
reject receiver "publish none $b" </dev/null
[[ $(receiver status) == "$a none" ]]
publish deploy "$b"
[[ $(receiver status) == "$b $a" ]]
reject receiver "rollback $a"
publish rollback "$b"
[[ $(receiver status) == "$a $b" ]]
FAIL_SHA=$b reject publish deploy "$b"
[[ $(receiver status) == "$a $b" ]]
# A failed first check must report failure without rolling back to "none".
mv "$store" "$HOME/saved-releases"
mv "$root/.onhunt-current" "$HOME/saved-link"
mkdir "$store"
echo onhunt.app > "$store/approved-root"
FAIL_SHA=$a reject publish deploy "$a"
[[ $(receiver status) == "$a none" ]]
cmp "$root/.htaccess" "$HOME/expected-rules"
[[ $(cat "$HOME/app/index.html") == untouched && -d $HOME/mcp && -d $root/.well-known ]]
echo 'First deployment, repeat, update, rollback and failed checks OK'
