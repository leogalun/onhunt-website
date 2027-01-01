#!/bin/bash
set -euo pipefail
[[ $HOST =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ && $PORT =~ ^[0-9]+$ && $ACCOUNT =~ ^[a-zA-Z0-9_]+$ ]]
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
umask 077
printf '%s\n' "$DEPLOY_KEY" > "$dir/key"
printf '%s\n' "$HOST_KEYS" > "$dir/hosts"
unset DEPLOY_KEY HOST_KEYS
remote(){
 ssh -T -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=15 -o ServerAliveInterval=20 -o UserKnownHostsFile="$dir/hosts" -i "$dir/key" -p "$PORT" "$ACCOUNT@$HOST" "$@"
}
site=https://onhunt.app
verify(){
 local revision="$1"
 for i in 1 2 3; do
  if [[ $(curl -fsS --max-time 12 "$site/revision.txt?check=$GITHUB_RUN_ID-$i-$revision") == "$revision" ]] &&
     curl -fsS --max-time 12 "$site/" -o "$dir/page" && grep -q 'app.onhunt.app/auth/register' "$dir/page" &&
     curl -fsS --max-time 12 "$site/sl/" -o "$dir/page" && grep -q 'lang="sl"' "$dir/page" &&
     curl -fsS --max-time 12 "$site/sitemap.xml" -o "$dir/map" && grep -q sitemapindex "$dir/map" &&
     [[ $(curl -sS --max-time 12 -o "$dir/error" -w '%{http_code}' "$site/de/missing-$revision/") == 404 ]] && grep -q 'lang="de"' "$dir/error" &&
     [[ $(curl -sS --max-time 12 -o /dev/null -w '%{redirect_url}' https://www.onhunt.app/pricing) == "$site/pricing/" ]] &&
     curl -fsS --max-time 12 https://app.onhunt.app/auth/sign-in -o /dev/null; then return 0; fi
  sleep 3
 done
 return 1
}
state=$(remote status)
[[ $state =~ ^(none|[0-9a-f]{40})[[:blank:]](none|[0-9a-f]{40})$ ]]
read -r live previous <<< "$state"
[[ $live != none || $previous == none ]]
if [[ $OPERATION == rollback ]]; then
 [[ $previous != none ]] || { echo 'No previous marketing release'; exit 1; }
 next=$previous
 [[ $live != "$next" ]]
 remote "rollback $live" || true
else
 [[ $OPERATION == deploy ]]
 head=$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)
 if [[ $head != "$GITHUB_SHA" ]]; then echo "Superseded by $head"; exit 0; fi
 next=$GITHUB_SHA
 [[ $next =~ ^[0-9a-f]{40}$ ]]
 if [[ $next == "$live" ]]; then verify "$live"; exit; fi
 (cd dist && find * -type f -print0 | COPYFILE_DISABLE=1 tar -czf "$dir/site.tar.gz" --null -T -)
 remote "publish $live $next" < "$dir/site.tar.gz" || true
fi
if [[ $(remote status) != "$next $live" ]] || ! verify "$next"; then
 read -r actual prior < <(remote status)
 if [[ $live == none ]]; then
  echo "First deployment failed verification. No rollback available. Current release: $actual"
 elif [[ $actual == "$next" && $prior == "$live" ]]; then
  remote "rollback $next"
  verify "$live" || { echo 'Manual recovery required'; exit 2; }
 fi
 echo 'Release verification failed'
 exit 1
fi
echo "Verified $next" >> "$GITHUB_STEP_SUMMARY"
