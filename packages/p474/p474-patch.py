#!/usr/bin/env python3
# p474 (HKUV474): no-login read-only UV page (secret link in the QR), passports as last 4 digits on it
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUV474' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'php':
    rep("use Espo\\Custom\\Classes\\HotelKurki\\Office\\Brand;\n", "use Espo\\Custom\\Classes\\HotelKurki\\Office\\Brand;\nuse Espo\\Custom\\Classes\\HotelKurki\\UvLink;\nuse Espo\\Core\\Utils\\Config;\n")
    rep("    public function __construct(private EntityManager $entityManager, private Acl $acl, private User $user) {}\n",
        r'''    public function __construct(private EntityManager $entityManager, private Acl $acl, private User $user, private Config $config) {}

    /* HKUV474: the public (no login) page of an approved booking shows passports as their last 4 digits only */
    private bool $hkPub = false;

    private function pp($v): string
    {
        $s = (string) $v;

        if (!$this->hkPub || $s === '') {
            return $s;
        }

        $c = preg_replace('/\s+/', '', $s);

        return strlen($c) > 4 ? '•••• ' . substr($c, -4) : $c;
    }

    /** HKUV474: called by the publicUv entry point after it has checked the key; read only */
    public function publicPage($voucher, string $uvNo, string $qrUrl): string
    {
        $this->hkPub = true;
        $stays = $this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucher->getId()])->order('checkIn')->find();

        return $this->render($voucher, iterator_to_array($stays), false, $uvNo, $qrUrl);
    }
''')
    rep("$qrUrl = 'https://' . (string) $request->getHeader('Host') . ($this->user->isPortal() ? '/portal/' : '/') . '#CPackageBooking/receipt/id=' . $bkc;",
        "$qrUrl = UvLink::url($this->config, (string) $request->getHeader('Host'), $bkc); /* HKUV474: the QR opens the no-login page */")
    rep("<td>' . $e($m['passport'] ?? '') . '</td><td><b>'", "<td>' . $e($this->pp($m['passport'] ?? '')) . '</td><td><b>'")
    rep("$gpass = $v->get('passportNo') ?: ($lead['passport'] ?? '');", "$gpass = $this->pp($v->get('passportNo') ?: ($lead['passport'] ?? ''));")
    rep("<html><head><meta charset=\"utf-8\"><link rel=\"icon\"", "<html><head><meta charset=\"utf-8\">' . ($this->hkPub ? '<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><meta name=\"referrer\" content=\"no-referrer\">' : '') . '<link rel=\"icon\"")
    rep("        return '<!doctype html><html><head>",
        r'''        $mob = '';

        if ($this->hkPub) {
            $mob = '<script>' . <<<'JS'
(function(){var pg=document.querySelector('.page');if(!pg)return;function sc(){if(window.matchMedia&&window.matchMedia('print').matches)return;var w=document.documentElement.clientWidth,s=Math.min(1,(w-8)/794);pg.style.transformOrigin='0 0';pg.style.transform=s<1?'scale('+s+')':'none';pg.style.margin=s<1?'4px':'12px auto';document.body.style.height=s<1?(1123*s+64)+'px':'';document.body.style.overflowX='hidden'}window.addEventListener('resize',sc);window.addEventListener('load',sc);window.addEventListener('beforeprint',function(){pg.style.transform='none';pg.style.margin='0';document.body.style.height=''});window.addEventListener('afterprint',sc);sc()})();
JS . '</script>';
        }

        return '<!doctype html><html><head>''')
    rep("if(e.matches)fit()})}})();</script></body></html>';", "if(e.matches)fit()})}})();</script>' . $mob . '</body></html>';")
elif mode == 'ctl':
    rep("    /** GET CPackageBooking/action/passportImage?id=&passport=",
        r'''    /** HKUV474: GET CPackageBooking/action/uvLink?id= : the no-login read-only link of an approved booking, for the QR of its voucher */
    public function getActionUvLink(Request $request, Response $response): array
    {
        $e = $this->pimgRead((string) $request->getQueryParam('id'));

        if ($e->get('stage') !== 'TV') {
            return ['url' => ''];
        }

        return ['url' => \Espo\Custom\Classes\HotelKurki\UvLink::url($this->config, (string) $request->getHeader('Host'), (string) $e->getId())];
    }

    /** GET CPackageBooking/action/passportImage?id=&passport=''')
elif mode == 'receipt':
    rep("$(this).html(Q.svg($(this).attr('data-qr'), 76)); }); }); } /* HKQR468 */",
        "$(this).html(Q.svg($(this).attr('data-qr'), 76)); }); }); } /* HKQR468 */\n            if ($r.find('[data-qr]').length && b.id) { Espo.Ajax.getRequest('CPackageBooking/action/uvLink', {id: b.id}).then(function (u) { if (u && u.url) { require(['custom:hk-qr'], function (Q) { $r.find('[data-qr]').each(function () { $(this).attr('data-qr', u.url).html(Q.svg(u.url, 76)); }); }); } }, function () {}); } /* HKUV474: the QR opens the no-login page */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
