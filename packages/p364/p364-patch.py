#!/usr/bin/env python3
# p364 (HKRH364): on a refresh the agent portal opens Home. usage: p364-patch.py <hk-badge.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKRH364' in s:
    print('already patched'); sys.exit(2)
add = """
/* HKRH364: refreshing the page (F5 / reload button) in the agent portal always opens Home. Pages opened from a link or a new tab keep their address. */
(function () {
    try {
        if (!/\\/portal(\\/|$)/.test(location.pathname) || location.search.indexOf('entryPoint') >= 0) { return; }
        var n = performance.getEntriesByType('navigation')[0];
        if (n && n.type === 'reload' && location.hash && location.hash !== '#Welcome') { history.replaceState(null, '', location.pathname + location.search + '#Welcome'); }
    } catch (e) {}
}());
"""
open(path, 'w', encoding='utf-8').write(s + add + '// HKRH364\n')
print('patched')
