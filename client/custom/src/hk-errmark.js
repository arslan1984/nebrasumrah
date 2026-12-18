/* Hotel Kurki - global error locator.
   Whenever a field is invalid or an error toast appears, the exact place is
   marked (red outline + "Fix here" tag), scrolled into view and focused. */
(function () {
    if (window.__hkErrMark) return;
    window.__hkErrMark = true;

    var css = '' +
        '.hk-em{outline:2px solid #d93025!important;outline-offset:2px;border-radius:6px;position:relative;animation:hkEmPulse 1.2s ease-in-out 3;background-color:rgba(217,48,37,.06)}' +
        '.hk-em:before{content:"\\26A0  Fix here";position:absolute;top:-11px;right:8px;background:#d93025;color:#fff;font-size:10px;font-weight:700;letter-spacing:.4px;padding:1px 8px;border-radius:9px;z-index:5;pointer-events:none}' +
        'tr.hk-em:before,td.hk-em:before{display:none}' +
        '@keyframes hkEmPulse{0%,100%{box-shadow:0 0 0 0 rgba(217,48,37,.45)}50%{box-shadow:0 0 0 7px rgba(217,48,37,0)}}' +
        '#hk-em-chip{position:fixed;right:18px;bottom:18px;z-index:99999;background:#d93025;color:#fff;border:0;border-radius:22px;padding:9px 16px;font-weight:700;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer;display:none}' +
        '#hk-em-chip.on{display:block}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var chip = document.createElement('button');
    chip.id = 'hk-em-chip';
    chip.type = 'button';
    document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(chip); });
    if (document.body) document.body.appendChild(chip);

    var current = [];

    function clearMarks() {
        current.forEach(function (el) { el.classList.remove('hk-em'); });
        current = [];
        chip.classList.remove('on');
    }

    function visible(el) {
        return el && el.offsetParent !== null;
    }

    function mark(els, msg) {
        els = els.filter(visible);
        if (!els.length) return false;
        clearMarks();
        els.forEach(function (el) { el.classList.add('hk-em'); current.push(el); });
        var first = els[0];
        try { first.scrollIntoView({behavior: 'smooth', block: 'center'}); } catch (e) { first.scrollIntoView(); }
        var inp = first.querySelector('input:not([type=hidden]):not([disabled]),select,textarea');
        if (inp) { try { inp.focus({preventScroll: true}); } catch (e) {} }
        chip.textContent = '⚠ ' + els.length + ' problem' + (els.length > 1 ? 's' : '') + ' - go to ' + (msg ? 'error' : 'next');
        chip.classList.add('on');
        chip.onclick = function () {
            var idx = (current.indexOf(document.querySelector('.hk-em.hk-cur')) + 1) % current.length;
            current.forEach(function (c) { c.classList.remove('hk-cur'); });
            var t = current[idx];
            t.classList.add('hk-cur');
            t.scrollIntoView({behavior: 'smooth', block: 'center'});
        };
        // auto-clear when the user edits a marked area
        els.forEach(function (el) {
            var h = function () {
                el.classList.remove('hk-em');
                current = current.filter(function (c) { return c !== el; });
                if (!current.length) chip.classList.remove('on');
                el.removeEventListener('input', h, true);
                el.removeEventListener('change', h, true);
            };
            el.addEventListener('input', h, true);
            el.addEventListener('change', h, true);
        });
        return true;
    }

    function norm(s) { return (s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }

    // 1) fields flagged by the framework's own validation
    function markFieldErrors() {
        var list = [].slice.call(document.querySelectorAll('.has-error'));
        // keep the outermost field-groups only
        list = list.filter(function (el) { return !el.parentElement || !el.parentElement.closest('.has-error'); });
        if (list.length) return mark(list, true);
        return false;
    }

    // 2) error toast without a flagged field: find the field/section named in the message
    function locateFromMessage(text) {
        var t = norm(text);
        if (!t) return false;
        var scope = document.querySelector('.record, .detail, .edit, #main') || document.body;
        var cands = [].slice.call(scope.querySelectorAll('.cell, .form-group, .panel, .hk-blk, .hk-tr .tc, .hk-tr'));
        var best = null, bestLen = 0;
        cands.forEach(function (c) {
            if (!visible(c)) return;
            var lab = c.querySelector('label, .control-label, .panel-title, .label-text, .hk-h, h4, h5');
            var name = norm(lab ? lab.textContent : '');
            if (name.length > 2 && t.indexOf(name) !== -1 && name.length > bestLen) { best = c; bestLen = name.length; }
        });
        // keywords for our custom blocks
        if (!best) {
            var map = [['makkah', '.hk-blk'], ['madinah', '.hk-blk'], ['transport', '.hk-tr'], ['route', '.hk-tr'], ['ziarat', '.hk-tr'], ['flight', '.panel']];
            for (var i = 0; i < map.length && !best; i++) {
                if (t.indexOf(map[i][0]) !== -1) {
                    var els = [].slice.call(scope.querySelectorAll(map[i][1])).filter(visible);
                    if (els.length) best = els[0];
                }
            }
        }
        if (best) return mark([best], true);
        return false;
    }


    // 3) the server refused the save and named the field ("Not valid"): mark that exact field, for every login
    function findField(name) {
        var scope = document.querySelector('.record, .detail, .edit, #main') || document.body;
        var sel = '.cell[data-name="' + name + '"], .field[data-name="' + name + '"], [data-name="' + name + '"]';
        var els = [].slice.call(scope.querySelectorAll(sel)).filter(visible);
        if (!els.length) return null;
        var cell = els[0].closest('.cell, .form-group') || els[0];
        return cell;
    }

    function fromServer(status, text) {
        if (status !== 400 || !text || text.charAt(0) !== '{') return;
        var j; try { j = JSON.parse(text); } catch (e) { return; }
        var mt = j && j.messageTranslation, d = mt && mt.data;
        if (!d || !d.field) return;
        setTimeout(function () {
            var el = findField(d.field);
            if (el) { mark([el], true); }
        }, 400);
    }

    (function () {
        var open = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function () {
            this.addEventListener('loadend', function () {
                if (this.status === 400) { try { fromServer(400, this.responseText); } catch (e) {} }
            });
            return open.apply(this, arguments);
        };
    })();

    var timer = null;
    function onDom(muts) {
        var sawToast = null, sawErr = false;
        muts.forEach(function (m) {
            [].forEach.call(m.addedNodes || [], function (n) {
                if (n.nodeType !== 1) return;
                if ((n.matches && n.matches('.alert-danger, .alert-warning')) || (n.querySelector && n.querySelector('.alert-danger'))) {
                    sawToast = n.matches('.alert-danger, .alert-warning') ? n : n.querySelector('.alert-danger');
                }
                if (n.matches && (n.matches('.has-error') || n.querySelector('.has-error'))) sawErr = true;
            });
            if (m.type === 'attributes' && m.target.classList && m.target.classList.contains('has-error')) sawErr = true;
        });
        if (!sawToast && !sawErr) return;
        clearTimeout(timer);
        timer = setTimeout(function () {
            if (markFieldErrors()) return;
            if (sawToast) locateFromMessage(sawToast.textContent);
        }, 250);
    }

    var start = function () {
        new MutationObserver(onDom).observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

    // navigating to another page resets marks
    window.addEventListener('hashchange', clearMarks);
})();
