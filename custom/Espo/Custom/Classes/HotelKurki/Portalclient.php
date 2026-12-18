<?php

namespace Espo\Custom\Classes\HotelKurki;

/**
 * Talks to the eTravel CRM portal: logs in with the username / password from
 * data/hotel-kurki-portal.json (the session cookie is kept in data/hotel-kurki-portal.cookies)
 * and reads the voucher list that the portal's own "Vouchers" screen uses (VouchersCB.aspx).
 */
class PortalClient
{
    private const ALLOWED_HOSTS = ['www.nebraspk.com', 'crm.skypass.pk'];

    private string $cookieFile;

    /** The login page's own scripts (the portal logs in through an ajax call, not through the form). */
    private string $loginCode = '';

    /** Set when the pasted cookie is dead and a normal login is tried instead. */
    private bool $ignoreCookie = false;

    /** What the login form looked like (shown when the login does not work). */
    private string $loginHint = '';

    public function __construct(private array $config)
    {
        $this->cookieFile = dirname(__DIR__, 5) . '/data/hotel-kurki-portal.cookies';

        $host = strtolower((string) parse_url($this->base(), PHP_URL_HOST));

        if (!in_array($host, self::ALLOWED_HOSTS, true)) {
            throw new \RuntimeException('The portal address (baseUrl) must be on ' . implode(' or ', self::ALLOWED_HOSTS) . '.');
        }
    }

    /** Link of the printable voucher (the same page the voucher QR code opens). */
    public function printUrl(string $oid): string
    {
        return $this->base() . ($this->config['printPath'] ?? '/CRM/TRV/VoucherPrint.aspx') . '?Oid=' . rawurlencode($oid);
    }

    /** The HTML of a portal page, requested with the logged-in session. */
    public function fetchPage(string $url): string
    {
        // The "Print Voucher" report viewer shows only "Loading..." to modern browsers.
        // A simple client (like the voucher scanner) gets the finished voucher, so identify as one.
        return $this->request(
            'GET',
            $url,
            null,
            ['Referer: ' . $this->base() . '/CRM/TRV/Vouchers.aspx'],
            'Mozilla/5.0 (compatible; Hotel-Kurki-Voucher-Scanner/2.0)'
        )['body'];
    }

    /** The voucher pages to try, best first: "Quick Voucher" (VoucherPrint2) and "Print Voucher" (VoucherPrint). */
    public function printUrls(string $oid): array
    {
        $configured = (string) ($this->config['printPath'] ?? '/CRM/TRV/VoucherPrint.aspx');
        $plain = (string) preg_replace('~VoucherPrint2\.aspx$~i', 'VoucherPrint.aspx', $configured);
        $quick = (string) preg_replace('~VoucherPrint\.aspx$~i', 'VoucherPrint2.aspx', $plain);

        return [
            $this->base() . $quick . '?Oid=' . rawurlencode($oid),
            $this->base() . $plain . '?Oid=' . rawurlencode($oid),
        ];
    }

    /** Same as fetchPage(): the voucher page opened with the logged-in session. */
    public function fetchVoucherHtml(string $url): string
    {
        return $this->fetchPage($url);
    }

    /**
     * All vouchers the portal lists for the configured hotels (or all, when no hotel is configured).
     *
     * @return array<int, array<string, mixed>>
     */
    public function listVouchers(): array
    {
        /** each query: [portal filters, the "hotels" entry it belongs to (or null)] */
        $queries = [];

        foreach ((array) ($this->config['madinahHotelOids'] ?? []) as $oid) {
            $queries[] = [['MadHot' => (string) $oid], null];
        }

        foreach ((array) ($this->config['makkahHotelOids'] ?? []) as $oid) {
            $queries[] = [['MakHot' => (string) $oid], null];
        }

        /* "hotels": any number of hotels, in Makkah, Madinah or elsewhere, each with its own CRM hotel */
        foreach ((array) ($this->config['hotels'] ?? []) as $entry) {
            $oid = trim((string) ($entry['oid'] ?? ''));

            if (!is_array($entry) || $oid === '') {
                continue;
            }

            $key = strtolower((string) ($entry['type'] ?? 'madinah')) === 'makkah' ? 'MakHot' : 'MadHot';
            $queries[] = [[$key => $oid], $entry];
        }

        if (!$queries) {
            $queries[] = [[], null];
        }

        $all = [];

        foreach ($queries as [$filters, $entry]) {
            foreach ($this->fetchList($filters) as $row) {
                if (!empty($row['Oid'])) {
                    if ($entry !== null) {
                        $row['_hotel'] = $entry;
                    }

                    $all[(string) $row['Oid']] = $row;
                }
            }
        }

        return array_values($all);
    }

    /**
     * The hotels the portal offers in its voucher search (Makkah and Madinah lists) with their ids,
     * so they can be copied into the "hotels" setting of data/hotel-kurki-portal.json.
     *
     * @return array<int, array{type: string, oid: string, name: string}>
     */
    public function hotelOptions(): array
    {
        $this->fetchList(['Records' => 'TOP 1']); // makes sure we are logged in

        $html = $this->request('GET', $this->base() . '/CRM/TRV/Vouchers.aspx')['body'];

        $dom = new \DOMDocument();
        libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="utf-8"?>' . $html);
        libxml_clear_errors();

        $xp = new \DOMXPath($dom);
        $out = [];

        foreach ($xp->query('//select') as $select) {
            $key = $select->getAttribute('id') . ' ' . $select->getAttribute('name');
            $type = stripos($key, 'MadHot') !== false ? 'Madinah' : (stripos($key, 'MakHot') !== false ? 'Makkah' : '');

            if ($type === '') {
                continue;
            }

            foreach ($xp->query('.//option', $select) as $option) {
                $value = trim($option->getAttribute('value'));

                if ($value === '' || strtolower($value) === 'null') {
                    continue;
                }

                $out[] = ['type' => $type, 'oid' => $value, 'name' => trim($option->textContent)];
            }
        }

        return $out;
    }

    private function fetchList(array $filters): array
    {
        $data = json_decode($this->requestList($filters), true);

        if (is_array($data) && ($data !== [] || $this->isLoggedIn())) {
            return $data;
        }

        // not logged in (expired session, logged out in the browser, wrong cookie)
        $hasLogin = trim((string) ($this->config['username'] ?? '')) !== ''
            && !str_contains((string) ($this->config['username'] ?? ''), 'PUT-YOUR');

        if ($this->usesManualCookie()) {
            if (!$hasLogin) {
                throw new \RuntimeException(
                    'The portal did not accept the login: the saved session cookie has expired or was logged out. '
                    . 'Open the portal in a private window, log in, copy the cookies ASP.NET_SessionId and .ASPXAUTH into "cookie" in '
                    . 'data/hotel-kurki-portal.json, close the private window WITHOUT pressing Logout, then click Run now.'
                );
            }

            // the pasted cookie is dead: try the normal login with the username / password
            $this->ignoreCookie = true;
        }

        $this->login();

        $data = json_decode($this->requestList($filters), true);

        if (is_array($data) && ($data !== [] || $this->isLoggedIn())) {
            return $data;
        }

        throw new \RuntimeException(
            'The portal did not accept the login. ' . $this->loginHint
            . ' Check username and password in data/hotel-kurki-portal.json, or paste fresh cookies into "cookie" there.'
        );
    }

    /** True when a page that needs a login opens (and is not the login page). */
    private function isLoggedIn(): bool
    {
        $page = $this->request('GET', $this->base() . '/CRM/TRV/Vouchers.aspx');

        return stripos($page['url'], 'Login.aspx') === false
            && !preg_match('/type=["\']password["\']/i', $page['body']);
    }

    private function usesManualCookie(): bool
    {
        return !$this->ignoreCookie && trim((string) ($this->config['cookie'] ?? '')) !== '';
    }

    private function requestList(array $filters): string
    {
        $params = array_merge([
            'QueryType' => 'VoucherSearch',
            'VoucherNo' => 'null', 'FamilyHead' => 'null', 'GroupName' => 'null', 'Branch' => 'null',
            'Customer' => 'null', 'Package' => 'null', 'Status' => 'null',
            'MakHot' => 'null', 'MadHot' => 'null', 'VisaCmp' => 'null', 'RoomType' => 'null',
            'ReturnFrom' => 'null', 'ReturnTo' => 'null', 'VoucherFrom' => 'null', 'VoucherTo' => 'null',
            'CreatedFrom' => 'null', 'CreatedTo' => 'null',
            'withoutBooking' => 'false',
            'Records' => (string) ($this->config['records'] ?? 'TOP 50'),
        ], $filters);

        $query = [];

        foreach ($params as $key => $value) {
            $query[] = $key . '=' . rawurlencode((string) $value);
        }

        $url = $this->base() . ($this->config['listPath'] ?? '/CRM/TRV/VouchersCB.aspx') . '?' . implode('&', $query);

        return $this->request('GET', $url, null, [
            'X-Requested-With: XMLHttpRequest',
            'Accept: application/json, text/javascript, */*; q=0.01',
            'Referer: ' . $this->base() . '/CRM/TRV/Vouchers.aspx',
        ])['body'];
    }

    /** Logs in through the portal's login form (hidden ASP.NET fields are copied automatically). */
    private function login(): void
    {
        @unlink($this->cookieFile);

        $loginUrl = $this->base() . ($this->config['loginPath'] ?? '/CRM/Login.aspx');
        $page = $this->request('GET', $loginUrl);

        $document = new \DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $document->loadHTML('<?xml encoding="UTF-8">' . $page['body']);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $xp = new \DOMXPath($document);
        $forms = $xp->query('//form[.//input[translate(@type,"PASSWORD","password")="password"]]');

        if (!$forms || !$forms->length) {
            $this->loginHint = 'No login form was found on ' . $loginUrl . '.';

            return;
        }

        $form = $forms->item(0);

        $fields = [];
        $userName = null;
        $passName = null;
        $submitName = null;
        $submitValue = '';
        $seen = [];

        foreach ($xp->query('.//input', $form) as $input) {
            $name = (string) $input->getAttribute('name');
            $type = strtolower((string) ($input->getAttribute('type') ?: 'text'));

            if ($name === '') {
                continue;
            }

            $seen[] = $name . ' (' . $type . ')';

            if ($type === 'hidden') {
                $fields[$name] = (string) $input->getAttribute('value');
            } elseif ($type === 'password') {
                $passName = $passName ?? $name;
            } elseif (in_array($type, ['text', 'email', 'tel'], true)) {
                if ($passName === null) {
                    $userName = $name; // the last text box before the password box
                }
            } elseif (in_array($type, ['submit', 'image'], true) && $submitName === null) {
                $submitName = $name;
                $submitValue = (string) $input->getAttribute('value');
            }
        }

        if ($submitName === null) {
            foreach ($xp->query('.//button[@name]', $form) as $button) {
                $submitName = (string) $button->getAttribute('name');
                $submitValue = (string) $button->getAttribute('value');
                break;
            }
        }

        $controls = [];

        foreach ($xp->query('.//button | .//a[@onclick or starts-with(@href,"javascript")] | .//input[@onclick]', $form) as $control) {
            $label = trim((string) preg_replace('/\s+/', ' ', $control->textContent))
                ?: (string) $control->getAttribute('value');

            $controls[] = strtolower($control->nodeName) . ' "' . mb_substr($label, 0, 30) . '"'
                . ($control->getAttribute('onclick') !== '' ? ' onclick=' . mb_substr((string) $control->getAttribute('onclick'), 0, 60) : '');
        }

        $anchors = [];

        foreach ($xp->query('//a[@id or @onclick or @href="#"] | //input[@type="submit" or @type="button" or @type="image"]') as $anchor) {
            $anchors[] = strtolower($anchor->nodeName)
                . ' id=' . (string) $anchor->getAttribute('id')
                . ' type=' . (string) $anchor->getAttribute('type')
                . ' "' . mb_substr(trim((string) preg_replace('/\s+/', ' ', $anchor->textContent ?: $anchor->getAttribute('value'))), 0, 24) . '"';
        }

        $this->loginHint = 'Login form fields: ' . implode(', ', $seen) . '. Form action: "'
            . (string) $form->getAttribute('action') . '". Buttons: ' . ($controls ? implode('; ', $controls) : 'none found')
            . '. Clickable items: ' . ($anchors ? implode('; ', array_slice($anchors, 0, 8)) : 'none')
            . '. ' . $this->scriptHints($xp, $page['url'] ?: $loginUrl) . '.';

        // this portal logs in through an ajax call (LoginVerify.aspx): do the same as its script
        if (stripos($this->loginCode, 'LoginVerify') !== false) {
            $this->ajaxLogin($page['url'] ?: $loginUrl);

            return;
        }

        if ($userName === null || $passName === null) {
            return;
        }

        $fields[$userName] = (string) ($this->config['username'] ?? '');
        $fields[$passName] = (string) ($this->config['password'] ?? '');

        if ($submitName !== null) {
            $fields[$submitName] = $submitValue !== '' ? $submitValue : 'Login';
        }

        foreach ((array) ($this->config['loginExtraFields'] ?? []) as $name => $value) {
            $fields[(string) $name] = (string) $value;
        }

        $action = (string) $form->getAttribute('action');
        $target = $action === '' ? ($page['url'] ?: $loginUrl) : $this->resolveUrl($page['url'] ?: $loginUrl, $action);

        $reply = $this->request('POST', $target, $fields, ['Referer: ' . $loginUrl]);

        // what the portal answered (for example "Invalid username or password")
        $text = (string) preg_replace('~<(script|style)[^>]*>.*?</\1>~is', ' ', $reply['body']);
        $text = trim((string) preg_replace('/\s+/', ' ', strip_tags($text)));

        $this->loginHint .= ' Portal answered (' . $reply['code'] . ', ' . $reply['url'] . '): "' . mb_substr($text, 0, 160) . '".';

        if (preg_match_all('~(?:alert|toastr\.[a-z]+|swal)\(\s*[\'"]([^\'"]{3,120})[\'"]~i', $reply['body'], $messages)) {
            $this->loginHint .= ' Messages in the page: ' . implode(' | ', array_slice($messages[1], 0, 3)) . '.';
        }
    }

    /**
     * Repeats what the login page's script does when "Sign In" is pressed:
     * a request to LoginVerify.aspx with the username, password and the other values its script sends.
     */
    private function ajaxLogin(string $pageUrl): bool
    {
        $code = $this->loginCode;
        $position = (int) stripos($code, 'LoginVerify');
        $window = substr($code, max(0, $position - 900), 2400);

        preg_match('~[\'"]([^\'"\s]*LoginVerify[^\'"\s]*)[\'"]~i', $code, $match);

        $target = $this->resolveUrl($pageUrl, $match[1] ?? 'LoginVerify.aspx');
        $baseQuery = '';

        if (str_contains($target, '?')) {
            [$target, $baseQuery] = explode('?', $target, 2);
        }

        /* the values the page's own script sends */
        $names = [];

        if (preg_match('~data\s*:\s*\{(.*?)\}~s', $window, $object)) {
            preg_match_all('~[\'"]?([A-Za-z_][A-Za-z0-9_]*)[\'"]?\s*:\s*([^,}]+)~', $object[1], $pairs, PREG_SET_ORDER);

            foreach ($pairs as $pair) {
                $names[$pair[1]] = strtolower($pair[1] . ' ' . $pair[2]);
            }
        } elseif (preg_match('~data\s*:\s*([^\n;]{0,400})~', $window, $object)) {
            preg_match_all('~([A-Za-z_][A-Za-z0-9_]*)=~', $object[1], $pairs);

            foreach ($pairs[1] as $name) {
                $names[$name] = strtolower($name);
            }
        }

        if ($baseQuery !== '') {
            foreach (explode('&', $baseQuery) as $pair) {
                $name = explode('=', $pair)[0];

                if ($name !== '') {
                    $names[$name] = strtolower($pair);
                }
            }
        }

        if (!$names) {
            $names = ['username' => 'user', 'password' => 'pass', 'rememberme' => 'remember', 'timezone' => 'zone'];
        }

        $fields = [];

        foreach ($names as $name => $hint) {
            if (str_contains($hint, 'pass')) {
                $fields[$name] = (string) ($this->config['password'] ?? '');
            } elseif (str_contains($hint, 'remember')) {
                $fields[$name] = 'false';
            } elseif (str_contains($hint, 'zone') || preg_match('/\btz\b|offset/', $hint)) {
                $fields[$name] = 'GMT+5';
            } elseif (str_contains($hint, 'user') || str_contains($hint, 'login')) {
                $fields[$name] = (string) ($this->config['username'] ?? '');
            } else {
                $fields[$name] = '';
            }
        }

        foreach ((array) ($this->config['loginExtraFields'] ?? []) as $name => $value) {
            $fields[(string) $name] = (string) $value;
        }

        $method = preg_match('~(?:type|method)\s*:\s*[\'"]POST[\'"]~i', $window) ? 'POST' : 'GET';
        $headers = ['X-Requested-With: XMLHttpRequest', 'Referer: ' . $pageUrl, 'Accept: */*'];

        $reply = $method === 'POST'
            ? $this->request('POST', $target, $fields, $headers)
            : $this->request('GET', $target . '?' . http_build_query($fields), null, $headers);

        $answer = mb_substr(trim((string) preg_replace('/\s+/', ' ', strip_tags($reply['body']))), 0, 140);

        $this->loginHint .= ' LoginVerify (' . $method . ' ' . implode(',', array_keys($fields)) . ') answered: "' . $answer . '".';

        $loggedIn = $this->isLoggedIn();

        if (!$loggedIn) {
            $this->loginHint .= ' Script near it: "' . mb_substr((string) preg_replace('/\s+/', ' ', $window), 0, 700) . '".';
        }

        return $loggedIn;
    }

    /** Addresses / actions found in the login page's own scripts (and its login*.js files). */
    private function scriptHints(\DOMXPath $xp, string $pageUrl): string
    {
        $code = '';

        foreach ($xp->query('//script[not(@src)]') as $script) {
            $code .= ' ' . $script->textContent;
        }

        $externals = [];

        foreach ($xp->query('//script[@src]') as $script) {
            $src = (string) $script->getAttribute('src');

            if (preg_match('/login|signin|auth/i', $src)) {
                $externals[] = $src;

                try {
                    $url = $this->resolveUrl($pageUrl, $src);
                    $code .= ' ' . $this->request('GET', $url)['body'];
                } catch (\Throwable $e) {
                    // third-party script: ignore
                }
            }
        }

        $this->loginCode = $code;

        $found = [];

        $patterns = [
            'ajax url' => '~url\s*:\s*[\'"]([^\'"]{3,100})[\'"]~i',
            'post/get' => '~\.(?:post|get|getJSON)\(\s*[\'"]([^\'"]{3,100})[\'"]~i',
            'postback' => '~__doPostBack\(\s*[\'"]([^\'"]+)[\'"]~i',
            'redirect' => '~location(?:\.href)?\s*=\s*[\'"]([^\'"]{3,100})[\'"]~i',
        ];

        foreach ($patterns as $label => $pattern) {
            if (preg_match_all($pattern, $code, $m)) {
                $found[] = $label . ': ' . implode(', ', array_slice(array_unique($m[1]), 0, 4));
            }
        }

        return 'Scripts: ' . ($externals ? implode(', ', array_slice($externals, 0, 3)) . ' - ' : '')
            . ($found ? implode(' / ', $found) : 'no ajax address found');
    }

    /**
     * @return array{body: string, url: string, code: int}
     */
    private function request(string $method, string $url, ?array $post = null, array $headers = [], ?string $userAgent = null): array
    {
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));

        if (!in_array($host, self::ALLOWED_HOSTS, true)) {
            throw new \RuntimeException('Refusing to contact ' . $host . '.');
        }

        $curl = curl_init($url);

        $options = [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 6,
            CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_TIMEOUT => 40,
            CURLOPT_ENCODING => '',
            CURLOPT_USERAGENT => $userAgent ?? 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
            CURLOPT_HTTPHEADER => $headers,
        ];

        if ($this->usesManualCookie()) {
            $options[CURLOPT_COOKIE] = trim((string) $this->config['cookie']);
        } else {
            $options[CURLOPT_COOKIEJAR] = $this->cookieFile;
            $options[CURLOPT_COOKIEFILE] = $this->cookieFile;
        }

        if ($method === 'POST') {
            $options[CURLOPT_POST] = true;
            $options[CURLOPT_POSTFIELDS] = http_build_query($post ?? []);
        }

        curl_setopt_array($curl, $options);

        $body = curl_exec($curl);
        $error = curl_error($curl);
        $code = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $finalUrl = (string) curl_getinfo($curl, CURLINFO_EFFECTIVE_URL);

        curl_close($curl);

        if ($body === false || $error !== '') {
            throw new \RuntimeException('Could not reach the portal: ' . ($error ?: 'unknown error'));
        }

        return ['body' => (string) $body, 'url' => $finalUrl, 'code' => $code];
    }

    private function base(): string
    {
        return rtrim((string) ($this->config['baseUrl'] ?? 'https://www.nebraspk.com'), '/');
    }

    private function resolveUrl(string $base, string $relative): string
    {
        if (preg_match('~^https?://~i', $relative)) {
            return $relative;
        }

        $parts = parse_url($base);
        $origin = ($parts['scheme'] ?? 'https') . '://' . ($parts['host'] ?? '');

        if (str_starts_with($relative, '/')) {
            return $origin . $relative;
        }

        $path = (string) ($parts['path'] ?? '/');
        $directory = substr($path, 0, (int) strrpos($path, '/') + 1);

        $relative = preg_replace('~^\./~', '', $relative);

        return $origin . $directory . $relative;
    }
}