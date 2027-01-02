#!/usr/bin/env python3
# p483 (HKDP483): approved booking row gets two icons: View (document icon) and Download Voucher (PDF saved straight to the computer, A4, one page)
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKDP483' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'agentfix':
    rep("window.hkPrintCard = function (card) {", "window.hkPrintCard = function (card, pdfName) { /* HKDP483 */")
    rep("css = st ? st.textContent : '';", "css = st ? st.textContent : ''; if (pdfName) { css = css.replace(/@media\\s+print/g, '@media all'); }")
    rep("            fit();\n            try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { window.print(); }\n",
        "            fit();\n"
        "            if (pdfName) { /* HKDP483: save as an A4 PDF straight to the computer */\n"
        "                var ld = function (u) { return new Promise(function (ok, no) { var t = document.createElement('script'); t.src = u; t.onload = ok; t.onerror = no; document.head.appendChild(t); }); };\n"
        "                Promise.resolve(window.html2canvas || ld('/client/custom/lib/html2canvas.min.js')).then(function () { return window.jspdf || ld('/client/custom/lib/jspdf.umd.min.js'); }).then(function () {\n"
        "                    var dd = fr.contentWindow.document, el = dd.body;\n"
        "                    return window.html2canvas(el, {scale: 2.2, backgroundColor: '#ffffff', useCORS: true, logging: false, width: 733, windowWidth: 733, height: el.scrollHeight});\n"
        "                }).then(function (cv) {\n"
        "                    var pw = 194, ph = cv.height * pw / cv.width, pdf = new window.jspdf.jsPDF({orientation: 'p', unit: 'mm', format: 'a4'});\n"
        "                    if (ph > 281) { pw = pw * 281 / ph; ph = 281; }\n"
        "                    pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 8 + (194 - pw) / 2, 8, pw, ph);\n"
        "                    pdf.save(pdfName);\n"
        "                    if (window.hkPdfDone) { window.hkPdfDone(true); }\n"
        "                }).catch(function () { if (window.hkPdfDone) { window.hkPdfDone(false); } }).then(function () { if (fr.parentNode) { fr.parentNode.removeChild(fr); } });\n"
        "                return;\n"
        "            }\n"
        "            try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { window.print(); }\n")
elif mode == 'list':
    rep("if (k === 'bk' && c === 'approved') { vb = '<button type=\"button\" class=\"ib rl\" data-vw data-dl=\"1\" title=\"Download Voucher\" style=\"--rlb:#0b2a5b;color:#f3d98b;width:auto;height:auto;padding:4px 9px;font-size:10px;font-weight:700;line-height:1.15;gap:5px;text-align:left\"><i class=\"fas fa-ticket-alt\"></i><span>Download<br>Voucher</span></button>'; } /* HKDL470 */",
        "if (k === 'bk' && c === 'approved') { vb = '<button type=\"button\" class=\"ib rl\" data-vw title=\"View Voucher\" style=\"--rlb:#0b2a5b;color:#f3d98b\"><i class=\"fas fa-file-alt\"></i></button><button type=\"button\" class=\"ib rl\" data-dlpdf title=\"Download Voucher\" style=\"--rlb:#0b2a5b;color:#f3d98b\"><i class=\"fas fa-download\"></i></button>'; } /* HKDP483: View and Download Voucher (PDF) */")
    rep("            this.$el.find('[data-cx]').on('click',",
        "            this.$el.find('[data-dlpdf]').on('click', function (ev) { /* HKDP483 */\n"
        "                ev.stopPropagation(); var $r = $(this).closest('tr.r'), id = $r.data('id'), b0 = (me.rows || []).filter(function (x) { return x.id === id; })[0] || {}, $st = $('<style>.modal,.modal-backdrop{opacity:0!important}</style>').appendTo('body'), n = 0, $me = $(this);\n"
        "                if ($me.data('busy')) { return; } $me.data('busy', 1); Espo.Ui.notify('Preparing The Voucher...');\n"
        "                window.hkPdfDone = function (ok) { window.hkPdfDone = null; $st.remove(); $me.data('busy', 0); $('.modal.in [data-dismiss=\"modal\"], .modal.in .close, .modal.show [data-dismiss=\"modal\"]').first().trigger('click'); Espo.Ui.notify(false); if (ok) { Espo.Ui.success('Voucher Downloaded'); } else { Espo.Ui.error('Could Not Create The PDF'); } };\n"
        "                me.popInv(id, '');\n"
        "                var t = setInterval(function () { n++; var $c = $('.hk-rc:visible').first(); if ($c.length) { clearInterval(t); setTimeout(function () { if (window.hkPrintCard) { window.hkPrintCard($c[0], 'UV ' + String(b0.name || 'Voucher').replace(/[^A-Za-z0-9\\- ]/g, '') + '.pdf'); } else { window.hkPdfDone(false); } }, 1800); } else if (n > 40) { clearInterval(t); window.hkPdfDone(false); } }, 250);\n"
        "            });\n"
        "            this.$el.find('[data-cx]').on('click',")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
