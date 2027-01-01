#!/usr/bin/env python3
# p462 (HKPH462): agent "Passport Photos" button on Bookings rows + "Send Correction" button on the main row of a rejected group booking
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKPH462' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'php':
    rep("        $e = $this->mine((string) ($d->id ?? ''));\n        $k = $this->pimgKey((string) ($d->passport ?? ''));\n        $m = [];",
        "        $e = $this->mine((string) ($d->id ?? ''));\n        $k = $this->pimgKey((string) ($d->passport ?? ''));\n        $m = [];\n\n        /* HKPH462: the agent can change a photo until the booking is final */\n        if ($this->user->isPortal() && ($e->get('stage') === 'TV' || $e->get('flowStatus') === 'Confirmed for Travel' || $e->get('status') === 'Cancelled')) {\n            throw new BadRequest('This booking is final. Ask Nebras to change the photo.');\n        }")
    rep("    /** GET CPackageBooking/action/passportImage?id=&passport=", r'''    /** HKPH462: GET CPackageBooking/action/passportList?id= : the passengers of the booking and whether a photo is kept for each */
    public function getActionPassportList(Request $request, Response $response): array
    {
        $e = $this->mine((string) $request->getQueryParam('id'));
        $ps = json_decode((string) $e->get('passengers'), true);
        $out = [];

        foreach (is_array($ps) ? $ps : [] as $p) {
            $no = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) ($p['passport'] ?? '')));

            if ($no === '' || strlen($no) > 20) {
                continue;
            }

            $nm = trim((string) ($p['givenName'] ?? '') . ' ' . (string) ($p['surname'] ?? ''));
            $out[] = ['passport' => $no, 'name' => $nm !== '' ? strtoupper($nm) : strtoupper((string) ($p['name'] ?? '')), 'has' => is_file($this->pimgDir((string) $e->getId()) . '/' . $no . '.img')];
        }

        return ['list' => $out, 'final' => ($e->get('stage') === 'TV' || $e->get('flowStatus') === 'Confirmed for Travel')];
    }

    /** GET CPackageBooking/action/passportImage?id=&passport=''')
elif mode == 'list':
    rep("if (k === 'res' && !b.tba && b.tbaLineOf) { vb += '<span class=\"ib\" title=\"Price Hold\"",
        "if (k === 'bk' && b.stage === 'UB' && c !== 'approved' && c !== 'cancelled' && !b.tba && (function () { var u9 = me.getUser && me.getUser(); return !!(u9 && ((u9.isPortal && u9.isPortal()) || (u9.isAdmin && u9.isAdmin()))); }())) { vb += '<button type=\"button\" class=\"ib rl\" data-a=\"photo\" title=\"Passport Photos\"><i class=\"fas fa-camera\"></i></button>'; } /* HKPH462 */\n                if (k === 'res' && !b.tba && b.tbaLineOf) { vb += '<span class=\"ib\" title=\"Price Hold\"")
    rep("pdate2(first), '']; acc.push(",
        "pdate2(first), (por3 && cc.rejected ? '<button type=\"button\" class=\"ib rl\" data-cx=\"' + e(ks.filter(function (x) { return cls.bk(x) === 'rejected'; })[0].id) + '\" title=\"Send Correction\" style=\"width:auto;padding:0 10px;font-size:11px;white-space:nowrap\"><i class=\"fas fa-edit\"></i> Send Correction</button>' : '')]; acc.push(")
    rep("} else if (a === 'cancel') {", "} else if (a === 'photo') { me.photos(id, b0); } else if (a === 'cancel') {")
    rep("this.$el.find('[data-a]').on('click', function () { /* HKAC347 */",
        "this.$el.find('[data-cx]').on('click', function (ev) { ev.stopPropagation(); window.location.hash = '#CPackageBooking/confirm/id=' + $(this).attr('data-cx'); }); /* HKPH462 */\n            this.$el.find('[data-a]').on('click', function () { /* HKAC347 */")
    rep("        /* HKPV352: the invoice, the confirm form and the booking form open in a pop-up; the list stays behind */", r'''        /* HKPH462: the agent adds or replaces the passport photos of a booking, saved at once, the status does not change */
        photos: function (id, b0) {
            var me = this, E = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
            var squeeze = function (u) { return new Promise(function (res) { var im = new Image(); im.onload = function () { var w = im.naturalWidth, h = im.naturalHeight, sc = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); try { res(c.toDataURL('image/jpeg', 0.8)); } catch (x) { res(''); } }; im.onerror = function () { res(''); }; im.src = u; }); };
            require(['custom:hk-pax3'], function (X) {
                X.css();
                Espo.Ajax.getRequest('CPackageBooking/action/passportList', {id: id}).then(function (r) {
                    var ls = r.list || [], n0 = ls.filter(function (p) { return p.has; }).length;
                    var rows = ls.map(function (p) { return '<tr data-p="' + E(p.passport) + '" style="border-bottom:1px solid #f1ead6"><td style="padding:7px 8px">' + E(p.name) + '</td><td>' + E(p.passport) + '</td><td class="ps" style="color:' + (p.has ? '#166534' : '#b45309') + '">' + (p.has ? 'Added' : 'Not added') + '</td><td style="text-align:right"><button type="button" class="hkp-b" style="padding:4px 14px" data-up>' + (p.has ? 'Replace' : 'Add Photo') + '</button><input type="file" accept="image/*" style="display:none"></td></tr>'; }).join('');
                    X.modal('<h3>Passport Photos</h3><div style="font-size:13px;margin-bottom:8px;text-align:left">UB# ' + E(b0.name) + ' &middot; <b class="pc">' + n0 + '</b> of ' + ls.length + ' added</div>' + (ls.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left">' + rows + '</table>' : '<p>Add the passport numbers of the passengers first.</p>') + '<div class="hkp-act"><button class="hkp-b" data-ok>OK</button></div>', function ($o, close) {
                        $o.find('[data-ok]').on('click', function () { close(); });
                        $o.find('[data-up]').on('click', function () { $(this).next('input').click(); });
                        $o.find('input[type=file]').on('change', function () {
                            var f = this.files && this.files[0], $tr = $(this).closest('tr'), pp = $tr.attr('data-p'); if (!f) { return; }
                            $tr.find('.ps').css('color', '#64748b').text('Saving...');
                            var u = URL.createObjectURL(f);
                            squeeze(u).then(function (d) { URL.revokeObjectURL(u); if (!d) { $tr.find('.ps').css('color', '#b45309').text('Not a picture'); return; }
                                Espo.Ajax.postRequest('CPackageBooking/action/savePassportImage', {id: id, passport: pp, data: d}).then(function () {
                                    $tr.find('.ps').css('color', '#166534').text('Saved'); $tr.find('[data-up]').text('Replace');
                                    $o.find('.pc').text($o.find('.ps').filter(function () { return /^(Added|Saved)$/.test($(this).text()); }).length); Espo.Ui.success('Saved.');
                                }, function (x) { if (x) { x.errorIsHandled = true; } var m = x && x.getResponseHeader ? x.getResponseHeader('X-Status-Reason') : ''; $tr.find('.ps').css('color', '#b45309').text(m || 'Could not save'); });
                            });
                        });
                    });
                }, function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error('The passports could not be loaded.'); });
            });
        },
        /* HKPV352: the invoice, the confirm form and the booking form open in a pop-up; the list stays behind */''')
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
