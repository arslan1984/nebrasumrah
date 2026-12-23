import sys
which,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',which,a[:70].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKMOFA228' in s: print(which,': already'); sys.exit(0)
if which=='php':
    rep("'profit' => $this->profitOf($e),","'profit' => $this->profitOf($e), 'mofa' => $i === 1 ? $this->mofaMatches($e) : null,")
    rep("    /** HKBUY226","""    /** HKMOFA228: visa numbers the MOFA register holds for the passports of this UB (matched on passport number only) */
    private function mofaMatches(Entity $e): array
    {
        $out = [];
        $dd = $this->deptData($e);

        foreach ($this->paxOf($e) as $k => $p) {
            $pp = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) ($p['passport'] ?? '')));

            if (strlen($pp) < 5) {
                continue;
            }

            $m = $this->entityManager->getRDBRepository('CMofaEntry')->where(['passportNumber' => $pp, 'visaNumber!=' => [null, '']])->order('importedAt', 'DESC')->findOne();

            if (!$m) {
                continue;
            }

            $num = strtoupper(trim((string) $m->get('visaNumber')));
            $cur = $dd['visa']['pax'][$k] ?? [];
            $out[$k] = ['number' => $num, 'date' => (string) $m->get('visaIssueDate'), 'applied' => (($cur['status'] ?? '') === 'Issued' && ($cur['number'] ?? '') === $num)];
        }

        return $out;
    }

    /** HKBUY226""")
    rep("        } elseif ($i === 2 && $act === 'pax' && $k >= 0 && $k < $n) {","""        } elseif ($i === 1 && $act === 'mofa') {
            /* HKMOFA228: the visa officer accepts the MOFA register result (one passenger, or all with i = -1) */
            $mm = $this->mofaMatches($e);
            $did = [];

            foreach ($mm as $q => $m) {
                if ($m['applied'] || ($k >= 0 && $k !== $q)) {
                    continue;
                }

                $dd['visa']['pax'][$q] = ['status' => 'Issued', 'number' => $m['number'], 'reason' => '', 'mofa' => true];
                $did[] = ($q + 1) . ' ' . $m['number'];
            }

            if (!$did) {
                throw new BadRequest('There is nothing to accept from the MOFA register.');
            }

            $log = 'Visa taken from the MOFA register, passenger ' . implode(', ', $did);
        } elseif ($i === 2 && $act === 'pax' && $k >= 0 && $k < $n) {""")
if which=='dept':
    rep("""<td><input class="vn" value="' + e(v.number || '') + '" placeholder="Visa number"></td>""","""<td><input class="vn" value="' + e(v.number || '') + '" placeholder="Visa number">' + (function () { var m = (s.mofa || {})[k]; /* HKMOFA228 */ return m ? (m.applied ? '<div class="nt y">FROM MOFA ✓</div>' : '<div class="nt">MOFA register: <b>' + e(m.number) + '</b> ' + (m.date ? '(' + me.day(m.date) + ') ' : '') + '<button class="bt" data-a="mofa" data-mk="' + k + '">Accept</button></div>') : ''; })() + '</td>""")
    rep("""                h += '</tbody></table><p class="nt">The visa is applied outside the CRM (MOFA).""","""                var mo = s.mofa || {}, mopen = Object.keys(mo).filter(function (q) { return !mo[q].applied; }).length;
                h += '</tbody></table>' + (mopen ? '<div style="margin:8px 0"><span class="nt">' + mopen + ' passenger' + (mopen === 1 ? '' : 's') + ' found in the MOFA register (matched on passport number).</span> <button class="bt" data-a="mofa" data-mk="-1">Accept all</button></div>' : '') + '<p class="nt">The visa is applied outside the CRM (MOFA).""")
    rep("                else if (a === 'amend') {","                else if (a === 'mofa') { me.save({act: 'mofa', i: +$(this).attr('data-mk')}, 'Visa taken from the MOFA register.'); }\n                else if (a === 'amend') {")
open(p,'w').write(s); print(which,': patched')
