#!/usr/bin/env python3
# p461 (HKPI461): passport photos are kept for the office. usage: p461-patch.py php|conf|dept <file>
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKPI461' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'php':
    rep("    /** HKFLOW154: POST CPackageBooking/action/saveDetails {id, passengers}", r'''    /* HKPI461: passport photos kept for the office to verify: data/hk-passports/<booking id>/<passport no>.img */
    private function pimgDir(string $id): string
    {
        return dirname(__DIR__, 4) . '/data/hk-passports/' . preg_replace('/[^A-Za-z0-9]/', '', $id);
    }

    private function pimgKey(string $p): string
    {
        $k = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $p));

        if ($k === '' || strlen($k) > 20) {
            throw new BadRequest('Passport number missing.');
        }

        return $k;
    }

    /** the agent side (own booking) or the Nebras team of the booking's office may look at the photos */
    private function pimgRead(string $id): Entity
    {
        if ($this->user->isPortal()) {
            return $this->mine($id);
        }

        $e = null;

        if ($id !== '') {
            if ($this->user->isAdmin()) {
                $e = $this->entityManager->getEntityById('CPackageBooking', $id);
            } else {
                $q = $this->scopedUbs()->where(['id' => $id])->build();
                $e = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->findOne();
            }
        }

        if (!$e) {
            throw new NotFound('Booking not found.');
        }

        return $e;
    }

    /** POST CPackageBooking/action/savePassportImage {id, passport, data}: data is a jpeg / png data URL */
    public function postActionSavePassportImage(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $k = $this->pimgKey((string) ($d->passport ?? ''));
        $m = [];

        if (!preg_match('#^data:image/(jpeg|png);base64,(.+)$#s', (string) ($d->data ?? ''), $m)) {
            throw new BadRequest('This is not a picture.');
        }

        $bin = base64_decode($m[2], true);

        if ($bin === false || strlen($bin) < 200 || strlen($bin) > 3000000 || @getimagesizefromstring($bin) === false) {
            throw new BadRequest('The picture is damaged or too large.');
        }

        $dir = $this->pimgDir((string) $e->getId());

        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new BadRequest('The picture could not be saved.');
        }

        if (@file_put_contents($dir . '/' . $k . '.img', $bin) === false) {
            throw new BadRequest('The picture could not be saved.');
        }

        return ['ok' => true];
    }

    /** GET CPackageBooking/action/passportImage?id=&passport= : {data: data URL} or {data: ''} when none was kept */
    public function getActionPassportImage(Request $request, Response $response): array
    {
        $e = $this->pimgRead((string) $request->getQueryParam('id'));
        $k = $this->pimgKey((string) $request->getQueryParam('passport'));
        $f = $this->pimgDir((string) $e->getId()) . '/' . $k . '.img';

        if (!is_file($f)) {
            return ['data' => ''];
        }

        $bin = (string) file_get_contents($f);
        $i = @getimagesizefromstring($bin);

        return ['data' => 'data:' . (($i && !empty($i['mime'])) ? $i['mime'] : 'image/jpeg') . ';base64,' . base64_encode($bin)];
    }

    /** HKFLOW154: POST CPackageBooking/action/saveDetails {id, passengers}''')
elif mode == 'conf':
    rep("        post: function (action, ok) {\n            Espo.Ui.notify('Saving...');",
        r'''        compress: function (u) { /* HKPI461 */ return new Promise(function (res) { var im = new Image(); im.onload = function () { var w = im.naturalWidth, h = im.naturalHeight, sc = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); try { res(c.toDataURL('image/jpeg', 0.8)); } catch (x) { res(''); } }; im.onerror = function () { res(''); }; im.src = u; }); },

        sendImgs: function () { /* HKPI461: the passport photos go to the server so the office can verify them */
            var self = this, todo = this.pax.filter(function (p) { return p && p.passport && p.img && /^blob:/.test(p.img) && p.imgSent !== p.img; }), bad = 0;
            return todo.reduce(function (chain, p) { return chain.then(function () { return self.compress(p.img).then(function (d) { if (!d) { bad++; return; } return Espo.Ajax.postRequest('CPackageBooking/action/savePassportImage', {id: self.bid, passport: p.passport, data: d}).then(function () { p.imgSent = p.img; }, function (x) { if (x) { x.errorIsHandled = true; } bad++; }); }); }); }, Promise.resolve()).then(function () { if (bad) { Espo.Ui.warning(bad + ' passport photo(s) could not be saved. Add them again and save.'); } });
        },

        post: function (action, ok) {
            var self0 = this; /* HKPI461 */
            Espo.Ui.notify('Saving...');''')
    rep("Espo.Ui.notify(false); ok(b);", "Espo.Ui.notify(false); self0.sendImgs().then(function () { ok(b); });")
elif mode == 'dept':
    rep("<th>6 months at departure</th><th>Verified</th>", "<th>6 months at departure</th><th>Passport image</th><th>Verified</th>")
    rep("(short ? 'No' : 'Yes') + '</td><td><button class=\"bt ' + (ok", "(short ? 'No' : 'Yes') + '</td><td class=\"pi\" data-pp=\"' + e(p.passport || '') + '\"><span class=\"nt\">Loading...</span></td><td><button class=\"bt ' + (ok")
    rep("        draw: function () {\n            var me = this, s = this.s,", r'''        pimgs: function ($r) { /* HKPI461: the passport photo of each passenger, opened big in front */
            var me = this;
            $r.find('td.pi').each(function () {
                var $c = $(this), pp = String($c.attr('data-pp') || '');
                if (!pp) { $c.html('<span class="nt">No image</span>'); return; }
                Espo.Ajax.getRequest('CPackageBooking/action/passportImage', {id: me.bid, passport: pp}).then(function (r) {
                    if (r && r.data) { $c.html('<img src="' + r.data + '" style="height:38px;width:56px;object-fit:cover;border:1px solid #c9a646;border-radius:4px;cursor:zoom-in;vertical-align:middle"> <a href="javascript:" style="font-size:12px;margin-left:6px">View</a>'); $c.find('img,a').on('click', function () { me.pzoom(r.data); }); } else { $c.html('<span class="nt" style="color:#b45309">No image</span>'); }
                }).catch(function (x) { if (x) { x.errorIsHandled = true; } $c.html('<span class="nt">No image</span>'); });
            });
        },

        pzoom: function (u) {
            $('#hk-pz').remove(); $('body').append('<div id="hk-pz" style="position:fixed;inset:0;z-index:100500;background:rgba(11,42,91,.55);display:flex;align-items:center;justify-content:center;padding:20px"><div style="background:#fff;border-top:5px solid #d9b25f;border-radius:16px;padding:14px;max-width:92vw;max-height:92vh;box-shadow:0 12px 40px rgba(0,0,0,.35);text-align:right"><img src="' + u + '" style="display:block;max-width:86vw;max-height:78vh;object-fit:contain"><button class="bt" style="margin-top:10px">OK</button></div></div>');
            $('#hk-pz').on('click', function (ev) { if (ev.target === this || $(ev.target).is('button')) { $(this).remove(); } });
        },

        draw: function () {
            var me = this, s = this.s,''')
    rep("var $r = this.$el.find('.hk-dpw').html(h + '</div>');", "var $r = this.$el.find('.hk-dpw').html(h + '</div>'); this.pimgs($r); /* HKPI461 */")
else:
    print('bad mode'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
