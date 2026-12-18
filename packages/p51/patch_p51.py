import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/views/c-rate-card/list.js'
s=open(f,encoding='utf-8').read()
if 'HKX51' in s:
    print('already'); sys.exit(0)
i=s.find('        /* HKR50 - SAR exchange rate with effective dates (cards) */')
j=s.find("        bind() {\n            const root = this.$el.find('.hr-pg');\n")
if i<0 or j<0 or j<i:
    print('ANCHOR-MISSING'); sys.exit(2)
new = """        /* HKX51 - small SAR rate link; the full screen is Price Lists > Exchange Rate */
        sarMount() {
            const root = this.$el.find('.hr-pg'), head = root.find('.hr-head').first();

            if (!head.length) { return; }

            root.find('.hx-sar').remove();

            const box = $('<div class="hx-sar" style="margin:4px 0 12px"></div>').insertAfter(head);
            const paint = () => {
                const d = this.sar || {}, nx = d.next;
                const txt = 'SAR → PKR <b style="font-size:14px">' + (d.current ? Number(d.current).toFixed(2) : '—') + '</b>' + (nx ? ' <span style="color:#7a5a12">· NEXT ' + Number(nx.rate).toFixed(2) + ' ON ' + long(nx.from) + '</span>' : '') + ' · <u>VIEW EXCHANGE RATE ›</u>';

                box.html('<a class="hx-lk" style="display:inline-block;background:#fff0c9;border:1px solid #d9b25f;border-radius:8px;padding:6px 14px;font:800 11px \\'Segoe UI\\',Arial,sans-serif;text-transform:uppercase;color:#0a2c55;cursor:pointer">' + txt + '</a>');
                box.find('.hx-lk').on('click', () => { window.location.hash = '#ExchangeRate'; });
            };

            if (this.sar) { paint(); } else { Espo.Ajax.getRequest('HkRate').then(r => { this.sar = r; paint(); }, x => { if (x) { x.errorIsHandled = true; } }); }
        }

"""
s=s[:i]+new+s[j:]
open(f,'w',encoding='utf-8').write(s)
print('OK p51 rate page')
