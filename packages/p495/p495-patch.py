#!/usr/bin/env python3
# p495 (HKUS495): PublicUv shows the same UV document as the CRM (UvPage), from the booking's own status, instead of the Travel Voucher layout
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKUS495' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("""        $v = $this->em->getRDBRepository('CHotelVoucher')->where(['description*' => '%[PKG-BK:' . $bk . ']%'])->findOne();

        if (!$v) {
            $this->msg($response, $no);

            return;
        }

""", "")
rep("""        $html = $this->factory->create(HotelVoucherPrint::class)->publicPage($v, (string) $b->get('name'), UvLink::url($this->config, $host, $bk));
""", """        try { /* HKUS495: the same UV document as the CRM, built from the booking itself */
            $html = \\Espo\\Custom\\Classes\\HotelKurki\\UvPage::html($this->em, $this->config, $b, UvLink::url($this->config, $host, $bk));
        } catch (\\Throwable $x) {
            $this->msg($response, $no);

            return;
        }
""")
open(p, 'w', encoding='utf-8').write(s); print('patched')
