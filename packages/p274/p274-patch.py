import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p).read()
if 'HKTBA274' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
if kind == 'live':
    sub("window.location.hash = '#CPackageBooking/book/id=' + id; closeM(); });", "window.location.hash = '#CPackageBooking/book/id=' + id + (window.HKTBAON ? '&tba=1' : ''); /* HKTBA274 */ closeM(); });")
    sub("            var self = this; this.css(); this.load();\n", """            var self = this; this.css(); this.load();
            /* HKTBA274: opened from TBA Groups > New TBA Group: the package the agent picks is held as a TBA group */
            window.HKTBAON = false; $('#hk-tba-bar').remove();
            if (window.HKTBAMODE && Date.now() - window.HKTBAMODE < 600000) {
                window.HKTBAMODE = 0; window.HKTBAON = true;
                $('body').append('<div id="hk-tba-bar" style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:1040;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1.5px solid #d9b25f;border-radius:12px;padding:10px 18px;font-weight:700;box-shadow:0 6px 24px rgba(7,29,66,.45);display:flex;gap:14px;align-items:center">TBA GROUP: choose a package, then the room. The seats will be held as a TBA group.<button type="button" data-x style="background:#d9b25f;color:#1a1a1a;border:0;border-radius:8px;padding:5px 14px;font-weight:800;cursor:pointer">Cancel</button></div>');
                $('#hk-tba-bar [data-x]').on('click', function () { window.HKTBAON = false; $('#hk-tba-bar').remove(); });
            }
""")
    sub("        afterRender: function () {\n            var self = this; this.css(); this.load();", "        onRemove: function () { window.HKTBAON = false; $('#hk-tba-bar').remove(); },\n\n        afterRender: function () {\n            var self = this; this.css(); this.load();")
else:
    sub("this.$el.find('[data-new]').on('click', function () { window.location.hash = '#CPackageBooking/tbaPick'; });", "this.$el.find('[data-new]').on('click', function () { window.HKTBAMODE = Date.now(); /* HKTBA274 */ window.location.hash = '#CPackage/live'; });")
open(p, 'w').write(s); print(kind + ': patched')
