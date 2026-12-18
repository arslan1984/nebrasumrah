import sys, os
A = os.environ.get('APP')
def P(rel):
    return (A + '/' if A else sys.argv[1] + '/') + rel
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)

def patch(path, marker, pairs):
    s = rd(path)
    if marker in s:
        print('SKIP ' + os.path.basename(path)); return
    for a, b in pairs:
        if s.count(a) != 1:
            print('ANCHOR-MISSING in ' + os.path.basename(path) + ': ' + a[:80]); sys.exit(1)
        s = s.replace(a, b)
    wr(path, s); print('OK ' + os.path.basename(path))

# ------------------------------------------------------------------ PHP: prices
php = [
 ("        $prev = 'J';\n        $zi = [];", "        $prev = 'J';\n        $zi = [];\n        $xn = 0; /* HKP41: first hotel-to-hotel move is x, the second is y */"),
 ("$prev === 'J' ? '' : 'x'];", "$prev === 'J' ? '' : ($xn++ === 0 ? 'x' : 'y')];"),
 ("        foreach ($legs as [$key, $svc, $d, $must, $ok]) {",
  "        /* HKP41: a private vehicle carries the airport trip only; every extra move is priced by bus */\n"
  "        $isPriv = false;\n\n"
  "        foreach ($this->em->getRDBRepository('CTransportType')->find() as $t0) {\n"
  "            if (strcasecmp(trim((string) $t0->get('name')), $vehicle) === 0 && $t0->get('fullCharges')) {\n"
  "                $isPriv = true;\n            }\n        }\n\n"
  "        $busV = $isPriv ? $this->busName() : '';\n\n"
  "        foreach ($legs as [$key, $svc, $d, $must, $ok]) {"),
 ("            $date = date('Y-m-d', strtotime($arrive . ' +' . $d . ' days'));",
  "            $date = date('Y-m-d', strtotime($arrive . ' +' . $d . ' days'));\n            $vh = ($ok !== '' && $busV !== '') ? $busV : $vehicle;"),
 ("$this->quote->transportRate($rn, $vehicle, $date, self::AGENT, 1)", "$this->quote->transportRate($rn, $vh, $date, self::AGENT, 1)"),
 ("'vehicleType' => $vehicle, 'travelDate' => $date", "'vehicleType' => $vh, 'travelDate' => $date"),
 ("                for ($k = 0; $k < $n; $k++) {", "                for ($k = 0, $rep = ($r['vehicleType'] === $vehicle ? $n : 1); $k < $rep; $k++) {"),
 ("    /** Guests a vehicle carries", "    /** HKP41: the bus used for the extra moves of a private-vehicle trip: the first active shared-price type offered to customers */\n"
  "    private function busName(): string\n    {\n        $any = '';\n\n"
  "        foreach ($this->em->getRDBRepository('CTransportType')->find() as $t) {\n"
  "            $n = trim((string) $t->get('name'));\n\n"
  "            if ((string) $t->get('status') === 'Inactive' || $n === '' || $t->get('fullCharges')) {\n                continue;\n            }\n\n"
  "            if ($t->get('allowCustomer')) {\n                return $n;\n            }\n\n"
  "            $any = $any ?: $n;\n        }\n\n        return $any;\n    }\n\n    /** Guests a vehicle carries"),
 ("preg_replace('/[^xrmd]/'", "preg_replace('/[^xyrmd]/'"),
 ("'trShared' => $shared ? round((float) ($q['transportTotal'] ?? 0)) : 0,",
  "'trShared' => $shared ? $this->planPrice(array_values(array_filter($rows, fn ($r0) => $r0['vehicleType'] === $trName)), $a + $c + $i) : 0,"),
 ("foreach (['x', 'r', 'm', 'd'] as $o) {", "foreach (['x', 'y', 'r', 'm', 'd'] as $o) {"),
]
patch(P('custom/Espo/Custom/Classes/HotelKurki/Umrah/CustomRates.php'), 'HKP41', php)

# ------------------------------------------------------------------ JS: website screen
js = [
 # labels
 ("XL = {x: 'Makkah to Madinah transfer', r: 'Madinah hotel to Jeddah airport', m: 'Makkah Ziyarat', d: 'Madinah Ziyarat'};\n            if (segs[0].c === 'MD') { XL.x = 'Madinah to Makkah transfer'; XL.r = 'Last hotel to Jeddah airport'; }",
  "XL = {x: 'Makkah hotel to Madinah hotel', y: 'Madinah hotel to Makkah hotel', r: 'Madinah hotel to Jeddah airport', m: 'Makkah Ziyarat', d: 'Madinah Ziyarat'};\n"
  "            if (segs[0].c === 'MD') { XL.x = 'Madinah hotel to Makkah hotel'; XL.y = 'Makkah hotel to Madinah hotel'; }\n"
  "            XL.r = segs[segs.length - 1].c === 'MD' ? 'Madinah hotel to Jeddah airport' : 'Makkah hotel to Jeddah airport'; /* HKP41 */\n"
  "            var busV = vh.filter(function (v) { return !v.shared; })[0], privV = vh.filter(function (v) { return v.shared; }), csOn = !!C.cs && !(cur && cur.shared);\n"
  "            var csSum = busV && busV.ex ? ['x', 'y', 'r'].reduce(function (n, o) { return n + (+busV.ex[o] || 0); }, 0) : 0;"),
 # extras list (optional extra moves), greyed when Complete sector is chosen
 ("(zy ? ['m', 'd'] : ['x', 'r']).forEach(function (o) {\n                if (cur && cur.ex && cur.ex[o]) { var on = (C.tx || '').indexOf(o) >= 0; xl += '<div class=\"opt' + (on ? ' on' : '') + '\" data-ctx=\"' + o + '\">",
  "(zy ? ['m', 'd'] : ['x', 'y', 'r']).forEach(function (o) {\n                if (cur && cur.ex && cur.ex[o]) { var on = (C.tx || '').indexOf(o) >= 0 || (csOn && !zy), dis = csOn && !zy; xl += '<div class=\"opt' + (on ? ' on' : '') + (dis ? ' dis' : '') + '\"' + (dis ? '' : ' data-ctx=\"' + o + '\"') + '>"),
 ("<div class=\"t\"><b>' + XL[o] + '</b></div><div class=\"p\">+ PKR ' + fm(cur.ex[o]) + '</div></div>'; }\n            });",
  "<div class=\"t\"><b>' + XL[o] + '</b>' + (dis ? '<small style=\"display:block;color:#6b7b99\">Included in the complete sector</small>' : '') + '</div><div class=\"p\">' + (dis ? 'included' : '+ PKR ' + fm(cur.ex[o])) + '</div></div>'; }\n            });"),
 # bill: visa line / private vehicle line
 ("L('Visa &times; ' + np, 'PKR ' + fm(Q.visa + (cur ? cur.base : 0)), 'Includes the Jeddah airport to hotel bus');",
  "(cur && cur.shared ? L('Visa &times; ' + np, 'PKR ' + fm(Q.visa), 'Visa only for your nights') + L(esc(cur.name) + ' &times; ' + (cur.count || 1), 'PKR ' + fm(cur.base), 'Jeddah airport to hotel. One price for the whole vehicle') : L('Visa &times; ' + np, 'PKR ' + fm(Q.visa + (cur ? cur.base : 0)), 'Includes the Jeddah airport to hotel bus'));"),
 ("['x', 'r', 'm', 'd'].forEach(function (o) { if ((C.tx || '').indexOf(o) >= 0 && cur.ex && cur.ex[o]) { bl += L(XL[o]",
  "['x', 'y', 'r', 'm', 'd'].forEach(function (o) { if ((C.tx || '').indexOf(o) >= 0 && cur.ex && cur.ex[o]) { bl += L(XL[o]"),
 # card: how do you travel + extras heading
 ("(zy ? '' : '<button type=\"button\" class=\"bkbtn\" style=\"width:auto;padding:9px 20px;margin-top:12px\" data-cstep=\"zy\">Next: Ziyarat &rarr;</button>')",
  "(zy ? '' : '<button type=\"button\" class=\"bkbtn\" style=\"width:auto;padding:9px 20px;margin-top:12px\" data-cstep=\"zy\">Next: Ziyarat &rarr;</button>')"),
 ("'<div class=\"bkc\"><h3>' + (zy ? 'Add ziyarat tours (optional)' : 'Transfers (optional)') + '</h3><div class=\"bksub\">' + (zy ? 'Guided visits to the holy places. Tick the ones you want.' : 'Your Jeddah airport to hotel bus is already included in the visa price. Add your other moves here.') + '</div>' + (xl || '<div class=\"nt\">Nothing to add here for your trip.</div>') +",
  "'<div class=\"bkc\"><h3>' + (zy ? 'Add ziyarat tours (optional)' : 'Transfers') + '</h3><div class=\"bksub\">' + (zy ? 'Guided visits to the holy places. Tick the ones you want.' : 'Choose how your group travels from Jeddah airport. A private vehicle is one price for the whole vehicle, not per person.') + '</div>' +\n"
  "                (zy || !busV ? '' : '<div class=\"trm' + (!csOn && !(cur && cur.shared) ? ' on' : '') + '\" data-cmode=\"std\"><div class=\"rd\"></div><div><b>Standard bus</b><small>Jeddah airport to your hotel, shared bus. Already included in your visa line</small></div><div class=\"pp\">PKR ' + fm(busV.base) + '<small><br>' + np + ' guest' + (np === 1 ? '' : 's') + '</small></div></div>' +\n"
  "                    (csSum > 0 ? '<div class=\"trm' + (csOn ? ' on' : '') + '\" data-cmode=\"cs\"><div class=\"rd\"></div><div><b>Complete sector by bus</b><small>Every move of your trip by bus: airport, hotel to hotel, and back to the airport</small></div><div class=\"pp\">PKR ' + fm(busV.base + csSum) + '<small><br>' + np + ' guest' + (np === 1 ? '' : 's') + '</small></div></div>' : '') +\n"
  "                    privV.map(function (v) { return '<div class=\"trm' + (cur && cur.name === v.name && cur.shared ? ' on' : '') + '\" data-cmode=\"v:' + esc(v.name) + '\"><div class=\"rd\"></div><div><b>Private ' + esc(String(v.name).replace(/\\s*\\(.*\\)\\s*$/, '').toLowerCase().replace(/(^|\\s)\\S/g, function (m) { return m.toUpperCase(); })) + '</b><small>Jeddah airport to your hotel. ' + (v.count > 1 ? v.count + ' vehicles for your group' : 'One vehicle, one price for the whole vehicle') + '</small></div><div class=\"pp\">PKR ' + fm(v.base) + '<small><br>' + (v.count > 1 ? 'for ' + v.count + ' vehicles' : 'per vehicle') + '</small></div></div>'; }).join('')) +\n"
  "                (zy || !xl ? '' : '<div class=\"hd2\">OPTIONAL EXTRA MOVES (BY BUS)</div>') + (xl || '<div class=\"nt\">Nothing to add here for your trip.</div>') +"),
 # click handler
 ("            if ((b = t.closest('[data-ctr]'))) { S.cu.tr = b.getAttribute('data-ctr') || ''; drawCustom(true); return; }",
  "            if ((b = t.closest('[data-cmode]'))) { /* HKP41 */\n"
  "                var md = b.getAttribute('data-cmode'), Cu = S.cu, Qm = cuQLive(), vl = (Qm && Qm.vehicles) || [], bus0 = vl.filter(function (v) { return !v.shared; })[0], was = !!Cu.cs, tx0 = Cu.tx || '';\n"
  "                if (was) { tx0 = tx0.replace(/[xyr]/g, ''); }\n"
  "                if (md === 'std') { Cu.cs = 0; Cu.tr = bus0 ? bus0.name : ''; Cu.tx = tx0; }\n"
  "                else if (md === 'cs') { Cu.cs = 1; Cu.tr = bus0 ? bus0.name : ''; Cu.tx = tx0.replace(/[xyr]/g, '') + 'xyr'; }\n"
  "                else { Cu.cs = 0; Cu.tr = md.slice(2); Cu.tx = tx0; }\n"
  "                drawCustom(true); return;\n            }\n"
  "            if ((b = t.closest('[data-ctr]'))) { S.cu.tr = b.getAttribute('data-ctr') || ''; drawCustom(true); return; }"),
 # instant price adjust knows y
 ("var sum = function (t) { var n = 0; ['x', 'r', 'm', 'd'].forEach(function (o) {", "var sum = function (t) { var n = 0; ['x', 'y', 'r', 'm', 'd'].forEach(function (o) {"),
 # css
 ("#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;",
  "#hk-bov .trm{display:flex;align-items:center;gap:12px;border:2px solid #efe3c3;border-radius:12px;padding:11px 14px;margin-bottom:9px;background:#fff;cursor:pointer}#hk-bov .trm.on{border-color:#0b2a5b;background:#f7f9ff}#hk-bov .trm .rd{width:20px;height:20px;border-radius:50%;border:2px solid #c9a227;flex:none}#hk-bov .trm.on .rd{background:#0b2a5b;box-shadow:inset 0 0 0 4px #fff}#hk-bov .trm b{font-size:14px}#hk-bov .trm small{display:block;color:#6b7b99;font-size:12px;margin-top:2px;font-weight:400}#hk-bov .trm .pp{margin-left:auto;text-align:right;font-weight:800;white-space:nowrap}#hk-bov .hd2{font-size:11px;letter-spacing:.07em;color:#7a5a12;font-weight:800;margin:12px 0 8px}#hk-bov .opt.dis{opacity:.6;cursor:default}/* HKP41 */#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;"),
]
patch(P('client/custom/src/hk-login2.js'), 'HKP41', js)
