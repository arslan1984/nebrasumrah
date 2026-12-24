import sys
p=sys.argv[1]; s=open(p).read()
def sub(a,b):
    global s
    if s.count(a)!=1: sys.exit("anchor %d"%s.count(a))
    s=s.replace(a,b)
sub("        save: function (data, ok) {",
"""        /* HKSAV264: a clear centred "Saved" note that stays visible, instead of a small toast that is easy to miss */
        flash: function (msg) {
            $('.hk-flash').remove();
            var $f = $('<div class="hk-flash"></div>').text('\\u2713 ' + String(msg).replace(/\\.$/, '')).css({position: 'fixed', left: '50%', top: '42%', transform: 'translate(-50%,-50%)', zIndex: 20000, background: '#0b2a5b', color: '#f3d98b', border: '2px solid #d9b25f', borderRadius: '12px', padding: '14px 30px', font: '800 16px/1 "Segoe UI",Arial,sans-serif', boxShadow: '0 12px 40px rgba(0,0,0,.35)', pointerEvents: 'none'}).appendTo('body');
            setTimeout(function () { $f.fadeOut(300, function () { $f.remove(); }); }, 1600);
        },

        save: function (data, ok) {""")
sub("then(function () { if (ok) { Espo.Ui.success(ok); } me.busy = false; me.load(); })","then(function () { if (ok) { me.flash(ok); } me.busy = false; me.load(); })")
sub("else if (a === 'doc') { me.save({act: 'pax', i: k, ok: +$(this).attr('data-ok') === 1}, ''); }","else if (a === 'doc') { me.save({act: 'pax', i: k, ok: +$(this).attr('data-ok') === 1}, 'Saved.'); }")
open(p,'w').write(s)
