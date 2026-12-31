#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'if [[ -f "$tmp/run.pid" ]]; then kill "$(cat "$tmp/run.pid")"; fi; rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root/.well-known/acme-challenge"
echo test > "$tmp/root/.well-known/acme-challenge/probe"
ln -s "$PWD/dist" "$tmp/root/.onhunt-current"
sed 's/%{HTTPS} !=on/%{HTTP:X-Test-TLS} !=on/' deploy/.htaccess > "$tmp/root/.htaccess"
{
echo "ServerRoot $tmp"
for mod in mpm_event unixd authz_core mime dir rewrite headers filter deflate; do echo "LoadModule ${mod}_module /usr/libexec/apache2/mod_${mod}.so"; done
cat <<CONFIG
ServerName onhunt.app
Listen 127.0.0.1:18479
PidFile $tmp/run.pid
ErrorLog $tmp/log
TypesConfig /etc/apache2/mime.types
DocumentRoot "$tmp/root"
<Directory "$tmp/root">
Require all granted
AllowOverride All
Options FollowSymLinks
</Directory>
CONFIG
} > "$tmp/httpd.conf"
httpd -f "$tmp/httpd.conf" -DFOREGROUND &
sleep 1
request(){ curl -sS -H 'Host: onhunt.app' -H 'X-Test-TLS: on' "http://127.0.0.1:18479$1" "${@:2}"; }
trap 'tail -12 "$tmp/log"' ERR
request / -I
for l in sl de hr sr bs; do
 status=$(request "/$l/absent" -o "$tmp/output" -w '%{http_code}')
 [[ "$status" == 404 ]]
 grep -q "lang=\"$l" "$tmp/output"
done
request /pricing/ -I |grep '200 OK'
request /pricing -I -H 'Host: www.onhunt.app' -H 'X-Test-TLS: off'|grep -i 'location: https://onhunt.app/pricing/'
request / -I -H 'X-Test-TLS: off'|grep -i 'location: https://onhunt.app/'
request /de/index.html -I|grep -i 'location: https://onhunt.app/de/'
request /.well-known/acme-challenge/probe -H 'X-Test-TLS: off'|grep test
request /shots/en-applications.webp -I |grep 'max-age=86400'
curl -sSI -H 'Host: app.onhunt.app' http://127.0.0.1:18479/pricing/ |grep -E '403|404'
request "/_astro/$(basename "$(find dist/_astro -name '*.css'|head -1)")" -I|grep immutable
request /revision.txt -I |grep '200 OK'
