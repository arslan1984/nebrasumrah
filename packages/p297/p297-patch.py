import sys, re
p = sys.argv[1]; s = open(p).read()
if 'HKTBA297' in s: sys.exit("already")
pat = re.compile(r"""\(b\.tbaProofId \|\| b\.tbaPdf\) \? '<button type="button" class="bg" data-viewpdf=.*?-PACKAGE\.pdf</a>' : ''\)""", re.S)
ms = pat.findall(s)
if len(ms) != 1: sys.exit("tile anchor %d" % len(ms))
new = """(b.tbaProofId || b.tbaPdf) ? '<div data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-pvtile="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '" title="Click to open the package" style="position:relative;width:260px;height:150px;border:1px dashed #d9b25f;border-radius:14px;background:#fbf9f3;overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#6b6b6b;font-size:12px"><span data-pvt>Loading the package...</span><span style="position:absolute;left:0;right:0;bottom:0;background:rgba(11,42,91,.88);color:#f3d98b;font:700 11px Arial,sans-serif;padding:4px 8px;text-align:center"><i class="fas fa-eye"></i> PACKAGE &middot; UR-' + e(b.name) + ' &middot; click to open</span></div>' : '')"""
s = pat.sub(lambda m: new, s)
a = "$(document).off('click.hkv').on('click.hkv', '[data-viewpdf]', function () { window.HKVIEWPDF($(this).attr('data-viewpdf'), $(this).attr('data-title')); }); /* HKTBA296 */"
if s.count(a) != 1: sys.exit("hook anchor %d" % s.count(a))
s = s.replace(a, a + """
    /* HKTBA297: the package shows as a small preview box, like the passport scan */
    window.HKPVC = window.HKPVC || {};
    if (!window.HKPVT) {
        window.HKPVT = setInterval(function () {
            $('[data-pvtile]:not([data-pvok])').each(function () {
                var $t = $(this), id = $t.attr('data-pvtile'), put = function (u) { $t.find('[data-pvt]').replaceWith($('<iframe>').attr('src', u + '#toolbar=0&navpanes=0&scrollbar=0&view=FitH').css({width: '100%', height: '100%', border: 0, pointerEvents: 'none', background: '#fff'})); };
                $t.attr('data-pvok', '1');
                if (window.HKPVC[id]) { put(window.HKPVC[id]); return; }
                fetch('?entryPoint=download&id=' + encodeURIComponent(id), {credentials: 'same-origin'}).then(function (r) { if (!r.ok) { throw new Error('x'); } return r.blob(); }).then(function (b) { window.HKPVC[id] = URL.createObjectURL(new Blob([b], {type: 'application/pdf'})); put(window.HKPVC[id]); }).catch(function () { $t.find('[data-pvt]').text('Click to open the package'); });
            });
        }, 400);
    }""")
s += "\n/* HKTBA297 */\n"
open(p, 'w').write(s); print("confirm: patched")
