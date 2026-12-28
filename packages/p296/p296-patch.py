import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p).read()
if 'HKTBA296' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
HELPER = r"""    /* HKTBA296: the package proof opens on the same screen (like the passport scan) */
    if (!window.HKVIEWPDF) {
        window.HKVIEWPDF = function (id, title) {
            $('#hk-pdfv').remove();
            var $v = $('<div id="hk-pdfv" style="position:fixed;left:0;top:0;right:0;bottom:0;z-index:20100;background:rgba(11,42,91,.55);display:flex;align-items:center;justify-content:center;overscroll-behavior:contain"><div style="background:#fff;border-top:5px solid #d9b25f;border-radius:12px;width:min(1100px,94vw);height:90vh;display:flex;flex-direction:column;padding:10px 14px;box-sizing:border-box"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b data-t style="color:#0b2a5b;font:700 15px Arial,sans-serif"></b><div style="display:flex;gap:8px"><a data-dl style="border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;color:#0b2a5b;font:700 13px Arial,sans-serif;text-decoration:none"><i class="fas fa-download"></i> Download PDF</a><button type="button" data-x style="background:#0b2a5b;color:#f3d98b;border:0;border-radius:8px;padding:6px 18px;font:700 13px Arial,sans-serif;cursor:pointer">Close</button></div></div><div data-b style="flex:1;min-height:0;border:1px solid #e8dfc8;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#6b6b6b;font:14px Arial,sans-serif">Loading the package...</div></div></div>').appendTo('body');
            var url = '?entryPoint=download&id=' + encodeURIComponent(id), blobUrl = '', prev = document.documentElement.style.overflow;
            $v.find('[data-t]').text(title || 'Package held'); $v.find('[data-dl]').attr('href', url).attr('target', '_blank');
            document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
            var close = function () { $v.remove(); document.documentElement.style.overflow = prev; document.body.style.overflow = ''; $(document).off('keydown.hkpdf'); if (blobUrl) { URL.revokeObjectURL(blobUrl); } };
            $v.on('click', function (ev) { if (ev.target === $v[0]) { close(); } }); $v.find('[data-x]').on('click', close);
            $(document).off('keydown.hkpdf').on('keydown.hkpdf', function (ev) { if (ev.key === 'Escape') { close(); } }); $(window).one('hashchange', close);
            fetch(url, {credentials: 'same-origin'}).then(function (r) { if (!r.ok) { throw new Error('x'); } return r.blob(); }).then(function (b) {
                blobUrl = URL.createObjectURL(new Blob([b], {type: 'application/pdf'}));
                $v.find('[data-b]').empty().css('display', 'block').append($('<iframe>').attr('src', blobUrl).css({width: '100%', height: '100%', border: 0}));
            }).catch(function () { $v.find('[data-b]').text('The package cannot be shown here. Use Download PDF.'); });
        };
    }
"""
if kind == 'confirm':
    sub("    return Dep.extend({", HELPER + "    return Dep.extend({")
    sub("""(b.tbaProofId || b.tbaPdf) ? '<a class="bg\"""", """(b.tbaProofId || b.tbaPdf) ? '<button type="button" class="bg" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '" style="display:inline-block;cursor:pointer"><i class="fas fa-eye"></i> View package</button> <a class="bg\"""")
    sub("""        linesHtml: function () { /* HKTBA292 */""", """        afterRender: function () { Dep.prototype.afterRender.apply(this, arguments); var me = this; this.$el.off('click.hkv').on('click.hkv', '[data-viewpdf]', function () { window.HKVIEWPDF($(this).attr('data-viewpdf'), $(this).text() && $(this).attr('data-title')); }); }, /* HKTBA296 */
        linesHtml: function () { /* HKTBA292 */""") if False else None
    s += "\n/* HKTBA296 */\n"
    # delegated handler at document level (the page may redraw the strip)
    sub("    return Dep.extend({", """    $(document).off('click.hkv').on('click.hkv', '[data-viewpdf]', function () { window.HKVIEWPDF($(this).attr('data-viewpdf'), $(this).attr('data-title')); }); /* HKTBA296 */
    return Dep.extend({""")
if kind == 'tba1':
    sub("    return Dep.extend({", HELPER + "    return Dep.extend({")
    sub("""'"><td>' + e(b.name) + '</td>""", """'"><td>' + e(b.name) + ((b.tbaProofId || b.tbaPdf) ? ' <i class="fas fa-eye" title="View package" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '" style="color:#b8892b;cursor:pointer;margin-left:6px"></i>' : '') + '</td>""")
    sub("this.$el.find('tr.r').on('click', function () {", """this.$el.find('[data-viewpdf]').on('click', function (ev) { ev.stopPropagation(); window.HKVIEWPDF($(this).attr('data-viewpdf'), $(this).attr('data-title')); }); /* HKTBA296 */
            this.$el.find('tr.r').on('click', function () {""")
    s += "\n/* HKTBA296 */\n"
open(p, 'w').write(s); print(kind + ": patched")
