/* HKPV352: opens a CRM screen (invoice, confirm form, booking form) inside a large blue/gold pop-up on the same page.
   While the pop-up is open the screen behind does not change: a navigation made by the screen inside (for example after it submits) closes the pop-up and the list refreshes. */
define('custom:hk-popview', ['custom:hk-pax3'], function (X) {
    var esc = function (t) { return $('<div>').text(t == null ? '' : String(t)).html(); }, cur = null;
    var css = function () {
        if ($('#hk-pv-css').length) { return; }
        $('head').append('<style id="hk-pv-css">#hk-pv-host [data-act="back"]{display:none!important}.hkp-box.hk-pv{border-radius:14px}.hk-pv .pvh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px;position:sticky;top:0;z-index:60;background:#fff;padding:6px 0 8px;border-bottom:1px solid #eadfc0}#notification{z-index:20400!important}.hk-pv .pvh h3{margin:0}</style>');
    };
    var open = function (cfg) {
        if (cur) { cur(true); }
        css(); X.css();
        var H = window.Backbone && window.Backbone.history, orig = H && H.loadUrl, keep = H ? H.fragment : '', parent = cfg.parent, key = 'hkPopView', done = false, prev = document.documentElement.style.overflow;
        var $o = X.modal('<div class="pvh"><h3>' + esc(cfg.title) + '</h3><button type="button" class="hkp-g" data-pvx style="padding:7px 16px">Close</button></div><div id="hk-pv-host"></div>', null);
        $o.find('.hkp-box').addClass('hk-pv').css({maxWidth: cfg.width || '1100px', width: '96vw', maxHeight: '92vh', padding: '16px 20px', overscrollBehavior: 'contain'});
        document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
        var close = function (refresh) {
            if (done) { return; } done = true; cur = null;
            if (H) { H.loadUrl = orig; }
            try { parent.clearView(key); } catch (x) {}
            $o.remove(); document.documentElement.style.overflow = prev; document.body.style.overflow = '';
            $(document).off('keydown.hkpv');
            if (H && String(window.location.hash || '').replace(/^#/, '') !== keep) { window.location.hash = '#' + keep; } /* the page behind never changed, so nothing is routed */
            if (refresh !== false && cfg.onDone) { cfg.onDone(); }
        };
        cur = close;
        if (H) {
            H.loadUrl = function () { /* the screen inside went to another page: it is finished */
                var f = H.getFragment();
                if (cfg.onNav && cfg.onNav(f, close) === true) { return true; }
                close(true); return true;
            };
        }
        $o.find('[data-pvx]').on('click', function () { close(true); });
        if (cfg.esc) { $(document).off('keydown.hkpv').on('keydown.hkpv', function (ev) { if (ev.key === 'Escape') { close(true); } }); }
        var opt = $.extend({el: '#hk-pv-host', fullSelector: '#hk-pv-host'}, cfg.options || {});
        parent.createView(key, cfg.view, opt, function (v) { v.render(); });
        return close;
    };
    return {open: open};
});

// HKBF360
