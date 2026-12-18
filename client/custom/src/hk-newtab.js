/* Reports and other pages that are not part of the CRM screen (?entryPoint=...) open in a new browser tab, so the CRM stays where it is. */
(function () {
    function target(element) {
        if (!element || !element.closest) {
            return null;
        }

        var a = element.closest('a[href*="entryPoint="]');

        if (a) {
            return a.getAttribute('href');
        }

        /* any link to another website (links typed into notes and text fields) opens in a new tab as well */
        var ext = element.closest('a[href^="http://"], a[href^="https://"]');

        if (ext && ext.hostname && ext.hostname !== window.location.hostname) {
            return ext.href;
        }

        var d = element.closest('[data-url*="entryPoint="]');

        return d ? d.getAttribute('data-url') : null;
    }

    document.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) {
            return;
        }

        var url = target(event.target);

        if (!url) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        window.open(url, '_blank');
    }, true);
})();

/* browser tab icon: the Nebras emblem */
(function () {
    function setIcon() {
        var head = document.head;

        if (!head) {
            return;
        }

        Array.prototype.forEach.call(head.querySelectorAll('link[rel*="icon"]:not([data-hk-icon])'), function (l) {
            l.parentNode.removeChild(l);
        });

        if (!head.querySelector('link[data-hk-icon]')) {
            var link = document.createElement('link');

            link.rel = 'icon';
            link.type = 'image/png';
            link.href = '/?entryPoint=hkFavicon';
            link.setAttribute('data-hk-icon', '1');
            head.appendChild(link);
        }
    }

    setIcon();
    document.addEventListener('DOMContentLoaded', setIcon);
    [500, 1500, 4000].forEach(function (t) {
        window.setTimeout(setIcon, t);
    });
})();

/* footer: "© <year> NebrasCRM" instead of the EspoCRM line */
(function () {
    function fixFooter() {
        Array.prototype.forEach.call(document.querySelectorAll('p.credit'), function (p) {
            if (p.getAttribute('data-hk') === '1') {
                return;
            }

            p.setAttribute('data-hk', '1');
            p.textContent = '© ' + new Date().getFullYear() + ' NebrasCRM';
        });
    }

    function start() {
        fixFooter();
        new MutationObserver(fixFooter).observe(document.body, {childList: true, subtree: true});
    }

    if (document.body) {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start);
    }
})();

/* Loads EVERY record of a list in pages of 200 (the server never allows more per request), so dropdowns keep working with thousands of agents, hotels, IATA codes. */
window.hkFetchAll = function (entity, params) {
    var size = 200;
    var all = [];

    var step = function (offset) {
        return Espo.Ajax.getRequest(entity, Object.assign({}, params || {}, {maxSize: size, offset: offset})).then(function (r) {
            var list = (r && r.list) || [];

            all = all.concat(list);

            var total = r && r.total !== undefined ? r.total : all.length;

            if (list.length < size || all.length >= total || all.length >= 20000) {
                return {list: all, total: total};
            }

            return step(offset + size);
        });
    };

    return step(0);
};

/* daily automatic backup: a signed-in browser asks once an hour; the server only makes a backup when the last one is older than 20 hours */
(function () {
    var key = 'hkBackupCheck';

    var check = function () {
        try {
            if (!window.Espo || !document.getElementById('navbar')) {
                return;
            }

            var last = parseInt(window.localStorage.getItem(key) || '0', 10);

            if (Date.now() - last < 3600000) {
                return;
            }

            window.localStorage.setItem(key, String(Date.now()));
            fetch('?entryPoint=hkBackup&auto=1', {credentials: 'same-origin'}).catch(function () {});
        } catch (e) {}
    };

    setTimeout(check, 25000);
    setInterval(check, 3600000);
})();

/* ===== Data tools on every list: small golden "Import / Export" menu (CSV export, CSV import, template, format guide) ===== */
(function () {
    var cache = {};
    var SKIP_SCOPES = {Import: 1, Home: 1, Stream: 1, Calendar: 1, Admin: 1, Preferences: 1, Notification: 1, Role: 1, User: 1};
    /* the Import / Export button only appears on lists where loading or exporting a file makes sense */
    var DATA_SCOPES = {CHotel: 1, CRoom: 1, CGuest: 1, CTravelAgent: 1, CIata: 1, CSupplier: 1, CFlight: 1, CSector: 1, CTransportRoute: 1, CTransportType: 1, CTransportRate: 1,
        CRateCard: 1, CServiceRate: 1, CHotelVoucher: 1, CBooking: 1, CTransport: 1, CPayment: 1, CSupplierPayment: 1};
    var SKIP_TYPES = {linkMultiple: 1, attachmentMultiple: 1, image: 1, file: 1, map: 1, jsonObject: 1, linkParent: 1, foreign: 0, personName: 0};
    var AUTO = {id: 1, createdAt: 1, modifiedAt: 1, createdBy: 1, modifiedBy: 1, streamUpdatedAt: 1, deleted: 1, assignedUser: 1, teams: 1};

    function load() {
        if (cache.md) {
            return Promise.resolve(cache);
        }

        return Promise.all([Espo.Ajax.getRequest('Metadata'), Espo.Ajax.getRequest('I18n')]).then(function (r) {
            cache.md = r[0];
            cache.i18n = r[1];

            return cache;
        });
    }

    function label(entity, name) {
        var f = ((cache.i18n[entity] || {}).fields || {})[name];

        return f || name.replace(/([A-Z])/g, ' $1').replace(/^./, function (c) { return c.toUpperCase(); });
    }

    function columns(entity, forTemplate) {
        var defs = (cache.md.entityDefs[entity] || {}).fields || {};
        var cols = [];

        Object.keys(defs).forEach(function (name) {
            var d = defs[name];

            if (!d || d.disabled || d.utility || d.exportDisabled || SKIP_TYPES[d.type] || (d.notStorable && d.type !== 'link' && d.type !== 'foreign')) {
                return;
            }

            if (forTemplate && (AUTO[name] || d.readOnly || d.notStorable || d.type === 'foreign' || d.importDisabled)) {
                return;
            }

            if (!forTemplate && (name === 'deleted')) {
                return;
            }

            var attr = d.type === 'link' ? name + 'Name' : name;

            cols.push({name: name, attr: attr, type: d.type, def: d, label: label(entity, name) + (d.type === 'link' ? ' (name)' : '')});

            if (d.type === 'currency') {
                cols.push({name: name, attr: name + 'Currency', type: 'currencyCode', def: d, label: label(entity, name) + ' (currency)'});
            }
        });

        return cols;
    }

    function csv(rows) {
        return '﻿' + rows.map(function (r) {
            return r.map(function (v) {
                if (v === null || v === undefined) {
                    v = '';
                } else if (Array.isArray(v)) {
                    v = v.join('; ');
                } else if (typeof v === 'object') {
                    v = JSON.stringify(v);
                }

                return '"' + String(v).replace(/"/g, '""') + '"';
            }).join(',');
        }).join('\r\n');
    }

    function download(name, text) {
        var blob = new Blob([text], {type: 'text/csv;charset=utf-8'});
        var a = document.createElement('a');

        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        window.setTimeout(function () {
            URL.revokeObjectURL(a.href);
            document.body.removeChild(a);
        }, 500);
    }

    function stamp() {
        var d = new Date();
        var p = function (n) { return (n < 10 ? '0' : '') + n; };

        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }

    function toast(text) {
        try {
            Espo.Ui.notify(text, 'info', 4000);
        } catch (e) {}
    }

    function doExport(entity) {
        toast('Preparing export…');

        load().then(function () {
            var cols = columns(entity, false);

            return window.hkFetchAll(entity, {}).then(function (res) {
                var rows = [cols.map(function (c) { return c.label; })];

                res.list.forEach(function (rec) {
                    rows.push(cols.map(function (c) { return rec[c.attr]; }));
                });

                download(label(entity, 'name') && (cache.i18n.Global && cache.i18n.Global.scopeNamesPlural && cache.i18n.Global.scopeNamesPlural[entity] || entity).replace(/\s+/g, '-') + '-' + stamp() + '.csv', csv(rows));
                toast(res.list.length + ' records exported');
            });
        }).catch(function () {
            toast('Export failed');
        });
    }

    function example(c) {
        var d = c.def;

        switch (c.type) {
            case 'date': return '2026-12-31';
            case 'datetime': return '2026-12-31 14:00:00';
            case 'bool': return 'false';
            case 'int': return '1';
            case 'float': case 'currency': return '100.00';
            case 'currencyCode': return 'PKR';
            case 'enum': return (d.options && d.options[0]) || '';
            case 'link': return 'Exact name of an existing record';
            case 'email': return 'name@example.com';
            case 'phone': return '+920000000000';
            default: return 'text';
        }
    }

    function doTemplate(entity) {
        load().then(function () {
            var cols = columns(entity, true);

            download(entity + '-import-template.csv', csv([cols.map(function (c) { return c.label; }), cols.map(example)]));
        });
    }

    function doImport(entity) {
        try {
            window.sessionStorage.setItem('hkImportEntity', entity);
        } catch (e) {}

        window.location.hash = '#Import';
    }

    function guide(entity) {
        load().then(function () {
            var cols = columns(entity, true);
            var rows = cols.map(function (c) {
                var d = c.def;
                var note = d.type === 'enum' && d.options ? 'One of: ' + d.options.filter(Boolean).join(' / ') :
                    d.type === 'date' ? 'YYYY-MM-DD' : d.type === 'datetime' ? 'YYYY-MM-DD HH:MM:SS' : d.type === 'bool' ? 'true / false' :
                    d.type === 'link' ? 'Exact name of an existing record' : d.type === 'currencyCode' ? 'PKR or SAR' : '';

                return '<tr><td>' + c.label + '</td><td>' + (c.type === 'currencyCode' ? 'currency' : c.type) + '</td><td>' + (d.required ? 'Yes' : '') + '</td><td>' + note + '</td></tr>';
            }).join('');
            var old = document.getElementById('hk-guide');

            if (old) {
                old.remove();
            }

            var o = document.createElement('div');

            o.id = 'hk-guide';
            o.innerHTML = '<div class="hk-g-card"><div class="hk-g-head"><b>Import / Export format — ' + (cache.i18n.Global && cache.i18n.Global.scopeNamesPlural && cache.i18n.Global.scopeNamesPlural[entity] || entity) + '</b><span class="hk-g-x">&times;</span></div>' +
                '<div class="hk-g-body"><ol>' +
                '<li><b>File type:</b> CSV (comma separated), saved as <b>UTF-8</b>. Excel can open and save it (choose “CSV UTF-8”).</li>' +
                '<li><b>First row:</b> the column names. Use “Download template” to get the exact columns.</li>' +
                '<li><b>Dates:</b> YYYY-MM-DD. <b>Date and time:</b> YYYY-MM-DD HH:MM:SS. <b>Numbers:</b> plain digits, “.” as the decimal mark, no thousand separators.</li>' +
                '<li><b>Links</b> (agent, hotel, guest…): write the exact name of a record that already exists.</li>' +
                '<li><b>Choice fields:</b> use one of the allowed values listed below, spelled exactly.</li>' +
                '<li><b>Import:</b> press “Import from CSV”, the entity is preselected → choose the file → keep “Header row” ticked → map the columns → run. Each import can be reviewed and reverted from Import Results.</li>' +
                '<li><b>Export:</b> “Export to CSV” downloads all records of this list in the same format, so an exported file can be corrected and imported again.</li></ol>' +
                '<table><thead><tr><th>Column</th><th>Type</th><th>Required</th><th>Allowed values / format</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
            o.addEventListener('click', function (e) {
                if (e.target === o || e.target.className === 'hk-g-x') {
                    o.remove();
                }
            });
            document.body.appendChild(o);
        });
    }

    var css = document.createElement('style');

    css.textContent =
        '.hk-data{position:relative;display:inline-block;margin-right:8px;vertical-align:middle}' +
        '.hk-data-btn{height:30px;padding:0 12px;border-radius:8px;border:1px solid #c9a24f;background:linear-gradient(180deg,#efd187,#d9b25f);color:#10243f;font-size:12px;font-weight:800;letter-spacing:.2px;cursor:pointer;box-shadow:0 2px 6px rgba(150,110,20,.25);line-height:28px}' +
        '.hk-data-btn:hover{filter:brightness(1.06)}' +
        '.hk-data-menu{display:none;position:absolute;right:0;top:34px;z-index:1050;min-width:210px;background:#fff;border:1px solid #e6d9b5;border-radius:10px;box-shadow:0 10px 28px rgba(16,36,63,.18);padding:6px}' +
        '.hk-data.open .hk-data-menu{display:block}' +
        '.hk-data-menu a{display:block;padding:8px 12px;border-radius:7px;font-size:13px;font-weight:600;color:#10243f!important;cursor:pointer;text-decoration:none!important;white-space:nowrap}' +
        '.hk-data-menu a:hover{background:#fbf3dc}' +
        '#hk-guide{position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:3000;display:flex;align-items:center;justify-content:center}' +
        '.hk-g-card{background:#fff;border-radius:14px;width:min(900px,92vw);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}' +
        '.hk-g-head{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;background:#0a2c55;color:#fff;border-bottom:4px solid #d9b25f;font-size:15px}' +
        '.hk-g-x{font-size:26px;cursor:pointer;line-height:1;color:#d9b25f}' +
        '.hk-g-body{padding:16px 22px;overflow:auto;font-size:13px;color:#23395a}.hk-g-body ol{padding-left:18px;margin-bottom:14px}.hk-g-body li{margin-bottom:6px;line-height:1.5}' +
        '.hk-g-body table{width:100%;border-collapse:collapse}.hk-g-body th{background:#f3f6fb;text-align:left;padding:7px 9px;font-size:11px;text-transform:uppercase;color:#5a6f89}.hk-g-body td{padding:6px 9px;border-bottom:1px solid #edf1f7}';
    document.head.appendChild(css);

    document.addEventListener('click', function (e) {
        var wrap = e.target.closest ? e.target.closest('.hk-data') : null;

        Array.prototype.forEach.call(document.querySelectorAll('.hk-data.open'), function (d) {
            if (d !== wrap) {
                d.classList.remove('open');
            }
        });

        if (!wrap) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        if (e.target.closest('.hk-data-btn')) {
            wrap.classList.toggle('open');

            return;
        }

        var item = e.target.closest('[data-hk]');

        if (item) {
            wrap.classList.remove('open');

            var entity = wrap.getAttribute('data-entity');
            var act = item.getAttribute('data-hk');

            ({export: doExport, import: doImport, template: doTemplate, guide: guide})[act](entity);
        }
    }, true);

    function inject() {
        var m = /^#([A-Za-z]+)(\?.*)?$/.exec(window.location.hash || '');

        if (!m || SKIP_SCOPES[m[1]] || !DATA_SCOPES[m[1]] || !window.Espo || !Espo.Ajax) {
            return;
        }

        var header = document.querySelector('.page-header');

        if (!header || !document.querySelector('.list-container') || header.querySelector('.hk-data')) {
            return;
        }

        var entity = m[1];

        load().then(function () {
            var sc = cache.md.scopes[entity];

            if (!sc || !sc.entity || header.querySelector('.hk-data') || window.location.hash.indexOf('#' + entity) !== 0) {
                return;
            }

            var box = document.createElement('div');

            box.className = 'hk-data';
            box.setAttribute('data-entity', entity);
            box.innerHTML = '<button type="button" class="hk-data-btn">&#8645; Import / Export</button><div class="hk-data-menu">' +
                '<a data-hk="export">&#11015; Export to CSV</a>' +
                (sc.importable !== false ? '<a data-hk="import">&#11014; Import from CSV</a><a data-hk="template">&#128196; Download template</a>' : '') +
                '<a data-hk="guide">&#9432; Format guide</a></div>';

            var create = header.querySelector('[data-action="create"]');
            var holder = create ? create.parentNode : header.querySelector('.header-buttons');

            if (create && holder) {
                holder.insertBefore(box, create);
            } else if (holder) {
                holder.insertBefore(box, holder.firstChild);
            } else {
                header.appendChild(box);
            }
        });
    }

    /* on the Import page: preselect the entity chosen on the list */
    function preselect() {
        if (window.location.hash !== '#Import') {
            return;
        }

        var entity = null;

        try {
            entity = window.sessionStorage.getItem('hkImportEntity');
        } catch (e) {}

        var sel = document.querySelector('select[data-name="entityType"]');

        if (!entity || !sel || sel.getAttribute('data-hk-pre')) {
            return;
        }

        sel.setAttribute('data-hk-pre', '1');

        if (sel.selectize) {
            sel.selectize.setValue(entity);
        } else {
            sel.value = entity;
            sel.dispatchEvent(new Event('change', {bubbles: true}));
        }

        try {
            window.sessionStorage.removeItem('hkImportEntity');
        } catch (e) {}
    }

    window.setInterval(function () {
        try {
            inject();
            preselect();
        } catch (e) {}
    }, 700);
})();

/* ===== Booking jobs run from the open CRM (no server scheduled task needed): check-in/out and room status ===== */
(function () {
    function ping() {
        try {
            if (!window.Espo || !document.querySelector('#main, .page-header, .navbar') || document.hidden) {
                return;
            }

            fetch('?entryPoint=runJobs', {credentials: 'same-origin'}).catch(function () {});
        } catch (e) {}
    }

    window.setTimeout(ping, 8000);
    window.setInterval(ping, 60000);
})();

/* ===== Voucher: "hotel full" proposal card (accept one of the available hotels / reject) ===== */
(function () {
    var CARD = 'hk-proposal';
    var css = document.createElement('style');

    css.textContent =
        '#hk-proposal{margin:0 0 16px;border:1px solid #efc7c0;border-left:6px solid #c62828;border-radius:12px;background:#fff7f5;padding:14px 18px;box-shadow:0 6px 18px rgba(198,40,40,.10)}' +
        '#hk-proposal h4{margin:0 0 4px;font-size:15px;color:#a21f1f;font-weight:800}' +
        '#hk-proposal .sub{font-size:12px;color:#5f4b48;margin-bottom:10px}' +
        '#hk-proposal table{width:100%;border-collapse:collapse;background:#fff;border-radius:8px;overflow:hidden;margin-bottom:6px}' +
        '#hk-proposal th{background:#f6ece9;font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#7a5b56;text-align:left;padding:7px 9px}' +
        '#hk-proposal td{font-size:12.5px;padding:8px 9px;border-top:1px solid #f1e3e0;vertical-align:middle}' +
        '#hk-proposal .up{color:#c62828;font-weight:700}#hk-proposal .down{color:#1b8a5a;font-weight:700}' +
        '#hk-proposal button{font:inherit;font-size:11.5px;font-weight:700;padding:5px 10px;border-radius:7px;border:0;cursor:pointer;margin:2px 4px 2px 0}' +
        '#hk-proposal .acc{background:#0a2c55;color:#fff}#hk-proposal .keep{background:#d9b25f;color:#10243f}#hk-proposal .rej{background:#fff;color:#a21f1f;border:1px solid #d9a9a2}' +
        '#hk-proposal .row-h{font-weight:700;color:#0d2748;margin:8px 0 4px}';
    document.head.appendChild(css);

    function esc(s) {
        return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; });
    }

    function money(v, cur) {
        return v === null || v === undefined ? 'not in rate sheet' : Number(v).toLocaleString('en-US', {maximumFractionDigits: 2}) + ' ' + cur;
    }

    function diff(v, cur) {
        if (v === null || v === undefined) {
            return '<span class="s">unknown</span>';
        }

        return '<span class="' + (v > 0 ? 'up' : 'down') + '">' + (v > 0 ? '+' : '') + Number(v).toLocaleString('en-US', {maximumFractionDigits: 2}) + ' ' + cur + '</span>';
    }

    function call(id, query) {
        return fetch('?entryPoint=hotelProposal&voucher=' + encodeURIComponent(id) + '&' + query, {credentials: 'same-origin'}).then(function (r) {
            return r.json().catch(function () { return {ok: false, message: 'Could not save (' + r.status + ')'}; });
        });
    }

    function render(id, p) {
        var html = '<h4>Hotel full - choose an available hotel</h4><div class="sub">This voucher stays <b>Pending</b>; nothing is posted to accounts and no booking is made until one hotel is accepted. Accept it only after the agent / customer agrees.</div>';

        p.items.forEach(function (it) {
            if (it.done) {
                return;
            }

            html += '<div class="row-h">' + esc(it.hotelName) + ' is full &middot; ' + esc(it.checkIn) + ' to ' + esc(it.checkOut) + ' &middot; ' + esc(it.beds) + ' beds &middot; original ' + (it.originalRate > 0 ? money(it.originalRate, it.currency) + ' / room / night' : 'rate not set') + '</div>' +
                '<table><tr><th>Available hotel</th><th>Stars</th><th>Distance / location</th><th>Rooms free</th><th>Rate / night</th><th>Difference (total stay)</th><th></th></tr>';

            it.options.forEach(function (o) {
                html += '<tr><td><b>' + esc(o.name) + '</b></td><td>' + esc(o.stars) + '</td><td>' + (o.distance ? esc(o.distance) : '<span class="s">not entered - add it on the hotel</span>') + '</td><td>' + esc(o.rooms) + '</td>' +
                    '<td>' + money(o.rate, o.currency) + '</td><td>' + diff(o.diffTotal, o.currency) + '</td>' +
                    '<td style="white-space:nowrap"><button class="acc" data-h="' + esc(o.hotelId) + '" data-p="new">Accept at new price</button>' +
                    (it.originalRate > 0 ? '<button class="keep" data-h="' + esc(o.hotelId) + '" data-p="orig">Accept at original price</button>' : '') + '</td></tr>';
            });

            html += '</table>';
        });

        html += '<button class="rej" data-rej="1">Reject all (keep Pending)</button>';

        return html;
    }

    function inject() {
        var m = /^#CHotelVoucher\/view\/([A-Za-z0-9]+)/.exec(window.location.hash || '');
        var old = document.getElementById(CARD);

        if (!m || !window.Espo || !Espo.Ajax) {
            if (old) {
                old.remove();
            }

            return;
        }

        var id = m[1];
        var host = document.querySelector('.record') || document.querySelector('#main');

        if (!host || (old && old.getAttribute('data-id') === id && old.getAttribute('data-busy'))) {
            return;
        }

        Espo.Ajax.getRequest('CHotelVoucher/' + id).then(function (v) {
            var p = null;

            try {
                p = JSON.parse(v.hotelProposal || 'null');
            } catch (e) {}

            var card = document.getElementById(CARD);

            if (!p || p.status !== 'open') {
                if (card) {
                    card.remove();
                }

                return;
            }

            var key = JSON.stringify(p);

            if (card && card.getAttribute('data-key') === key && card.getAttribute('data-id') === id) {
                return;
            }

            if (!card) {
                card = document.createElement('div');
                card.id = CARD;
                host.insertBefore(card, host.firstChild);
            }

            card.setAttribute('data-id', id);
            card.setAttribute('data-key', key);
            card.innerHTML = render(id, p);

            Array.prototype.forEach.call(card.querySelectorAll('button'), function (b) {
                b.addEventListener('click', function () {
                    var rej = b.getAttribute('data-rej');
                    var q = rej ? 'do=reject' : 'do=accept&hotel=' + b.getAttribute('data-h') + '&price=' + b.getAttribute('data-p');

                    if (!window.confirm(rej ? 'Reject the proposal? The voucher stays Pending.' : 'Accept this hotel? The voucher hotel line changes, the voucher is approved and the booking is made.')) {
                        return;
                    }

                    card.setAttribute('data-busy', '1');
                    call(id, q).then(function (r) {
                        card.removeAttribute('data-busy');
                        Espo.Ui.notify(r.message || (r.ok ? 'Done' : 'Failed'), r.ok ? 'success' : 'error', 5000);

                        if (r.ok) {
                            window.setTimeout(function () { window.location.reload(); }, 800);
                        }
                    });
                });
            });
        }).catch(function () {});
    }

    window.setInterval(inject, 3000);
})();

/* The side-menu pop-up of a group (e.g. Accounts) must always fit on the screen: never cut off at the bottom. */
(function () {
    function fit() {
        var m = document.querySelector('#navbar .tabs .tab-group.open > ul.dropdown-menu, .tab-group.open > ul.dropdown-menu');

        if (!m || !m.offsetHeight) {
            return;
        }

        var vh = window.innerHeight, pad = 10;

        m.style.setProperty('max-height', (vh - pad * 2) + 'px', 'important');
        m.style.setProperty('overflow-y', 'auto', 'important');

        var top = m.getBoundingClientRect().top, h = m.getBoundingClientRect().height;

        if (top + h > vh - pad) {
            m.style.setProperty('top', Math.max(pad, vh - h - pad) + 'px', 'important');
        }
    }

    document.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('.tab-group')) {
            [0, 60, 200, 450].forEach(function (t) { window.setTimeout(fit, t); });
        }
    }, true);
})();
