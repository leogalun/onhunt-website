#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'if [[ -f "$tmp/php.pid" ]]; then kill "$(cat "$tmp/php.pid")"; fi; if [[ -f "$tmp/run.pid" ]]; then kill "$(cat "$tmp/run.pid")"; fi; rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root/.well-known/acme-challenge"
echo test > "$tmp/root/.well-known/acme-challenge/probe"
if [[ ${TEST_PHP_404:-0} == 1 ]]; then
  cp deploy/onhunt-404.php "$tmp/root/"
  cat > "$tmp/php.conf" <<CONFIG
[global]
pid = $tmp/php.pid
error_log = $tmp/php.log
[local]
listen = $tmp/php.sock
pm = static
pm.max_children = 2
CONFIG
  php-fpm -F -y "$tmp/php.conf" &
fi
ln -s "$PWD/dist" "$tmp/root/.onhunt-current"
sed 's/%{HTTPS} !=on/%{HTTP:X-Test-TLS} !=on/' deploy/.htaccess > "$tmp/root/.htaccess"
{
echo "ServerRoot $tmp"
if [[ ${TEST_PHP_404:-0} == 1 ]]; then
  echo 'LoadModule proxy_module /usr/libexec/apache2/mod_proxy.so'
  echo 'LoadModule proxy_fcgi_module /usr/libexec/apache2/mod_proxy_fcgi.so'
  echo '<Files "onhunt-404.php">'
  echo "SetHandler \"proxy:unix:$tmp/php.sock|fcgi://localhost/\""
  echo '</Files>'
fi
for mod in mpm_event unixd authz_core mime dir rewrite headers filter deflate; do echo "LoadModule ${mod}_module /usr/libexec/apache2/mod_${mod}.so"; done
cat <<CONFIG
ServerName onhunt.app
Listen 127.0.0.1:18479
Mutex file:$tmp default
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
if [[ ! -f "$tmp/run.pid" ]]; then cat "$tmp/log"; exit 1; fi
request(){ curl -sS -H 'Host: onhunt.app' -H 'X-Test-TLS: on' "http://127.0.0.1:18479$1" "${@:2}"; }
trap 'tail -12 "$tmp/log"' ERR
request / -I
if [[ ${TEST_PHP_404:-0} == 1 ]]; then
  request /de/missing/ -I | grep -i 'X-Robots-Tag: noindex'
fi
for prefix in / /sl/ /de/ /hr/ /sr/ /bs/; do
  for missing in absent nested/absent/ 'missing.svg?lang=de'; do
    status=$(request "$prefix$missing" -o "$tmp/output" -w '%{http_code}')
    [[ "$status" == 404 ]]
    cmp "$tmp/output" "dist${prefix}404/index.html"
  done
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

# Each former page must resolve to an existing section in one permanent hop.
while read -r old target; do
  for suffix in / '' /index.html; do
    result=$(request "/$old$suffix" -o /dev/null -w '%{http_code} %{redirect_url}')
    [[ "$result" == "301 https://onhunt.app/$target" ]] || { echo "$old -> $result"; exit 1; }
  done
  grep -q "id=\"${target#*#}\"" "dist/${target%#*}index.html"
done <<'ROUTES'
legal-notice contact/#company
guides resources/#guides
frequently-asked-questions support/#faq
sl/podatki-o-podjetju sl/kontakt/#company
sl/vodici sl/gradiva/#guides
sl/pogosta-vprasanja sl/pomoc/#faq
de/impressum de/kontakt/#company
de/ratgeber de/ressourcen/#guides
de/haufige-fragen de/hilfe/#faq
hr/podaci-o-drustvu hr/kontakt/#company
hr/vodici hr/materijali/#guides
hr/cesta-pitanja hr/podrska/#faq
bs/podaci-o-drustvu bs/kontakt/#company
bs/vodici bs/materijali/#guides
bs/cesta-pitanja bs/podrska/#faq
sr/podaci-o-preduzecu sr/kontakt/#company
sr/vodici sr/resursi/#guides
sr/cesta-pitanja sr/podrska/#faq
ROUTES
