/* Hotel Kurki - one table standard for every list:
   1. every column header has the same font size / weight / colour / alignment, on one line, with the sort arrow and the filter funnel beside the title;
   2. every list gets the column filter funnel (type in the filter, press Enter or Apply). */
(function () {
    if (window.__hkTable) { return; }
    window.__hkTable = true;

    var css = '' +
        'html body .list-container table.table.table>thead>tr>th,html body .record .panel .list table.table.table>thead>tr>th,html body table.table.table>thead>tr>th{font-size:12px!important;font-weight:700!important;letter-spacing:.05em!important;text-transform:uppercase!important;color:#0b2a5b!important;line-height:1.2!important;vertical-align:middle!important;text-align:left!important}' +
        'html body .list-container table.table.table>thead>tr>th,html body .record .panel .list table.table.table>thead>tr>th{white-space:nowrap!important;padding:14px 12px!important;height:50px!important;min-width:0}' +
        'html body .list-container table.table.table>thead>tr>th.checkbox-cell,html body .list-container table.table.table>thead>tr>th:first-child:not([data-name]){padding:14px 6px!important;text-align:center!important;width:44px}' +
        'html body .list-container table.table.table>thead>tr>th a,html body .list-container table.table.table>thead>tr>th span,html body table.table.table>thead>tr>th a,html body table.table.table>thead>tr>th span{font-size:inherit!important;font-weight:inherit!important;letter-spacing:inherit!important;color:inherit!important;text-transform:inherit!important;display:inline!important;white-space:normal!important;vertical-align:baseline!important}' +
        'html body table.table.table>thead>tr>th{white-space:normal!important;overflow:visible!important;min-width:84px;word-break:normal!important;overflow-wrap:normal!important}' +
        'html body table.table{table-layout:auto!important}' +
        'html body .list-container table.table.table>thead>tr>th .caret,html body .list-container table.table.table>thead>tr>th .fa-sort,html body .list-container table.table.table>thead>tr>th .fa-chevron-down,html body .list-container table.table.table>thead>tr>th .fa-chevron-up{display:inline-block!important;margin-left:5px;vertical-align:middle;font-size:10px!important;color:#8a9bb5!important}' +
        'html body .list-container table.table.table>thead>tr>th a.hff,html body table.table.table>thead>tr>th a.hff{display:inline-flex!important;align-items:center;justify-content:center;width:20px;height:20px;margin-left:6px;border-radius:6px;font-size:10px!important;color:#8a9bb5!important;cursor:pointer;vertical-align:middle;text-decoration:none!important}' +
        'html body table.table.table>thead>tr>th .hkh{display:flex!important;align-items:center;justify-content:flex-start;gap:4px;flex-wrap:nowrap;white-space:normal}' +
        'html body table.table.table>thead>tr>th .hkh>a.sort{display:block!important;flex:0 1 auto;min-width:0;white-space:normal!important;word-break:keep-all!important;overflow-wrap:normal!important;hyphens:none!important;line-height:1.2}' +
        'html body table.table.table>thead>tr>th .hkh>a.hff{flex:0 0 20px;margin-left:2px!important}' +
        'html body table.table.table>thead>tr>th a.hff:hover{background:#e8eefa;color:#16438c!important}' +
        'html body table.table.table>thead>tr>th a.hff.on{background:#16438c;color:#f3d98b!important}' +
        'html body .list-container table.table{table-layout:auto!important;width:auto!important;min-width:100%!important}' +
        'html body .list-container table.table.table>thead>tr>th{width:auto!important}' +
        'html body .record .side .panel:not(:has(.field)):not(:has(.list-container)):not(.panel-priceBreakdown),html body .record .side .panel[data-name="followers"],html body .panel-followers{display:none!important}' +
        'html body .list-container .list{margin-left:0!important;margin-right:0!important;overflow-x:auto!important;overflow-y:visible!important}' +
        'html body .list-container table.table.table>tbody>tr>td:not(:first-child){padding-left:12px!important;padding-right:12px!important}' +
        'html body .list-container table.table.table>tbody>tr>td:first-child{padding-left:6px!important;padding-right:6px!important}' +
        'html body .list-container table.table>tbody>tr>td{max-width:360px;overflow:hidden!important;text-overflow:ellipsis;white-space:nowrap!important;vertical-align:middle!important}' +
        'html body .list-container table.table>tbody>tr>td{white-space:normal!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:break-word;padding-top:9px!important;padding-bottom:9px!important}' +
        'html body .list-container table.table.table>thead>tr>th{white-space:normal!important;padding:12px 8px!important}' +
        'html body .list-container table.table.table>tbody>tr>td:not(:first-child){padding-left:8px!important;padding-right:8px!important}' +
        'html body .list-container table.table{width:100%!important}' +
        'html body .side .cell[data-name="createdAt"],html body .side .cell[data-name="modifiedAt"],html body .side .cell[data-name="createdBy"],html body .side .cell[data-name="modifiedBy"],html body .side .cell[data-name="complexCreated"],html body .side .cell[data-name="complexModified"]{display:none!important}' +
        'html body .side .panel[data-name="default"]:not(:has(.cell:not([data-name="createdAt"]):not([data-name="modifiedAt"]):not([data-name="createdBy"]):not([data-name="modifiedBy"]):not([data-name="complexCreated"]):not([data-name="complexModified"]))){display:none!important}' +
        /* first column that is NOT the tick box (e.g. Voucher No on agent screens) keeps a real width and left alignment, same as the other titles */
        'html body .list-container .list table.table.table>thead>tr>th:first-child:not(.cell-checkbox):not(.checkbox-cell):not(:has(input[type=checkbox],.checkbox-dropdown,.select-all-container)){width:auto!important;min-width:110px!important;max-width:none!important;text-align:left!important;padding:12px 8px!important;overflow:visible!important}' +
        'html body .list-container .list table.table.table>tbody>tr>td:first-child:not(.cell-checkbox):not(.checkbox-cell):not(:has(input[type=checkbox])){width:auto!important;min-width:110px!important;max-width:none!important;text-align:left!important;padding:9px 8px!important;overflow:visible!important}' +
        /* one page scrollbar only: html + body + #main must not each become a scroller */
        'html:root{overflow-x:visible!important;overflow-y:auto!important}' +
        'html body{overflow-x:clip!important;overflow-y:visible!important}' +
        'html body .dashlet-body,html body .dashlet .panel-body{overflow:visible!important;max-height:none!important}' + 'html body #main,html body #content,html body .container.content{overflow-x:clip!important;overflow-y:visible!important}' +
        /* ---- one button / menu look for every screen: navy, white and gold ---- */
        'html body .btn{border-radius:10px!important;font-weight:600!important;letter-spacing:.01em;transition:background .15s,box-shadow .15s,color .15s}' +
        'html body .btn-default,html body .btn-text{background:#fff!important;color:#0b2a5b!important;border:1.5px solid #d9b25f!important;box-shadow:0 1px 2px rgba(11,42,91,.08)!important}' +
        'html body .btn-default:hover,html body .btn-default:focus,html body .btn-default:active,html body .btn-default.active,html body .open>.btn-default.dropdown-toggle{background:#fbf1d3!important;color:#0b2a5b!important;border-color:#c9a646!important}' +
        'html body .btn-primary{background:linear-gradient(135deg,#0b2a5b,#16438c)!important;color:#f3d98b!important;border:1.5px solid #0b2a5b!important;box-shadow:0 4px 12px rgba(11,42,91,.25)!important}' +
        'html body .btn-primary:hover,html body .btn-primary:focus,html body .btn-primary:active{background:linear-gradient(135deg,#16438c,#1d56b0)!important;color:#fff!important}' +
        'html body .btn-success,html body .btn-warning{background:linear-gradient(135deg,#f3dc92,#d2a948)!important;color:#0b2a5b!important;border:1.5px solid #c9a646!important}' +
        'html body .btn-success:hover,html body .btn-warning:hover{background:linear-gradient(135deg,#f6e3a4,#dcb556)!important}' +
        'html body .btn-danger{background:#fff!important;color:#9b1c2e!important;border:1.5px solid #9b1c2e!important}' +
        'html body .btn-danger:hover,html body .btn-danger:focus{background:#9b1c2e!important;color:#fff!important}' +
        'html body .btn-link{color:#16438c!important;font-weight:600!important}' +
        'html body .btn .caret{border-top-color:currentColor!important}' +
        'html body .dropdown-menu{border:1.5px solid #d9b25f!important;border-radius:14px!important;padding:8px!important;box-shadow:0 14px 34px rgba(8,34,68,.25)!important;background:#fff!important;min-width:190px}' +
        'html body .dropdown-menu>li>a{color:#0b2a5b!important;font-weight:600!important;font-size:14px;padding:10px 14px!important;border-radius:9px!important;display:flex;align-items:center;gap:8px}' +
        'html body .dropdown-menu>li>a:hover,html body .dropdown-menu>li>a:focus,html body .dropdown-menu>li.active>a{background:#eef3fb!important;color:#16438c!important}' +
        'html body .dropdown-menu>li.divider,html body .dropdown-menu .divider{height:1px!important;margin:6px 4px!important;background:#ecdfb9!important}' +
        'html body .dropdown-menu>li>a[data-action="remove"],html body .dropdown-menu>li>a[data-action="delete"]{color:#9b1c2e!important}' +
        'html body .dropdown-menu>li>a[data-action="remove"]:hover,html body .dropdown-menu>li>a[data-action="delete"]:hover{background:#fdecee!important}' +
        'html body .dropdown-menu>li:has(>a[data-action="merge"]){display:none!important}' +
        'html body .hk-ro .dropdown-menu>li:has(>a[data-action="massUpdate"]),html body .hk-ro .dropdown-menu>li:has(>a[data-action="merge"]),html body .hk-ro .dropdown-menu>li:has(>a[data-action="follow"]),html body .hk-ro .dropdown-menu>li:has(>a[data-action="unfollow"]){display:none!important}' +
                '#hk-hf{position:fixed;z-index:20000;width:236px;background:#fff;border:1.5px solid #d9b25f;border-radius:12px;box-shadow:0 12px 34px rgba(8,34,68,.3);overflow:hidden}' +
        '#hk-hf .hb{padding:12px 12px 8px}#hk-hf .hv{width:100%;height:36px;border:1.5px solid #cfd8e6;border-radius:8px;padding:0 10px;text-transform:uppercase;color:#0b2a5b}' +
        '#hk-hf .ha{display:flex;gap:8px;justify-content:flex-end;padding:4px 12px 12px}#hk-hf button{height:32px;min-width:70px;border-radius:16px;font-weight:700;cursor:pointer}' +
        '#hk-hf .hc{background:#fff;border:1.5px solid #c9a646;color:#0b2a5b}#hk-hf .hp{border:0;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}';
    var st = document.createElement('style');
    st.id = 'hk-table-css';
    st.textContent = css;
    document.head.appendChild(st);

    var SKIP = ['link', 'linkMultiple', 'linkParent', 'foreign', 'file', 'image', 'attachmentMultiple', 'jsonArray', 'jsonObject', 'array', 'multiEnum', 'wysiwyg', 'map'];

    function patch(List) {
        var oSetup = List.prototype.setup, oAfter = List.prototype.afterRender, oRemove = List.prototype.onRemove;

        List.prototype.setup = function () {
            oSetup.apply(this, arguments);

            if (typeof this.headerRow === 'function' || !this.collection) { return; }

            var self = this, c = this.collection, orig = c.fetch.bind(c);
            this.hkv = {};
            if (window.__hkPending && window.__hkPending.scope === this.scope) {
                this.hkv = window.__hkPending.hkv || {};
                window.__hkPending = null;
                setTimeout(function () { self.collection.offset = 0; self.collection.fetch(); }, 400);
            }
            c.fetch = function (o) {
                var base = [];
                try { base = self.searchManager.getWhere() || []; } catch (x) {}
                c.where = base.concat(self.hkWhere());
                return orig(o);
            };
            this.listenTo(c, 'sync', function () { setTimeout(function () { self.hkHeaders(); }, 50); });
        };

        List.prototype.afterRender = function () {
            oAfter.apply(this, arguments);

            /* change logs: Delete and Export only (no Merge / Mass Update) */
            if (['CChangeLog'].indexOf(this.scope) > -1) { this.$el.addClass('hk-ro'); }

            if (typeof this.headerRow === 'function' || !this.hkv) { return; }

            var self = this;
            if (this.hkMo) { this.hkMo.disconnect(); }
            this.hkMo = new MutationObserver(function () {
                if (self.hkBusy || !self.$el.find('table.table thead th[data-name]').length || self.$el.find('a.hff').length) { return; }
                self.hkBusy = true;
                try { self.hkHeaders(); } finally { self.hkBusy = false; }
            });
            this.hkMo.observe(this.$el[0], {childList: true, subtree: true});
            this.hkHeaders();
        };

        List.prototype.onRemove = function () {
            if (this.hkMo) { this.hkMo.disconnect(); }
            $('#hk-hf').remove();
            return oRemove ? oRemove.apply(this, arguments) : undefined;
        };

        List.prototype.hkType = function (n) {
            var d = this.getMetadata().get(['entityDefs', this.scope, 'fields', n]);
            if (!d || d.notStorable || d.utility || SKIP.indexOf(d.type) > -1) { return null; }
            return d;
        };

        List.prototype.hkWhere = function () {
            var w = [], self = this;
            Object.keys(this.hkv).forEach(function (k) {
                var v = String(self.hkv[k] || '').trim(), d = self.hkType(k);
                if (v === '' || !d) { return; }
                var t = d.type;
                if (t === 'enum') { w.push({type: 'equals', attribute: k, value: v}); }
                else if (t === 'bool') { w.push({type: v === 'Yes' ? 'isTrue' : 'isFalse', attribute: k}); }
                else if (t === 'int' || t === 'float' || t === 'currency' || t === 'autoincrement') { w.push({type: 'equals', attribute: k, value: v}); }
                else if (t === 'date' || t === 'datetime') {
                    var m = v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
                    if (m) {
                        var iso = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2), it = {type: 'on', attribute: k, value: iso};
                        if (t === 'datetime') { it.timeZone = (self.getDateTime && self.getDateTime().timeZone) || 'UTC'; }
                        w.push(it);
                    }
                } else { w.push({type: 'contains', attribute: k, value: v}); }
            });
            return w;
        };

        List.prototype.hkHeaders = function () {
            var self = this, $t = this.$el.find('table.table').first();
            if (!$t.length) { return; }

            $t.find('thead tr').first().children('th[data-name]').each(function () {
                var $th = $(this), n = $th.attr('data-name');
                if ($th.hasClass('checkbox-cell') || n === 'r-checkbox') { return; }
                if (!$th.find('.hff').length && self.hkType(n)) {
                    $th.append('<a class="hff' + (self.hkv[n] ? ' on' : '') + '" data-f="' + n + '" title="Filter"><i class="fas fa-filter"></i></a>');
                }
                if (!$th.children('.hkh').length && $th.children('a.sort, a.hff').length) {
                    $th.children('a.sort, a.hff').wrapAll('<div class="hkh"></div>');
                }
                if ($th.children('.hkh').length && $th.children('a.hff').length) { $th.children('a.hff').appendTo($th.children('.hkh').first()); }
            });

            if (this.hkBound) { return; }
            this.hkBound = true;

            this.$el.on('click', 'a.hff', function (ev) {
                ev.preventDefault(); ev.stopPropagation();
                var f = $(this).attr('data-f'), r = this.getBoundingClientRect(), d = self.hkType(f) || {}, inp;

                if (d.type === 'enum') {
                    inp = '<select class="hv"><option value="">All</option>' + (d.options || []).filter(function (o) { return o !== ''; }).map(function (o) {
                        var lab = self.translate(o, 'options', f, self.scope);
                        return '<option value="' + _.escape(o) + '">' + _.escape(lab) + '</option>';
                    }).join('') + '</select>';
                } else if (d.type === 'bool') {
                    inp = '<select class="hv"><option value="">All</option><option>Yes</option><option>No</option></select>';
                } else {
                    inp = '<input class="hv" placeholder="' + (d.type === 'date' || d.type === 'datetime' ? 'DD-MM-YYYY' : 'Type to filter') + '">';
                }

                $('#hk-hf').remove();
                var $p = $('<div id="hk-hf"><div class="hb">' + inp + '</div><div class="ha"><button class="hc">Clear</button><button class="hp">Apply</button></div></div>');
                $p.css({top: r.bottom + 6, left: Math.max(8, Math.min(r.left - 20, window.innerWidth - 250))});
                $('body').append($p);
                $p.find('.hv').val(self.hkv[f] || '').focus();

                var go = function (v) {
                    self.hkv[f] = v; $p.remove();
                    self.$el.find('a.hff[data-f="' + f + '"]').toggleClass('on', String(v || '').trim() !== '');
                    /* a ready-made filter (e.g. "Occupied today") hides the rows a column filter asks for: reopen the list without it and keep the column filter */
                    var sd = {}; try { sd = self.searchManager.get() || {}; } catch (x) {}
                    if (String(v || '').trim() !== '' && sd.primary && sd.primary !== 'all') {
                        window.__hkPending = {scope: self.scope, hkv: self.hkv};
                        window.location.hash = '#' + self.scope;
                        return;
                    }
                    self.collection.offset = 0; self.collection.reset(); self.collection.fetch();
                };
                $p.on('click', '.hp', function () { go($p.find('.hv').val()); });
                $p.on('click', '.hc', function () { go(''); });
                $p.on('keydown', '.hv', function (e) { if (e.which === 13) { go($p.find('.hv').val()); } if (e.which === 27) { $p.remove(); } });
                $p.on('click', function (e) { e.stopPropagation(); });
                setTimeout(function () { $(document).one('click', function () { $('#hk-hf').remove(); }); }, 0);
            });
        };
    }

    /* the dashboard must never scroll on its own: any scroller around it is switched off so only the page scrolls */
    function hkOneScroll() {
        var h = document.querySelector('.home-content, .dashlets, .grid-stack');
        if (!h) { return; }
        var n = h;
        while (n && n !== document.documentElement) {
            if (n !== document.body) {
                var cs = getComputedStyle(n);
                if (/(auto|scroll)/.test(cs.overflowY) || /(auto|scroll)/.test(cs.overflow)) {
                    n.style.setProperty('overflow-y', 'visible', 'important');
                    n.style.setProperty('height', 'auto', 'important');
                    n.style.setProperty('max-height', 'none', 'important');
                }
            }
            n = n.parentElement;
        }
    }
    setInterval(hkOneScroll, 600);

    var tries = 0;
    (function boot() {
        if (typeof require === 'function' && window.Espo && Espo.loader) {
            try {
                require(['views/list'], function (List) { if (!List.prototype.__hkT) { List.prototype.__hkT = true; patch(List); } });
                return;
            } catch (e) {}
        }
        if (tries++ < 50) { setTimeout(boot, 300); }
    })();
})();

/* housekeeping staff land on their mobile cleaning list instead of the dashboard */
(function () {
    var n = 0;
    (function go() {
        var h = window.location.hash || '';
        if (window.Espo && Espo.Ajax && (h === '' || h === '#' || h === '#Home') && n < 6) {
            n++;
            Espo.Ajax.getRequest('HotelKurki/Me').then(function (r) {
                if (r && r.housekeeping) { window.location.replace('?entryPoint=housekeeping'); }
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } if (n < 6) { setTimeout(go, 2500); } });
        } else if (n < 6 && !(window.Espo && Espo.Ajax)) { n++; setTimeout(go, 1000); }
    })();
})();

/* dropdown menus inside scrolling list tables open above everything instead of being cut off */
(function () {
    function fix() {
        if (!window.jQuery || window.__hkDD) { return false; }
        window.__hkDD = true;
        var $ = window.jQuery;
        $(document).on('shown.bs.dropdown', '.list .btn-group, .list .dropdown, .list-container .list .actions', function (e) {
            var g = $(e.target), m = g.find('>.dropdown-menu').first(), b = g.find('>.dropdown-toggle, >[data-toggle="dropdown"]').first();
            if (!m.length || !b.length) { return; }
            var r = b[0].getBoundingClientRect(), w = m.outerWidth(), h = m.outerHeight();
            var top = r.bottom + 2, left = r.right - w;
            if (top + h > window.innerHeight - 8 && r.top - h - 2 > 8) { top = r.top - h - 2; }
            m.css({position: 'fixed', top: top + 'px', left: Math.max(8, left) + 'px', right: 'auto', bottom: 'auto', zIndex: 21000, margin: 0});
        }).on('hidden.bs.dropdown', '.list .btn-group, .list .dropdown, .list-container .list .actions', function (e) {
            $(e.target).find('>.dropdown-menu').first().css({position: '', top: '', left: '', right: '', bottom: '', zIndex: '', margin: ''});
        });
        var closeOpen = function (ev) { if (ev.target && ev.target.closest && ev.target.closest('.dropdown-menu')) { return; } $('.list .open').removeClass('open'); };
        window.addEventListener('wheel', closeOpen, {passive: true, capture: true});
        window.addEventListener('touchmove', closeOpen, {passive: true, capture: true});
        return true;
    }
    var n = 0;
    (function t() { if (!fix() && n++ < 40) { setTimeout(t, 500); } })();
})();

/* list "Actions" menu: only the useful, clearly named items */
(function () {
    var names = {remove: 'Delete Selected', massUpdate: 'Update Selected', export: 'Export Selected'};
    function tidy(menu) {
        var $ = window.jQuery;
        $(menu).children('li').each(function () {
            var a = $(this).children('a[data-action]').first(), act = a.attr('data-action');
            if (/convertcurrency|recalculateformula/i.test(act || '') || /^(convert currency|recalculate formula)$/i.test($(this).text().trim())) { $(this).hide(); return; }
            if (names[act] && !a.attr('data-hk')) { a.attr('data-hk', 1).text(names[act]); }
        });
        var prevDivider = true, last = null;
        $(menu).children('li:visible').each(function () {
            var d = $(this).hasClass('divider');
            if (d && prevDivider) { $(this).hide(); } else { prevDivider = d; if (d) { last = $(this); } }
        });
        if (prevDivider && last) { last.hide(); }
    }
    var n = 0;
    (function t() {
        if (window.jQuery && !window.__hkAM) {
            window.__hkAM = true;
            window.jQuery(document).on('shown.bs.dropdown', function (e) {
                var m = window.jQuery(e.target).find('>.dropdown-menu').first();
                if (m.find('a[data-action="massUpdate"],a[data-action="remove"]').length) { tidy(m[0]); }
            });
        } else if (!window.__hkAM && n++ < 40) { setTimeout(t, 500); }
    })();
})();

/* hide empty side panels (e.g. a bar left over after Assigned User / Followers were removed) */
setInterval(function () {
    var p = document.querySelectorAll('.record .side .panel');
    for (var i = 0; i < p.length; i++) {
        var e = p[i];
        if (e.style.display !== 'none' && e.offsetHeight > 0 && e.offsetHeight < 40 && !e.querySelector('.panel-heading .panel-title')) { e.style.display = 'none'; }
    }
}, 700);
