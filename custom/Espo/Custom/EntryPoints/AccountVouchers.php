<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Config;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\Custom\Classes\HotelKurki\Series;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Accounts vouchers (?entryPoint=accountVouchers): Cash Receipt (CR), Bank Receipt (BR), Cash Payment (CP),
 * Bank Payment (BP) and Journal (JV), with a register and a printable slip for each.  HKAC1
 *
 * Receipts and supplier payments are saved as ordinary CPayment / CSupplierPayment records, so the agent ledger,
 * the voucher's paid amount and the general ledger all follow the existing hooks. Expenses and journals post
 * straight to the general ledger. The voucher number is kept at the start of the description as [CR-0001].
 * Nothing is deleted: a wrong voucher is voided (receipts, payments) or reversed (expenses, journals).
 */
class AccountVouchers implements EntryPoint
{
    public function __construct(private EntityManager $em, private User $user, private Acl $acl, private Gl $gl, private Config $config) {}

    private function token(): string
    {
        return hash_hmac('sha256', $this->user->getId() . '|' . date('Y-m-d'), (string) $this->config->get('passwordSalt') . (string) $this->config->get('cryptKey'));
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin() && !$this->acl->check('CAccount', 'edit')) {
            throw new Forbidden();
        }

        $this->gl->ensureChart();
        $print = (string) $request->getQueryParam('print');
        $p = (string) $request->getQueryParam('p');

        if ($print !== '') {
            $response->setHeader('Content-Type', 'text/html; charset=utf-8');
            $response->writeBody($this->printPage(array_filter(explode(',', $print))));

            return;
        }

        if ($p !== '') {
            $out = hash_equals($this->token(), (string) $request->getQueryParam('t'))
                ? $this->handle((array) json_decode($p, true))
                : ['ok' => false, 'error' => 'Session expired. Reload this page.'];
            $response->setHeader('Content-Type', 'application/json');
            $response->writeBody((string) json_encode($out));

            return;
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($this->page());
    }

    /* ------------------------------------------------------------------ helpers */

    private function date(string $v): string
    {
        if (!preg_match('/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/', trim($v), $m) || !checkdate((int) $m[2], (int) $m[1], (int) $m[3])) {
            throw new \RuntimeException('Enter the date as DD-MM-YYYY.');
        }

        return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
    }

    private function cur(string $c): string
    {
        $c = strtoupper(trim($c));

        if (!in_array($c, ['PKR', 'SAR'], true)) {
            throw new \RuntimeException('Currency must be PKR or SAR.');
        }

        return $c;
    }

    private function amount($v): float
    {
        $a = round((float) str_replace(',', '', (string) $v), 2);

        if ($a <= 0) {
            throw new \RuntimeException('Enter the amount.');
        }

        return $a;
    }

    private function up(string $s, int $max): string
    {
        return mb_strtoupper(mb_substr(trim($s), 0, $max));
    }

    private function number(string $type): string
    {
        return strtoupper($type) . '-' . str_pad((string) Series::next($this->em, strtolower($type)), 4, '0', STR_PAD_LEFT);
    }

    /** "[CR-0001] text" => ['CR-0001', 'text'] */
    private function split(?string $d): array
    {
        if (preg_match('/^\[((?:CR|BR|CP|BP|JV)-\d+)\]\s*(.*)$/s', (string) $d, $m)) {
            return [$m[1], $m[2]];
        }

        return ['', (string) $d];
    }

    /* ------------------------------------------------------------------ actions */

    private function handle(array $b): array
    {
        try {
            return match ($b['action'] ?? '') {
                'receipt' => $this->receipt($b),
                'payment' => $this->payment($b),
                'journal' => $this->journal($b),
                'void' => $this->void((string) ($b['id'] ?? '')),
                default => ['ok' => false, 'error' => 'Unknown action.'],
            };
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    private function receipt(array $b): array
    {
        $cash = ($b['kind'] ?? 'Cash') !== 'Bank';
        $date = $this->date((string) ($b['date'] ?? ''));
        $cur = $this->cur((string) ($b['currency'] ?? ''));
        $amt = $this->amount($b['amount'] ?? 0);
        $agent = ($b['agent'] ?? '') !== '' ? $this->em->getEntityById('CTravelAgent', (string) $b['agent']) : null;
        $voucher = ($b['voucher'] ?? '') !== '' ? $this->em->getEntityById('CHotelVoucher', (string) $b['voucher']) : null;

        if (!$agent && !$voucher) {
            throw new \RuntimeException('Choose who paid.');
        }

        $no = $this->number($cash ? 'cr' : 'br');
        $p = $this->em->getNewEntity('CPayment');
        $p->set([
            'paymentType' => 'Receipt', 'paymentDate' => $date, 'amount' => $amt, 'currency' => $cur,
            'method' => $cash ? 'Cash' : 'Bank Transfer', 'reference' => $this->up((string) ($b['reference'] ?? ''), 100),
            'description' => '[' . $no . '] ' . $this->up((string) ($b['note'] ?? ''), 300), 'status' => 'Posted',
        ]);

        if ($agent) {
            $p->set(['agentId' => $agent->getId(), 'agentName' => $agent->get('name')]);
        }

        if ($voucher) {
            $p->set(['voucherId' => $voucher->getId()]);
        }

        $this->em->saveEntity($p);

        return ['ok' => true, 'message' => $no . ' posted: ' . ($cash ? 'cash' : 'bank') . ' ' . $cur . ' ' . number_format($amt, 2) . ' received.'];
    }

    private function payment(array $b): array
    {
        $cash = ($b['kind'] ?? 'Cash') !== 'Bank';
        $date = $this->date((string) ($b['date'] ?? ''));
        $cur = $this->cur((string) ($b['currency'] ?? ''));
        $amt = $this->amount($b['amount'] ?? 0);
        $note = $this->up((string) ($b['note'] ?? ''), 300);
        $no = '';

        if (($b['to'] ?? 'Supplier') === 'Expense') {
            $code = (string) ($b['account'] ?? '');

            if (!in_array($code, Gl::EXPENSE_ACCOUNTS, true)) {
                throw new \RuntimeException('Choose an expense account.');
            }

            $no = $this->number($cash ? 'cp' : 'bp');
            $from = $cash ? Gl::CASH : Gl::BANK;
            $this->gl->reconcile('M:' . bin2hex(random_bytes(6)), [Gl::line($code, $cur, $amt), Gl::line($from, $cur, -$amt)], [
                'date' => $date, 'voucherName' => $no,
                'narration' => 'OFFICE EXPENSE — ' . strtoupper($this->gl->accountName($code)) . ($note !== '' ? ' — ' . $note : ''),
            ]);

            return ['ok' => true, 'message' => $no . ' posted: ' . $cur . ' ' . number_format($amt, 2) . ' paid for ' . $this->gl->accountName($code) . '.'];
        }

        $s = ($b['supplier'] ?? '') !== '' ? $this->em->getEntityById('CSupplier', (string) $b['supplier']) : null;

        if (!$s) {
            throw new \RuntimeException('Choose the supplier.');
        }

        $no = $this->number($cash ? 'cp' : 'bp');
        $p = $this->em->getNewEntity('CSupplierPayment');
        $p->set([
            'paymentDate' => $date, 'supplierId' => $s->getId(), 'supplierName' => $s->get('name'), 'amount' => $amt, 'currency' => $cur,
            'method' => $cash ? 'Cash' : 'Bank Transfer', 'reference' => $this->up((string) ($b['reference'] ?? ''), 100),
            'description' => '[' . $no . '] ' . $note, 'status' => 'Posted',
        ]);
        $this->em->saveEntity($p);

        return ['ok' => true, 'message' => $no . ' posted: ' . $cur . ' ' . number_format($amt, 2) . ' paid to ' . $s->get('name') . '.'];
    }

    private function journal(array $b): array
    {
        $date = $this->date((string) ($b['date'] ?? ''));
        $narr = $this->up((string) ($b['narration'] ?? ''), 300);
        $lines = is_array($b['lines'] ?? null) ? $b['lines'] : [];
        $deny = [Gl::AR, Gl::AP, Gl::HOTEL_PAYABLE, Gl::OPENING_EQUITY];
        $tot = [];
        $desired = [];

        if ($narr === '') {
            throw new \RuntimeException('Write what this entry is for.');
        }

        foreach ($lines as $i => $l) {
            $code = (string) ($l['account'] ?? '');
            $dr = round((float) ($l['debit'] ?? 0), 2);
            $cr = round((float) ($l['credit'] ?? 0), 2);

            if ($code === '' && $dr == 0 && $cr == 0) {
                continue;
            }

            if (!isset(Gl::CHART[$code]) || in_array($code, $deny, true)) {
                throw new \RuntimeException('Line ' . ($i + 1) . ': choose an account. Agent, supplier and own-hotel balances are posted only by vouchers, receipts and supplier payments.');
            }

            if (($dr > 0) === ($cr > 0)) {
                throw new \RuntimeException('Line ' . ($i + 1) . ': enter either a debit or a credit, not both and not neither.');
            }

            $cur = $this->cur((string) ($l['currency'] ?? ''));
            $signed = $dr > 0 ? $dr : -$cr;
            $tot[$cur] = ($tot[$cur] ?? 0.0) + $signed;
            $desired[] = Gl::line($code, $cur, $signed, '', '', $this->up((string) ($l['party'] ?? ''), 100));
        }

        if (count($desired) < 2) {
            throw new \RuntimeException('A journal needs at least two lines.');
        }

        foreach ($tot as $cur => $diff) {
            if (abs($diff) > 0.004) {
                throw new \RuntimeException('Debits and credits must be equal in ' . $cur . ' (out by ' . number_format(abs($diff), 2) . ').');
            }
        }

        $no = $this->number('jv');
        $this->gl->reconcile('M:' . bin2hex(random_bytes(6)), $desired, ['date' => $date, 'voucherName' => $no, 'narration' => 'JOURNAL — ' . $narr]);

        return ['ok' => true, 'message' => $no . ' posted and balanced.'];
    }

    private function void(string $id): array
    {
        if (str_starts_with($id, 'P:') || str_starts_with($id, 'S:')) {
            $e = $this->em->getEntityById(str_starts_with($id, 'P:') ? 'CPayment' : 'CSupplierPayment', substr($id, 2));

            if (!$e) {
                throw new \RuntimeException('Voucher not found.');
            }

            if ($e->get('status') === 'Voided') {
                throw new \RuntimeException('Already voided.');
            }

            $e->set('status', 'Voided');
            $this->em->saveEntity($e);

            return ['ok' => true, 'message' => 'Voucher voided. The opposite entries were posted and the history is kept.'];
        }

        if (!preg_match('/^M:[0-9a-f]{12}$/', $id)) {
            throw new \RuntimeException('Unknown voucher.');
        }

        $zero = [];

        foreach ($this->em->getRDBRepository('CJournal')->where(['postingKey' => $id])->find() as $r) {
            $zero[] = Gl::line((string) $r->get('accountCode'), (string) $r->get('currency'), 0.0, (string) $r->get('partyType'), (string) $r->get('partyId'), (string) $r->get('partyName'));
        }

        if (!$zero) {
            throw new \RuntimeException('Voucher not found.');
        }

        $this->gl->reconcile($id, $zero, ['date' => date('Y-m-d'), 'narration' => 'REVERSED']);

        return ['ok' => true, 'message' => 'Voucher reversed. The opposite lines were posted and the history is kept.'];
    }

    /* ------------------------------------------------------------------ register */

    /** @return array<int,array<string,mixed>> */
    private function register(): array
    {
        $out = [];

        foreach ($this->em->getRDBRepository('CPayment')->order('serial', 'DESC')->limit(0, 300)->find() as $p) {
            [$no, $note] = $this->split($p->get('description'));
            $refund = $p->get('paymentType') === 'Refund';
            $cash = $p->get('method') === 'Cash';
            $type = $refund ? ($cash ? 'CP' : 'BP') : ($cash ? 'CR' : 'BR');
            $v = $p->get('voucherId') ? $this->em->getEntityById('CHotelVoucher', (string) $p->get('voucherId')) : null;
            $out[] = ['id' => 'P:' . $p->getId(), 'no' => $no ?: (string) $p->get('name'), 'date' => (string) $p->get('paymentDate'), 'type' => $type, 'party' => (string) $p->get('agentName'),
                'narr' => trim(($v ? 'AGAINST ' . $v->get('name') . ' ' : '') . $note), 'amt' => (float) $p->get('amount'), 'cur' => (string) $p->get('currency'), 'void' => $p->get('status') === 'Voided', 's' => (int) $p->get('serial')];
        }

        foreach ($this->em->getRDBRepository('CSupplierPayment')->order('serial', 'DESC')->limit(0, 300)->find() as $p) {
            [$no, $note] = $this->split($p->get('description'));
            $out[] = ['id' => 'S:' . $p->getId(), 'no' => $no ?: (string) $p->get('name'), 'date' => (string) $p->get('paymentDate'), 'type' => $p->get('method') === 'Cash' ? 'CP' : 'BP', 'party' => (string) $p->get('supplierName'),
                'narr' => $note, 'amt' => (float) $p->get('amount'), 'cur' => (string) $p->get('currency'), 'void' => $p->get('status') === 'Voided', 's' => (int) $p->get('serial')];
        }

        $by = [];

        foreach ($this->em->getRDBRepository('CJournal')->where(['postingKey*' => 'M:%'])->order('serial', 'DESC')->limit(0, 800)->find() as $r) {
            $by[(string) $r->get('postingKey')][] = $r;
        }

        foreach ($by as $key => $rows) {
            $net = [];
            $dr = [];
            $first = null;
            $cashLeg = '';

            foreach ($rows as $r) {
                $n = implode('|', [$r->get('accountCode'), $r->get('partyName'), $r->get('currency')]);
                $net[$n] = ($net[$n] ?? 0.0) + (float) $r->get('debit') - (float) $r->get('credit');
                $cur = (string) $r->get('currency');
                $dr[$cur] = ($dr[$cur] ?? 0.0) + (float) $r->get('debit');
                $first = $r;

                if ((float) $r->get('credit') > 0 && in_array((string) $r->get('accountCode'), [Gl::CASH, Gl::BANK], true)) {
                    $cashLeg = (string) $r->get('accountCode');
                }
            }

            $narr = (string) $first->get('narration');
            $isExp = str_starts_with($narr, 'OFFICE EXPENSE');
            $cur = (string) array_key_first($dr);
            $out[] = ['id' => $key, 'no' => (string) ($first->get('voucherName') ?: 'M-' . strtoupper(substr($key, 2, 6))), 'date' => (string) $first->get('entryDate'),
                'type' => $isExp ? ($cashLeg === Gl::BANK ? 'BP' : 'CP') : 'JV', 'party' => $isExp ? '' : 'JOURNAL', 'narr' => $narr, 'amt' => (float) ($dr[$cur] ?? 0), 'cur' => $cur,
                'void' => array_sum(array_map('abs', $net)) < 0.005, 's' => (int) $first->get('serial')];
        }

        usort($out, fn($a, $b) => [$b['date'], $b['s']] <=> [$a['date'], $a['s']]);

        return array_slice($out, 0, 400);
    }

    /* ------------------------------------------------------------------ print */

    private function e(mixed $s): string
    {
        return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
    }

    private function words(int $n): string
    {
        if ($n === 0) {
            return 'zero';
        }

        $u = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
        $t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
        $sub = function (int $x) use ($u, $t): string {
            $s = '';

            if ($x >= 100) {
                $s .= $u[intdiv($x, 100)] . ' hundred';
                $x %= 100;
                $s .= $x ? ' and ' : '';
            }

            if ($x >= 20) {
                $s .= $t[intdiv($x, 10)] . ($x % 10 ? '-' . $u[$x % 10] : '');
            } elseif ($x > 0) {
                $s .= $u[$x];
            }

            return $s;
        };
        $parts = [];

        foreach ([1000000000 => 'billion', 1000000 => 'million', 1000 => 'thousand'] as $div => $name) {
            if ($n >= $div) {
                $parts[] = $sub(intdiv($n, $div)) . ' ' . $name;
                $n %= $div;
            }
        }

        if ($n > 0) {
            $parts[] = $sub($n);
        }

        return implode(' ', $parts);
    }

    private function slip(string $id): string
    {
        $type = '';
        $no = '';
        $date = '';
        $party = '';
        $cur = '';
        $amt = 0.0;
        $narr = '';
        $extra = [];
        $lines = '';
        $void = false;

        if (str_starts_with($id, 'P:') || str_starts_with($id, 'S:')) {
            $sup = str_starts_with($id, 'S:');
            $p = $this->em->getEntityById($sup ? 'CSupplierPayment' : 'CPayment', substr($id, 2));

            if (!$p) {
                return '';
            }

            [$no, $narr] = $this->split($p->get('description'));
            $no = $no ?: (string) $p->get('name');
            $cash = $p->get('method') === 'Cash';
            $refund = !$sup && $p->get('paymentType') === 'Refund';
            $type = $sup || $refund ? ($cash ? 'CP' : 'BP') : ($cash ? 'CR' : 'BR');
            $date = (string) $p->get('paymentDate');
            $party = (string) ($sup ? $p->get('supplierName') : $p->get('agentName'));
            $cur = (string) $p->get('currency');
            $amt = (float) $p->get('amount');
            $void = $p->get('status') === 'Voided';
            $extra[] = ['Method', (string) $p->get('method')];

            if ($p->get('reference')) {
                $extra[] = ['Reference', (string) $p->get('reference')];
            }

            if (!$sup && $p->get('voucherId')) {
                $v = $this->em->getEntityById('CHotelVoucher', (string) $p->get('voucherId'));
                $extra[] = ['Against voucher', $v ? (string) $v->get('name') : ''];
            }
        } else {
            $rows = iterator_to_array($this->em->getRDBRepository('CJournal')->where(['postingKey' => $id])->order('serial')->find(), false);

            if (!$rows) {
                return '';
            }

            $first = $rows[0];
            $narr = (string) $first->get('narration');
            $no = (string) ($first->get('voucherName') ?: 'M-' . strtoupper(substr($id, 2, 6)));
            $date = (string) $first->get('entryDate');
            $isExp = str_starts_with($narr, 'OFFICE EXPENSE');
            $net = [];
            $dr = [];
            $cashLeg = '';
            $lines = '<table><thead><tr><th>Account</th><th>Name</th><th>Cur</th><th class="r">Debit</th><th class="r">Credit</th></tr></thead><tbody>';

            foreach ($rows as $r) {
                $n = implode('|', [$r->get('accountCode'), $r->get('partyName'), $r->get('currency')]);
                $net[$n] = ($net[$n] ?? 0.0) + (float) $r->get('debit') - (float) $r->get('credit');
                $c = (string) $r->get('currency');
                $dr[$c] = ($dr[$c] ?? 0.0) + (float) $r->get('debit');

                if ((float) $r->get('credit') > 0 && in_array((string) $r->get('accountCode'), [Gl::CASH, Gl::BANK], true)) {
                    $cashLeg = (string) $r->get('accountCode');
                }

                $lines .= '<tr><td>' . $this->e($r->get('accountCode')) . ' ' . $this->e($r->get('accountName')) . '</td><td>' . $this->e($r->get('partyName')) . '</td><td>' . $this->e($c) . '</td><td class="r">' . ((float) $r->get('debit') ? number_format((float) $r->get('debit'), 2) : '') . '</td><td class="r">' . ((float) $r->get('credit') ? number_format((float) $r->get('credit'), 2) : '') . '</td></tr>';
            }

            $lines .= '</tbody></table>';
            $type = $isExp ? ($cashLeg === Gl::BANK ? 'BP' : 'CP') : 'JV';
            $cur = (string) array_key_first($dr);
            $amt = (float) ($dr[$cur] ?? 0);
            $party = $isExp ? '' : 'JOURNAL ENTRY';
            $void = array_sum(array_map('abs', $net)) < 0.005;
        }

        $title = ['CR' => 'Cash Receipt Voucher', 'BR' => 'Bank Receipt Voucher', 'CP' => 'Cash Payment Voucher', 'BP' => 'Bank Payment Voucher', 'JV' => 'Journal Voucher'][$type] ?? 'Voucher';
        $label = in_array($type, ['CR', 'BR'], true) ? 'Received from' : (in_array($type, ['CP', 'BP'], true) ? 'Paid to' : 'Entry');
        $unit = $cur === 'SAR' ? 'Saudi Riyals' : 'Rupees';
        $int = (int) floor($amt);
        $frac = (int) round(($amt - $int) * 100);
        $w = ucfirst($this->words($int)) . ' ' . $unit . ($frac ? ' and ' . $this->words($frac) . ' ' . ($cur === 'SAR' ? 'Halalas' : 'Paisa') : '') . ' only';

        $meta = '';

        foreach ($extra as [$k, $v]) {
            $meta .= '<tr><th>' . $this->e($k) . '</th><td>' . $this->e($v) . '</td></tr>';
        }

        return '<div class="slip">' . ($void ? '<div class="void">VOIDED</div>' : '')
            . '<div class="hd"><div><b>NEBRAS</b><small>QUALITY STAYS · BETTER JOURNEYS</small></div><div class="tt"><h1>' . $this->e(strtoupper($title)) . '</h1><span>No. ' . $this->e($no) . '</span></div></div>'
            . '<table class="m"><tr><th>Date</th><td>' . $this->e(date('d F Y', strtotime($date))) . '</td><th>Currency</th><td>' . $this->e($cur) . '</td></tr>'
            . ($party !== '' ? '<tr><th>' . $label . '</th><td colspan="3">' . $this->e($party) . '</td></tr>' : '') . $meta
            . '<tr><th>Narration</th><td colspan="3">' . $this->e($narr) . '</td></tr></table>'
            . ($lines !== '' ? $lines : '')
            . '<div class="am"><div><small>AMOUNT</small><b>' . $this->e($cur) . ' ' . number_format($amt, 2) . '</b></div><div class="w">' . $this->e($w) . '</div></div>'
            . '<div class="sg"><span>Prepared by</span><span>Approved by</span><span>' . (in_array($type, ['CR', 'BR'], true) ? 'Received by' : (in_array($type, ['CP', 'BP'], true) ? 'Paid / received by' : 'Checked by')) . '</span></div></div>';
    }

    private function printPage(array $ids): string
    {
        $slips = '';

        foreach (array_slice($ids, 0, 60) as $id) {
            if (preg_match('/^(P:|S:)[0-9a-z]{10,24}$/', $id) || preg_match('/^M:[0-9a-f]{12}$/', $id)) {
                $slips .= $this->slip($id);
            }
        }

        $css = '*{box-sizing:border-box}body{margin:0;background:#e9eef6;font:13px/1.45 Arial,sans-serif;color:#10233f;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
            . '.bar{max-width:760px;margin:12px auto;text-align:right}.bar button{background:#d9b25f;color:#0a2c55;border:0;border-radius:20px;padding:8px 22px;font-weight:700;cursor:pointer}'
            . '.slip{position:relative;max-width:760px;margin:0 auto 16px;background:#fff;border:2px solid #0a2c55;page-break-inside:avoid}.void{position:absolute;top:44%;left:20%;font-size:84px;color:rgba(198,40,40,.18);transform:rotate(-18deg);font-weight:900}'
            . '.hd{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;background:#0a2c55;color:#fff;border-bottom:4px solid #d9b25f}.hd b{font-size:22px;letter-spacing:4px}.hd small{display:block;color:#e3bc66;letter-spacing:2px;font-size:10px}'
            . '.tt{text-align:right}.tt h1{margin:0;font-size:16px;letter-spacing:1px}.tt span{color:#e3bc66;font-weight:700}'
            . 'table{width:100%;border-collapse:collapse}.m th{width:18%;text-align:left;background:#f4f7fc;padding:8px 14px;font-size:11px;text-transform:uppercase;color:#51648a;border-bottom:1px solid #e3eaf4}.m td{padding:8px 14px;border-bottom:1px solid #e3eaf4;font-weight:600}'
            . 'table:not(.m) th{background:#0a2c55;color:#fff;padding:7px 10px;font-size:11px;text-align:left}table:not(.m) td{padding:6px 10px;border-bottom:1px solid #e3e9f3}.r{text-align:right}'
            . '.am{display:flex;gap:20px;align-items:center;padding:14px 18px;background:#fbf3dc;border-top:2px solid #d9b25f;border-bottom:2px solid #d9b25f}.am small{display:block;font-size:10px;color:#6d7c99;letter-spacing:1px}.am b{font-size:22px;color:#0a2c55}.am .w{font-style:italic;flex:1}'
            . '.sg{display:flex;justify-content:space-between;gap:30px;padding:46px 28px 14px}.sg span{flex:1;border-top:1px solid #0a2c55;text-align:center;padding-top:5px;font-size:11px;color:#51648a}'
            . '@page{size:A4 portrait;margin:10mm}@media print{body{background:#fff}.bar{display:none}.slip{margin:0 auto 10mm}}';

        return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voucher — Nebras</title><style>' . $css . '</style></head><body><div class="bar"><button onclick="window.print()">Print</button></div>'
            . ($slips ?: '<p style="text-align:center">Nothing to print.</p>') . '</body></html>';
    }

    /* ------------------------------------------------------------------ page */

    private function page(): string
    {
        $agents = [];
        $sups = [];
        $vouchers = [];

        foreach ($this->em->getRDBRepository('CTravelAgent')->select(['id', 'name'])->order('name')->limit(0, 1500)->find() as $a) {
            $agents[] = ['id' => $a->getId(), 'name' => mb_strtoupper((string) $a->get('name'))];
        }

        foreach ($this->em->getRDBRepository('CSupplier')->select(['id', 'name'])->order('name')->limit(0, 800)->find() as $s) {
            $sups[] = ['id' => $s->getId(), 'name' => mb_strtoupper((string) $s->get('name'))];
        }

        foreach ($this->em->getRDBRepository('CHotelVoucher')->select(['id', 'name', 'agentName', 'status'])->where(['status' => 'Approved'])->order('createdAt', 'DESC')->limit(0, 600)->find() as $v) {
            $vouchers[] = ['id' => $v->getId(), 'name' => (string) $v->get('name'), 'agent' => mb_strtoupper((string) $v->get('agentName'))];
        }

        $acc = [];

        foreach (Gl::CHART as $code => [$name, $type]) {
            $acc[] = ['code' => (string) $code, 'name' => strtoupper($this->gl->accountName((string) $code)), 'type' => $type];
        }

        $data = json_encode(['t' => $this->token(), 'accounts' => $acc, 'expense' => Gl::EXPENSE_ACCOUNTS, 'agents' => $agents, 'suppliers' => $sups, 'vouchers' => $vouchers, 'reg' => $this->register()], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_INVALID_UTF8_SUBSTITUTE);
        $tpl = <<<'HTML'
<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vouchers</title><style>
*{box-sizing:border-box}body{margin:0;background:#eef2fa;font-family:Inter,"Segoe UI",sans-serif;color:#0b2a5b;font-size:14px}
.w{max-width:1200px;margin:0 auto;padding:16px}h1{font-size:19px;letter-spacing:.06em;text-transform:uppercase;margin:4px 0 4px}p.s{margin:0 0 14px;color:#34507e;font-size:13px}
.tabs{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.tabs button,.pills button{height:36px;border:1px solid #d9b25f;background:#fff;border-radius:999px;padding:0 16px;font-weight:700;color:#0b2a5b;cursor:pointer;text-transform:uppercase;font-size:12px;letter-spacing:.05em}
.tabs button.on,.pills button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948)}.pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.pills input{height:36px;border:1px solid #c9d4ea;border-radius:999px;padding:0 14px;min-width:220px;text-transform:uppercase}
.c{background:#fff;border:1px solid #d9b25f;border-radius:14px;padding:16px;margin-bottom:14px;box-shadow:0 6px 20px rgba(11,42,91,.08)}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}label{display:block;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#5a73a0;margin-bottom:4px;font-weight:700}
input,select{width:100%;height:38px;border:1px solid #c9d4ea;border-radius:10px;padding:0 10px;font-size:14px;background:#fff;color:#0b2a5b}input[type=text]{text-transform:uppercase}input[type=checkbox]{width:16px;height:16px}
.pv{margin-top:14px;background:#0b2a5b;color:#fff;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.7}.pv b{color:#e7c873}.pv .dr{color:#8fe3b0}.pv .cr{color:#ffb4a8}
button.p{height:40px;border:0;border-radius:999px;padding:0 22px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-weight:800;cursor:pointer;margin-top:14px}
button.x{height:30px;border:1px solid #c9d4ea;background:#fff;border-radius:999px;padding:0 12px;cursor:pointer;color:#0b2a5b;font-weight:700;font-size:11px}button.x.d{color:#a33}
table{width:100%;border-collapse:collapse}th{background:#0b2a5b;color:#e7c873;text-align:left;padding:8px 9px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}td{padding:7px 9px;border-bottom:1px solid #e3e9f5;vertical-align:middle}.r{text-align:right}
.msg{position:fixed;left:50%;top:22px;transform:translateX(-50%);z-index:9;min-width:300px;max-width:90vw;padding:12px 18px;border-radius:12px;font-weight:700;box-shadow:0 12px 30px rgba(0,0,0,.25);display:none;text-align:center}
.msg.ok{background:#e6f6ec;border:1px solid #1a8f4a;color:#126b37}.msg.er{background:#fde8e6;border:1px solid #c0392b;color:#992d22}
.tot{margin-top:10px;font-weight:700}.tot.ok{color:#126b37}.tot.er{color:#b3261e}
.tag{display:inline-block;border-radius:5px;padding:2px 8px;font-size:10px;font-weight:800;color:#fff;letter-spacing:.04em}.CR{background:#1f7a4d}.BR{background:#2b5ea8}.CP{background:#a33}.BP{background:#7a3a8a}.JV{background:#8a6d1f}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800}.pill.v{background:#fde8e6;color:#992d22}.pill.k{background:#e6f6ec;color:#126b37}
</style></head><body><div class="w"><div class="msg" id="m"></div>
<h1>Vouchers</h1><p class="s">Cash and bank receipts, cash and bank payments and journals. Every voucher posts to the books by itself. Nothing is deleted: a wrong voucher is voided and the history stays.</p>
<div class="tabs"><button data-t="r" class="on">Register</button><button data-t="a">New receipt (CR / BR)</button><button data-t="b">New payment (CP / BP)</button><button data-t="j">New journal (JV)</button></div>
<div class="c" id="tr"><div class="pills" id="f"><button data-k="" class="on">All</button><button data-k="CR">CR</button><button data-k="BR">BR</button><button data-k="CP">CP</button><button data-k="BP">BP</button><button data-k="JV">JV</button><input type="text" id="q" placeholder="SEARCH"><button class="x" id="pr" style="margin-left:auto">PRINT SELECTED</button></div>
<div style="overflow:auto"><table><thead><tr><th><input type="checkbox" id="all"></th><th>Voucher no</th><th>Date</th><th>Type</th><th>Party / account</th><th>Narration</th><th class="r">Amount</th><th>Status</th><th></th></tr></thead><tbody id="rb"></tbody></table></div></div>
<div class="c" id="ta" style="display:none"><div class="g"><div><label>Received in</label><select id="a_k"><option value="Cash">CASH (CR)</option><option value="Bank">BANK (BR)</option></select></div><div><label>Date (DD-MM-YYYY)</label><input type="text" id="a_d" class="dt" maxlength="10"></div><div><label>Received from (agent)</label><select id="a_g"></select></div><div><label>Against voucher (optional)</label><select id="a_v"></select></div><div><label>Currency</label><select id="a_c"><option>PKR</option><option>SAR</option></select></div><div><label>Amount</label><input type="number" step="0.01" min="0" id="a_m"></div><div><label>Reference (cheque / transfer no)</label><input type="text" id="a_r" maxlength="100"></div></div>
<div style="margin-top:12px"><label>Narration</label><input type="text" id="a_n" maxlength="300"></div><div class="pv" id="a_pv"></div><button class="p" id="a_go">Save &amp; post receipt</button></div>
<div class="c" id="tb" style="display:none"><div class="g"><div><label>Paid from</label><select id="b_k"><option value="Cash">CASH (CP)</option><option value="Bank">BANK (BP)</option></select></div><div><label>Date (DD-MM-YYYY)</label><input type="text" id="b_d" class="dt" maxlength="10"></div><div><label>Paid to</label><select id="b_t"><option value="Supplier">A SUPPLIER</option><option value="Expense">AN OFFICE EXPENSE</option></select></div><div id="b_sw"><label>Supplier</label><select id="b_s"></select></div><div id="b_ew" style="display:none"><label>Expense</label><select id="b_a"></select></div><div><label>Currency</label><select id="b_c"><option>PKR</option><option>SAR</option></select></div><div><label>Amount</label><input type="number" step="0.01" min="0" id="b_m"></div><div><label>Reference (cheque / transfer no)</label><input type="text" id="b_r" maxlength="100"></div></div>
<div style="margin-top:12px"><label>Narration</label><input type="text" id="b_n" maxlength="300"></div><div class="pv" id="b_pv"></div><button class="p" id="b_go">Save &amp; post payment</button></div>
<div class="c" id="tj" style="display:none"><div class="g"><div><label>Date (DD-MM-YYYY)</label><input type="text" id="j_d" class="dt" maxlength="10"></div><div style="grid-column:span 2"><label>What is this entry for</label><input type="text" id="j_n" maxlength="300"></div></div>
<table style="margin-top:12px"><thead><tr><th>Account</th><th>Currency</th><th class="r">Debit</th><th class="r">Credit</th><th>Name (optional)</th><th></th></tr></thead><tbody id="j_l"></tbody></table>
<button class="x" id="j_add" style="margin-top:8px">+ Add line</button><div class="tot" id="j_t"></div><button class="p" id="j_go">Post journal</button></div>
</div><script>
var D=__DATA__,M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],F='',Q='';
function $(i){return document.getElementById(i)}function nf(n){return Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fd(s){var p=String(s).split('-');return p.length==3?(+p[2])+' '+M[+p[1]-1]+' '+p[0]:s}
function today(){var d=new Date();return ('0'+d.getDate()).slice(-2)+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+d.getFullYear()}
function msg(t,ok){var m=$('m');m.className='msg '+(ok?'ok':'er');m.textContent=t;m.style.display='block';clearTimeout(msg.t);msg.t=setTimeout(function(){m.style.display='none'},ok?3500:7000);window.scrollTo(0,0)}
function acc(c){for(var i=0;i<D.accounts.length;i++)if(D.accounts[i].code==c)return D.accounts[i];return {code:c,name:c,type:''}}
function opts(list,sel,key,lab,blank){return '<option value="">'+blank+'</option>'+list.map(function(a){return '<option value="'+esc(a[key])+'"'+(a[key]==sel?' selected':'')+'>'+esc(lab(a))+'</option>'}).join('')}
document.querySelectorAll('.dt').forEach(function(el){el.value=today();el.addEventListener('input',function(){var v=el.value.replace(/\D/g,'').slice(0,8),o=v.slice(0,2);if(v.length>2)o+='-'+v.slice(2,4);if(v.length>4)o+='-'+v.slice(4);el.value=o})});
function post(b,done){fetch(location.pathname+'?entryPoint=accountVouchers&t='+encodeURIComponent(D.t)+'&p='+encodeURIComponent(JSON.stringify(b)),{credentials:'include'}).then(function(r){return r.json()}).then(function(j){if(j.ok){msg(j.message,true);done&&done()}else msg(j.error||'Could not post.',false)}).catch(function(){msg('Could not reach the server.',false)})}
function reload(){setTimeout(function(){location.reload()},1400)}
/* register */
function rl(){var q=Q.toUpperCase();var rows=D.reg.filter(function(r){return(!F||r.type==F)&&(!q||(r.no+' '+r.party+' '+r.narr).toUpperCase().indexOf(q)>=0)});
$('rb').innerHTML=rows.length?rows.map(function(r){return '<tr><td><input type="checkbox" class="ck" value="'+esc(r.id)+'"></td><td><b>'+esc(r.no)+'</b></td><td>'+fd(r.date)+'</td><td><span class="tag '+r.type+'">'+r.type+'</span></td><td>'+esc(r.party)+'</td><td>'+esc(r.narr)+'</td><td class="r">'+esc(r.cur)+' '+nf(r.amt)+'</td><td><span class="pill '+(r.void?'v':'k')+'">'+(r.void?'VOIDED':'POSTED')+'</span></td><td style="white-space:nowrap"><button class="x pb" data-i="'+esc(r.id)+'">PRINT</button> '+(r.void?'':'<button class="x d vb" data-i="'+esc(r.id)+'">VOID</button>')+'</td></tr>'}).join(''):'<tr><td colspan="9">No vouchers yet.</td></tr>';
document.querySelectorAll('.pb').forEach(function(b){b.onclick=function(){window.open('?entryPoint=accountVouchers&print='+encodeURIComponent(b.getAttribute('data-i')),'_blank')}});
document.querySelectorAll('.vb').forEach(function(b){b.onclick=function(){if(confirm('Void this voucher? The opposite entries will be posted and the history is kept.'))post({action:'void',id:b.getAttribute('data-i')},reload)}})}
document.querySelectorAll('#f button[data-k]').forEach(function(b){b.onclick=function(){F=b.getAttribute('data-k');document.querySelectorAll('#f button[data-k]').forEach(function(x){x.classList.toggle('on',x===b)});rl()}});
$('q').oninput=function(){Q=this.value;rl()};$('all').onchange=function(){var v=this.checked;document.querySelectorAll('.ck').forEach(function(c){c.checked=v})};
$('pr').onclick=function(){var ids=[].slice.call(document.querySelectorAll('.ck:checked')).map(function(c){return c.value});if(!ids.length){msg('Tick the vouchers to print first.',false);return}window.open('?entryPoint=accountVouchers&print='+encodeURIComponent(ids.join(',')),'_blank')};rl();
/* receipt */
function agentVouchers(){var ag=$('a_g').value,name='';D.agents.forEach(function(a){if(a.id==ag)name=a.name});var l=D.vouchers.filter(function(v){return !ag||v.agent==name});$('a_v').innerHTML=opts(l,'', 'id',function(v){return v.name+(v.agent?' · '+v.agent:'')},'— NONE (ON ACCOUNT) —')}
$('a_g').innerHTML=opts(D.agents,'','id',function(a){return a.name},'— CHOOSE AGENT —');agentVouchers();$('a_g').onchange=function(){agentVouchers();aPv()};
function aPv(){var c=$('a_c').value,m=+$('a_m').value||0,cash=$('a_k').value=='Cash',ag='';D.agents.forEach(function(a){if(a.id==$('a_g').value)ag=a.name});
$('a_pv').innerHTML='<b>WHAT HAPPENS IN THE BOOKS</b><br><span class="dr">DEBIT</span> '+(cash?'1100 · CASH IN HAND':'1110 · BANK ACCOUNTS')+' &nbsp; '+c+' '+nf(m)+' <small>(money comes IN)</small><br><span class="cr">CREDIT</span> 1200 · RECEIVABLE'+(ag?' — '+esc(ag):'')+' &nbsp; '+c+' '+nf(m)+' <small>(the agent owes us LESS)</small>'+($('a_v').value?'<br><small>THE VOUCHER\'S PAID AMOUNT WILL GO UP.</small>':'')}
['a_k','a_c','a_m','a_g','a_v'].forEach(function(i){$(i).addEventListener('input',aPv)});aPv();
$('a_go').onclick=function(){post({action:'receipt',kind:$('a_k').value,date:$('a_d').value,agent:$('a_g').value,voucher:$('a_v').value,currency:$('a_c').value,amount:$('a_m').value,reference:$('a_r').value,note:$('a_n').value},reload)};
/* payment */
$('b_s').innerHTML=opts(D.suppliers,'','id',function(s){return s.name},'— CHOOSE SUPPLIER —');$('b_a').innerHTML=D.expense.map(function(c){var a=acc(c);return '<option value="'+c+'">'+a.code+' · '+a.name+'</option>'}).join('');
function bPv(){var c=$('b_c').value,m=+$('b_m').value||0,cash=$('b_k').value=='Cash',ex=$('b_t').value=='Expense',sn='';D.suppliers.forEach(function(s){if(s.id==$('b_s').value)sn=s.name});$('b_sw').style.display=ex?'none':'block';$('b_ew').style.display=ex?'block':'none';
var a=acc($('b_a').value);$('b_pv').innerHTML='<b>WHAT HAPPENS IN THE BOOKS</b><br><span class="dr">DEBIT</span> '+(ex?a.code+' · '+a.name+' <small>(expense goes UP)</small>':'2100 · PAYABLE'+(sn?' — '+esc(sn):'')+' <small>(we owe the supplier LESS)</small>')+' &nbsp; '+c+' '+nf(m)+'<br><span class="cr">CREDIT</span> '+(cash?'1100 · CASH IN HAND':'1110 · BANK ACCOUNTS')+' &nbsp; '+c+' '+nf(m)+' <small>(money goes OUT)</small>'}
['b_k','b_t','b_s','b_a','b_c','b_m'].forEach(function(i){$(i).addEventListener('input',bPv)});bPv();
$('b_go').onclick=function(){post({action:'payment',kind:$('b_k').value,to:$('b_t').value,date:$('b_d').value,supplier:$('b_s').value,account:$('b_a').value,currency:$('b_c').value,amount:$('b_m').value,reference:$('b_r').value,note:$('b_n').value},reload)};
/* journal */
var JA=D.accounts.filter(function(a){return ['1200','2100','2200','3000'].indexOf(a.code)<0});
function line(a,c,dr,cr,p){var tr=document.createElement('tr');tr.innerHTML='<td><select class="a">'+opts(JA,a,'code',function(x){return x.code+' · '+x.name},'— CHOOSE —')+'</select></td><td><select class="c"><option>PKR</option><option>SAR</option></select></td><td><input class="d" type="number" step="0.01" min="0"></td><td><input class="k" type="number" step="0.01" min="0"></td><td><input class="p" type="text" maxlength="100"></td><td><button class="x d" type="button">REMOVE</button></td>';
tr.querySelector('.c').value=c||'PKR';tr.querySelector('.d').value=dr||'';tr.querySelector('.k').value=cr||'';tr.querySelector('.p').value=p||'';tr.querySelector('.x').onclick=function(){tr.remove();jt()};tr.addEventListener('input',jt);$('j_l').appendChild(tr)}
function jt(){var t={};document.querySelectorAll('#j_l tr').forEach(function(r){var c=r.querySelector('.c').value;t[c]=(t[c]||0)+(+r.querySelector('.d').value||0)-(+r.querySelector('.k').value||0)});var o=[],ok=true,any=false;Object.keys(t).forEach(function(c){any=true;if(Math.abs(t[c])>0.004){ok=false;o.push(c+' OUT BY '+nf(Math.abs(t[c])))}});var e=$('j_t');e.className='tot '+(ok&&any?'ok':'er');e.textContent=!any?'':ok?'BALANCED — DEBITS EQUAL CREDITS':o.join(' · ')}
line();line();jt();$('j_add').onclick=function(){line();jt()};
$('j_go').onclick=function(){var ls=[];document.querySelectorAll('#j_l tr').forEach(function(r){ls.push({account:r.querySelector('.a').value,currency:r.querySelector('.c').value,debit:r.querySelector('.d').value,credit:r.querySelector('.k').value,party:r.querySelector('.p').value})});post({action:'journal',date:$('j_d').value,narration:$('j_n').value,lines:ls},reload)};
document.querySelectorAll('.tabs button').forEach(function(b){b.onclick=function(){document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on',x===b)});['r','a','b','j'].forEach(function(t){$('t'+t).style.display=t==b.getAttribute('data-t')?'block':'none'})}});
</script></body></html>
HTML;

        return str_replace('__DATA__', $data, $tpl);
    }
}
