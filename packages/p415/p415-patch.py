#!/usr/bin/env python3
# p415 (HKVH415): "View Package On Hold" opens the hold's hotel table with this booking's hotel and room type highlighted
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKVH415' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("(anyB ? ' hkb' : '') + '\" data-dk=", "((anyB || mine) ? ' hkb' : '') + '\" data-dk=")
rep("(anyB ? '<span class=\"hkbt\">BOOKED</span>' : '')", "(anyB ? '<span class=\"hkbt\">BOOKED</span>' : (mine ? '<span class=\"hkbt\">This Booking</span>' : ''))")
rep("var anyB = false, d = info[o.id] || {},", "var anyB = false, mine = !!c.selId && String(c.selId) === String(o.id), d = info[o.id] || {},")
rep("<h3 style=\"margin:0;color:#0b2a5b;font-size:20px;font-weight:800\">Hotel packages locked for UR ", "<h3 style=\"margin:0;color:#0b2a5b;font-size:20px;font-weight:800\">Hotel Packages Locked For UR ")
rep("""                el.find('[data-grpdf]').on('click', function () {
                    if (window.HKVIEWPDF) { window.HKVIEWPDF($(this).attr('data-grpdf'), 'Package hold \\u00b7 UR ' + p.name); }
                });""",
"""                el.find('[data-grpdf]').on('click', function () { /* HKVH415 */
                    var pdf = $(this).attr('data-grpdf'), r0 = {}, room = '', px = [];
                    try { r0 = JSON.parse(p.tbaRates || '{}') || {}; } catch (x) {}
                    try { px = typeof b.passengers === 'string' ? JSON.parse(b.passengers || '[]') : (b.passengers || []); room = String((px[0] || {}).room || ''); } catch (x) {}
                    if (Array.isArray(r0.opts) && r0.opts.length) { hotels({opts: r0.opts, name: p.name, lock: p.createdAt, pdf: pdf, pick: null, selId: String(b.packageId || ''), selRoom: room}); return; }
                    if (window.HKVIEWPDF) { window.HKVIEWPDF(pdf, 'Package hold \\u00b7 UR ' + p.name); }
                });""")
open(p, 'w', encoding='utf-8').write(s); print('patched')
