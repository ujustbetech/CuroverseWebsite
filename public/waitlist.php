<?php
/**
 * CURO Verse waitlist endpoint.
 *
 * POST email=<address>  ->  emails the user (confirmation) and the admin (notification).
 * Returns JSON: {"ok":true} or {"ok":false,"error":"..."}.
 *
 * Nothing is stored: the admin notification email is the record of each signup.
 *
 * Deploy: lives in the site's web root (public_html) next to index.html.
 */

// ---------- Settings: edit these ----------
const ADMIN_EMAIL    = 'khizar.shaikh@karuyaki.com';   // receives "new signup" mail
const FROM_EMAIL     = 'noreply@curoverse.in';          // must be a real mailbox on this domain
const FROM_NAME      = 'CURO Verse';
const SITE_URL       = 'https://curoverse.in';          // used for the logo, hero image and button in emails
// ------------------------------------------

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $code, bool $ok, string $error = ''): void {
    http_response_code($code);
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error]);
    exit;
}

// Mail failures are logged here (one level above the web root, so not downloadable).
function log_error(string $msg): void {
    $root = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? __DIR__), '/\\');
    $dir  = dirname($root) . DIRECTORY_SEPARATOR . 'waitlist-data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0750, true);
        @file_put_contents($dir . '/.htaccess', "Require all denied\n");
    }
    @file_put_contents($dir . '/errors.log', date('c') . ' ' . $msg . "\n", FILE_APPEND | LOCK_EX);
}

// 1. Method and size.
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, false, 'Method not allowed.');
}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 2048) {
    respond(413, false, 'Request too large.');
}

// 2. Same-origin only (blocks other sites from posting to this endpoint).
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $oh = parse_url($origin, PHP_URL_HOST);
    $hh = preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''));
    if (!$oh || strcasecmp($oh, $hh) !== 0) {
        respond(403, false, 'Forbidden.');
    }
}

// 3. Honeypot: real users never fill this hidden field. Pretend success to bots.
if (trim((string)($_POST['website'] ?? '')) !== '') {
    respond(200, true);
}

// 4. Validate email.
$email = strtolower(trim((string)($_POST['email'] ?? '')));
if ($email === '' || strlen($email) > 254 || preg_match('/[\r\n,;<>\s]/', $email)
    || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, false, 'Please enter a valid email address.');
}

// 5. Send the two emails.
function load_template(string $name, array $vars): string {
    $path = __DIR__ . '/waitlist-templates/' . $name;
    $tpl  = is_file($path) ? file_get_contents($path) : '';
    foreach ($vars as $k => $v) {
        $tpl = str_replace('{{' . $k . '}}', htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'), $tpl);
    }
    return $tpl;
}

function send_mail(string $to, string $subject, string $html, string $text): bool {
    $boundary = 'b' . bin2hex(random_bytes(8));
    $headers  = [
        'From: ' . FROM_NAME . ' <' . FROM_EMAIL . '>',
        'Reply-To: ' . FROM_EMAIL,
        'MIME-Version: 1.0',
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    ];
    $body = "--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($text))
          . "--$boundary\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($html))
          . "--$boundary--";
    $subj = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    return @mail($to, $subj, $body, implode("\r\n", $headers), '-f' . FROM_EMAIL);
}

// Base URL for images/links inside the emails. It follows the folder this script lives in
// (e.g. /wip.curoverse.in during testing). The host name is never taken from the request,
// so nobody can make our emails point at another site; only localhost is allowed for local tests.
$dir  = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/'))), '/');
$host = (string)($_SERVER['HTTP_HOST'] ?? '');
$site = preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/', $host)
    ? 'http://' . $host . $dir
    : SITE_URL . $dir;

$vars = [
    'email' => $email,
    'time'  => (new DateTime('now', new DateTimeZone('Asia/Kolkata')))->format('d M Y, h:i A') . ' IST',
    'site'  => $site,
];

$ok1 = send_mail(
    $email,
    "You're on the CURO Verse waitlist",
    load_template('user.html', $vars),
    "You're on the list.\n\n"
    . "Thank you for joining the CURO Verse waitlist. Four extraordinary worlds are taking shape in Gurugram, "
    . "and you'll be among the first to hear when the doors open.\n\n"
    . "Planet Wild - the immersive Holozoo\n"
    . "Planet Imagination - Immerse. Create. Express.\n"
    . "Planet Innovation - STEM makers\n"
    . "Planet Discovery - Sand Cafe and social zone\n\n"
    . "Explore the verse: $site\n\n"
    . "You're receiving this because $email was entered on the CURO Verse waitlist. "
    . "If that wasn't you, you can safely ignore this email.\n\n"
    . "(c) 2026 CURO Verse - Gurugram, India"
);
if (!$ok1) log_error("user mail failed for $email");

$ok2 = send_mail(
    ADMIN_EMAIL,
    'New waitlist signup: ' . $email,
    load_template('admin.html', $vars),
    "New waitlist signup\n\nEmail: $email\nTime: {$vars['time']}"
);
if (!$ok2) log_error("admin mail failed for $email");

// The admin mail is the only record of the signup: if it failed, tell the user to retry
// rather than silently losing them.
if (!$ok2) {
    respond(500, false, 'Something went wrong. Please try again.');
}

respond(200, true);
