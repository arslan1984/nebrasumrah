/* Hotel Kurki - everything typed in text boxes becomes CAPITAL letters (caps lock not needed). */
(function () {
    if (window.__hkCaps) return;
    window.__hkCaps = true;
    var st = document.createElement('style');
    st.textContent = 'input[type=text]:not(.hk-nocaps),input:not([type]):not(.hk-nocaps),textarea:not(.hk-nocaps){text-transform:uppercase}' +
        'input[type=password],input[type=email],input[type=url],input[data-name*="mail" i],input[data-name*="website" i],input[data-name*="userName" i],input[name="username"],.hk-nocaps{text-transform:none!important}';
    document.head.appendChild(st);

    function skip(el) {
        if (!el || el.readOnly || el.disabled) return true;
        var t = (el.type || 'text').toLowerCase();
        if (el.tagName === 'INPUT' && t !== 'text' && t !== 'search') return true;
        if (el.classList.contains('hk-nocaps')) return true;
        var n = ((el.getAttribute('data-name') || '') + ' ' + (el.name || '') + ' ' + (el.id || '')).toLowerCase();
        if (/mail|website|url|password|username|login|token|secret|apikey/.test(n)) return true;
        if (el.closest('.selectize-control, .note-editor, .cke, [data-name*="mail" i], .link-container .hk-nocaps')) return true;
        return false;
    }

    document.addEventListener('input', function (e) {
        var el = e.target;
        if (e.isComposing || !el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') || skip(el)) return;
        var v = el.value, u = v.toUpperCase();
        if (v === u) return;
        var s = el.selectionStart, en = el.selectionEnd;
        el.value = u;
        try { el.setSelectionRange(s, en); } catch (x) {}
    }, true);

    // pasted / autofilled values on leaving the field
    document.addEventListener('blur', function (e) {
        var el = e.target;
        if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') || skip(el)) return;
        var u = el.value.toUpperCase();
        if (el.value !== u) { el.value = u; el.dispatchEvent(new Event('change', {bubbles: true})); }
    }, true);
})();
