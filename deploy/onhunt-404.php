<?php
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
