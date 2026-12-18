import sys
import os
if len(sys.argv)>2:
    Q, P = sys.argv[1], sys.argv[2]
else:
    A = os.environ['APP']
    Q = A+'/custom/Espo/Custom/Classes/HotelKurki/Accounting/Quote.php'
    P = A+'/client/custom/src/views/c-hotel-voucher/panels/price-breakdown.js'
def patch(path, pairs, marker):
    s = open(path, encoding='utf-8').read()
    if marker in s:
        print('SKIP', path); return
    for a, b in pairs:
        if s.count(a) != 1:
            print('ANCHOR-MISSING', path, a[:50]); sys.exit(1)
        s = s.replace(a, b)
    open(path, 'w', encoding='utf-8').write(s); print('OK', path)

PHP = r'''        /* HKP22 voucher made from an Umrah package booking: price it from the package */
        $pk = $this->entityManager->getRDBRepository('CPackageBooking')->where(['voucherNo' => (string) $v->get('name'), 'status' => 'Confirmed'])->findOne();

        if ($pk) {
            $pkg = $pk->get('packageId') ? $this->entityManager->getEntityById('CPackage', (string) $pk->get('packageId')) : null;
            $pax = json_decode((string) $pk->get('passengers'), true) ?: [];
            $cnt = []; $sumP = []; $tk = [];

            foreach ($pax as $p) {
                $t = ucfirst(strtolower((string) ($p['type'] ?? 'Adult')));
                $cnt[$t] = ($cnt[$t] ?? 0) + 1;
                $sumP[$t] = ($sumP[$t] ?? 0) + (float) ($p['pkr'] ?? $p['price'] ?? 0);
            }

            $out['visa'] = []; $out['hotel'] = []; $out['transport'] = []; $out['other'] = []; $out['flight'] = [];
            $any = false;

            foreach ($cnt as $t => $n) {
                $tp = $pkg ? (float) $pkg->get(strtolower($t) . 'Ticket') : 0.0;
                $tp = $this->accounts->convert($tp, 'PKR', $sell);
                $all = $this->accounts->convert($sumP[$t], 'PKR', $sell);

                if ($tp > 0) {
                    $any = true;
                    $out['flight'][] = $this->line('Flight ticket — ' . $t, $n . ' × ' . $this->money($tp) . ' ' . $sell, $tp * $n);
                }

                $rest = $all - $tp * $n;

                if ($rest != 0.0) {
                    $out['other'][] = $this->line('Umrah package — ' . $t . ($tp > 0 ? ' (visa, hotel, transport)' : ''), $n . ' × ' . $this->money($rest / $n) . ' ' . $sell, $rest);
                }
            }

            $fl = [];

            foreach (['outbound', 'inbound'] as $dir) {
                foreach (json_decode((string) ($pkg ? $pkg->get($dir) : ''), true) ?: [] as $f) {
                    $fl[] = trim(($f['flightCode'] ?? '') . ($f['flightNo'] ?? '')) . ' ' . ($f['depCode'] ?? '') . '-' . ($f['destCode'] ?? '') . ' ' . ($f['depDate'] ?? '') . ' ' . ($f['depTime'] ?? '');
                }
            }

            if (!$any) {
                array_unshift($out['flight'], $this->line('Flight — ' . ($pkg ? (string) $pkg->get('airlineName') : ''), 'Included in the package price', 0, false, 'No separate ticket price on this package'));
            }

            if ($fl) {
                $out['flight'][0]['detail'] = trim(($out['flight'][0]['detail'] ? $out['flight'][0]['detail'] . ' · ' : '') . implode(' · ', $fl));
            }

            $out['fromPackage'] = (string) $pk->get('name');
        }

'''
patch(Q, [
 ("        $out = $this->totals($out);\n        $out['paid'] = round((float) $v->get('amountPaid'), 2);",
  PHP + "        $out = $this->totals($out);\n        $out['paid'] = round((float) $v->get('amountPaid'), 2);"),
 ("        foreach (['visa', 'hotel', 'transport', 'other'] as $g) {\n            foreach ($q[$g] as &$l) {",
  "        foreach (['visa', 'hotel', 'transport', 'other', 'flight'] as $g) {\n            if (empty($q[$g])) {\n                continue;\n            }\n\n            foreach ($q[$g] as &$l) {"),
 ("        foreach (['visa', 'hotel', 'transport', 'other'] as $g) {\n            $out[$g . 'Total'] = round(array_sum(array_column($out[$g], 'amount')), 2);",
  "        foreach (['visa', 'hotel', 'transport', 'other', 'flight'] as $g) {\n            $out[$g . 'Total'] = round(array_sum(array_column($out[$g] ?? [], 'amount')), 2);"),
 ("array_merge($out['visa'], $out['hotel'], $out['transport'], $out['other'])", "array_merge($out['visa'], $out['hotel'], $out['transport'], $out['other'], $out['flight'] ?? [])"),
], 'HKP22')

patch(P, [
 ("this.group('Visa', 'fa-passport'", "(q.fromPackage ? '<div class=\"pb-e\" style=\"margin-bottom:6px;color:#0a2c55;font-weight:700\">FROM PACKAGE ' + esc(q.fromPackage) + '</div>' : '') + ((q.flight || []).length ? this.group('Flight', 'fa-plane', '#0a6a99', q.flight, '') : '') +\n                this.group('Visa', 'fa-passport'"),
], 'FROM PACKAGE')
