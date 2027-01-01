#!/usr/bin/env python3
# p473 (HKUV473): the approved booking (UV) prints in the Travel Voucher format (one A4 page with instructions), headed "UV #" and the booking number
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUV473' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'php':
    rep("        $id = (string) $request->getQueryParam('id');\n",
        r'''        $id = (string) $request->getQueryParam('id');
        $uvNo = ''; $qrUrl = ''; /* HKUV473: ?bk=<booking id>&uv=1 prints the voucher of that booking in the same format, headed UV # and the booking number */
        $bkc = preg_replace('/[^A-Za-z0-9]/', '', (string) $request->getQueryParam('bk'));

        if ($id === '' && $bkc !== '') {
            $vv = $this->entityManager->getRDBRepository('CHotelVoucher')->where(['description*' => '%[PKG-BK:' . $bkc . ']%'])->findOne();

            if (!$vv) {
                throw new NotFound();
            }

            $id = (string) $vv->getId();

            if ($request->getQueryParam('uv') === '1' && ($bkE = $this->entityManager->getEntityById('CPackageBooking', $bkc))) {
                $uvNo = (string) $bkE->get('name');
                $qrUrl = 'https://' . (string) $request->getHeader('Host') . ($this->user->isPortal() ? '/portal/' : '/') . '#CPackageBooking/receipt/id=' . $bkc;
            }
        }
''')
    rep("$request->getQueryParam('rates') === '1' && !$this->user->isPortal()));", "$request->getQueryParam('rates') === '1' && !$this->user->isPortal(), $uvNo, $qrUrl));")
    rep("private function render($v, array $stays, bool $rates): string", "private function render($v, array $stays, bool $rates, string $uvNo = '', string $qrUrl = ''): string")
    rep("$qr = substr($qr, 0, 330);", "$qr = substr($qr, 0, 330);\n        if ($qrUrl !== '') { $qr = $qrUrl; } /* HKUV473: the QR of a UV opens the booking in the CRM */")
    rep("<div class=\"vn\"><div><small>TRAVEL VOUCHER</small><b>' . $e($v->get('name')) . '</b>", "<div class=\"vn\"><div><small>' . ($uvNo !== '' ? 'UV #' : 'TRAVEL VOUCHER') . '</small><b>' . $e($uvNo !== '' ? $uvNo : $v->get('name')) . '</b>")
    rep("<title>Voucher ' . $e($v->get('name')) . '</title>", "<title>Voucher ' . $e($uvNo !== '' ? $uvNo : $v->get('name')) . '</title>")
elif mode == 'list':
    rep("me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ if ($(this).attr('data-dl')) { me.autoPrint(); }",
        "if ($(this).attr('data-dl')) { window.open('?entryPoint=hotelVoucherPrint&bk=' + encodeURIComponent(id) + '&uv=1', '_blank'); return; } /* HKUV473: the voucher opens in the Travel Voucher format */\n                me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */")
elif mode == 'receipt':
    rep("return; } if (window.hkPrintCard) { window.hkPrintCard($r.find('.hk-rc')[0]); } else { window.print(); } });",
        "return; } if (b.stage === 'TV' && b.id) { window.open('?entryPoint=hotelVoucherPrint&bk=' + encodeURIComponent(b.id) + '&uv=1', '_blank'); return; } /* HKUV473 */ if (window.hkPrintCard) { window.hkPrintCard($r.find('.hk-rc')[0]); } else { window.print(); } });")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
