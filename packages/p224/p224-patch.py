import sys
which,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    if s.count(a)!=cnt: print('STOP anchor',which,a[:70].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKTRANS224' in s: print(which,': already'); sys.exit(0)
if which=='php':
    helpers=open(sys.argv[3]).read(); act=open(sys.argv[4]).read()
    rep("    /** POST CPackageBooking/action/deptSave {id, line, act, ...}", helpers+"    /** POST CPackageBooking/action/deptSave {id, line, act, ...}")
    rep("""            foreach (['arr' => 'Arrival transport', 'dep' => 'Departure transport'] as $k => $t) {
                if (trim((string) ($dd['transport'][$k] ?? '')) === '') {
                    $m[] = $t . ' not assigned';
                }
            }""","""            $legs = $this->transportLegs($e); /* HKTRANS224 */

            foreach (['arr' => 'Arrival transport', 'dep' => 'Departure transport'] as $k => $t) {
                if (!$this->transportOk($legs[$k], $dd, $k)) {
                    $m[] = $t . ($legs[$k]['sent'] ? ' is waiting for a vehicle on the Transport Board' : ' is not sent to the Transport Board');
                }
            }

            if ($legs['ex']['sent'] && !$this->transportOk($legs['ex'], $dd, 'ex')) {
                $m[] = 'Extra transport is waiting for a vehicle on the Transport Board';
            }""")
    rep("'depts' => $this->depts($e), 'names' => self::DEPTS, 'mine' => $this->myLines(),","'depts' => $this->depts($e), 'names' => self::DEPTS, 'mine' => $this->myLines(), 'tlegs' => $i === 5 ? $this->transportLegs($e) : null,")
    rep("""        } else {
            throw new BadRequest('Nothing to save for this line.');""",act+"""        } else {
            throw new BadRequest('Nothing to save for this line.');""")
    # agent track page: leg progress
    rep("""$t = $sv(5);
        $steps[] = ['key' => 'transport', 'name' => 'Transport', 'st' => $t, 'text' => $t === 'done' ? 'Transport assigned' : ($t === 'prog' ? 'Being assigned' : 'Assigned before departure')];""","""$t = $sv(5);
        $tl = $this->transportLegs($e);
        $ta = count(array_filter([$tl['arr'], $tl['dep']], fn($x) => $x['sent'] && in_array($x['status'], ['ASSIGNED', 'DONE'], true)));
        $tsent = $tl['arr']['sent'] || $tl['dep']['sent'];
        $steps[] = ['key' => 'transport', 'name' => 'Transport', 'st' => $t === 'wait' && $tsent ? 'prog' : $t, 'text' => $t === 'done' ? 'Transport assigned' : ($tsent ? $ta . ' of 2 transfers assigned' : ($t === 'prog' ? 'Being assigned' : 'Assigned before departure'))];""")
if which=='js':
    # Transport panel on the UB screen
    i=s.find("            } else if (i === 5) {"); j=s.find("            } else {", i)
    if i<0 or j<0: print('STOP transport block'); sys.exit(1)
    new = open(sys.argv[3]).read()
    s=s[:i]+new+s[j:]
    rep("                else if (a === 'trans') {","""                else if (a === 'tsend') { me.tsend($(this).attr('data-k'), $r); }
                else if (a === 'trans') {""")
    rep("        draw: function () {","""        /* HKTRANS224 */
        tdate: function (v) { var m = /^(\\d{2})-(\\d{2})-(\\d{4})$/.exec(String(v || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; },
        tsend: function (k, $r) {
            var me = this, $b = $r.find('[data-leg="' + k + '"]');
            Espo.Ajax.postRequest('CPackageBooking/action/deptSave', {id: me.bid, line: me.line, act: 'tsend', key: k, route: $b.find('.tr').val(), date: me.tdate($b.find('.td').val()), time: $b.find('.tt').val(), flight: $b.find('.tf').val()}).then(function () { Espo.Ui.success('Sent to the Transport Board.'); me.load(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not send.'); });
        },

        draw: function () {""")
    rep("            $r.on('click', '[data-a]', function () {","""            $r.find('.td').on('input', function () { var v = this.value.replace(/\\D/g, '').slice(0, 8); this.value = v.length > 4 ? v.slice(0, 2) + '-' + v.slice(2, 4) + '-' + v.slice(4) : v.length > 2 ? v.slice(0, 2) + '-' + v.slice(2) : v; });
            $r.find('.tt').on('input', function () { var v = this.value.replace(/\\D/g, '').slice(0, 4); this.value = v.length > 2 ? v.slice(0, 2) + ':' + v.slice(2) : v; });
            $r.on('click', '[data-a]', function () {""")
if which=='js':
    rep("        afterRender: function () { this.css(); this.load(); },","""        afterRender: function () {
            var me = this;
            this.css(); this.load();
            if (this.line === 5) { /* HKTRANS224: follow the Transport Board without a refresh, but never while someone is typing */
                this.tmr = setInterval(function () { if (!$('.hk-dpw').length) { clearInterval(me.tmr); return; } if (!$('.hk-dpw input:focus, .hk-dpw select:focus').length) { me.load(); } }, 20000);
            }
        },""")
open(p,'w').write(s); print(which,': patched')
