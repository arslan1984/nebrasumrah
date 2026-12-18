define('custom:views/c-room/list2', ['views/list'], function (Dep) {

    return Dep.extend({

        hotels: null,
        cityTab: '',
        hotelTab: '',

        setup: function () {
            Dep.prototype.setup.call(this);

            this.hotels = [];

            try {
                this.collection.orderBy = 'hotelName';
                this.collection.order = 'asc';
            } catch (e) {}

            var self = this;

            this.hkCss();
            this.loadBeds();
            this.loadStats();

            var orig = this.searchManager.getWhere.bind(this.searchManager);

            this.searchManager.getWhere = function () {
                var w = orig() || [];

                if (self.hotelTab) {
                    w = w.concat([{type: 'equals', attribute: 'hotelId', value: self.hotelTab}]);
                } else if (self.cityTab) {
                    var ids = self.hotelsOf(self.cityTab).map(function (h) { return h.id; });
                    w = w.concat([{type: 'in', attribute: 'hotelId', value: ids.length ? ids : ['none']}]);
                }

                return w;
            };

            try {
                var cached = JSON.parse(window.localStorage.getItem('hkRoomHotels') || 'null');

                if (cached && cached.length) {
                    self.hotels = cached;
                    setTimeout(function () { self.renderBar(); }, 0);
                }
            } catch (e) {}

            setTimeout(function () {
                (window.hkFetchAll || Espo.Ajax.getRequest.bind(Espo.Ajax))('CHotel', {maxSize: 200, select: 'name,city', orderBy: 'name', order: 'asc'}).then(function (r) {
                    self.hotels = (r.list || []).map(function (h) {
                        return {id: h.id, name: h.name, city: self.cityOf(h)};
                    });

                    try {
                        window.localStorage.setItem('hkRoomHotels', JSON.stringify(self.hotels));
                    } catch (e) {}

                    self.renderBar();
                });
            }, 400);
        },

        cityOf: function (h) {
            var t = ((h.city || '') + ' ' + (h.name || '')).toLowerCase();

            if (/mak|mec/.test(t)) { return 'Makkah'; }
            if (/madin|medin|hamouda|nebras|nebras/.test(t)) { return 'Madinah'; }

            return 'Other';
        },

        hotelsOf: function (city) {
            return this.hotels.filter(function (h) { return h.city === city; });
        },

        afterRender: function () {
            Dep.prototype.afterRender.call(this);
            if (this._mo) { this._mo.disconnect(); this._mo = null; }
            this.$el.addClass('hk-rooms');
            this.renderBar();
            this.watchRows();
        },

        palette: ['#2f80ed', '#e67e22', '#27ae60', '#9b59b6', '#e74c3c', '#16a085', '#d4a017', '#e84393', '#0097a7', '#6d4c41', '#7f8c8d', '#3f51b5'],

        colorOf: function (hotelId) {
            if (!hotelId) { return '#999999'; }

            var h = 0, k = String(hotelId);

            for (var i = 0; i < k.length; i++) { h = (h * 31 + k.charCodeAt(i)) >>> 0; }

            return this.palette[h % this.palette.length];
        },

        bedInfo: null,

        loadBeds: function () {
            var self = this;

            try {
                var c = JSON.parse(window.sessionStorage.getItem('hkRoomBeds') || 'null');

                if (c) { this.bedInfo = c; }
            } catch (e) {}

            $.getJSON('?entryPoint=roomBeds&r=' + Date.now()).done(function (r) {
                self.bedInfo = r.rooms || {};

                try { window.sessionStorage.setItem('hkRoomBeds', JSON.stringify(self.bedInfo)); } catch (e) {}

                self.colorRows();
            });
        },

        loadStats: function () {
            var self = this;

            try {
                var c = JSON.parse(window.sessionStorage.getItem('hkRoomStats') || 'null');

                if (c) { this.stats = c; }
            } catch (e) {}

            Espo.Ajax.getRequest('HotelKurki/RoomStats').then(function (r) {
                self.stats = r;

                try { window.sessionStorage.setItem('hkRoomStats', JSON.stringify(r)); } catch (e) {}

                self.renderStats();
            }).catch(function () {});
        },

        renderStats: function () {
            var st = this.stats, $t = this.$el.find('.hk-room-tabs').first();

            if (!st || !$t.length) { return; }

            this.$el.find('.hk-room-stats').remove();

            var tiles = [
                ['', 'Total rooms', st.total, '#0a2c55'],
                ['available', 'Available', st.available, '#1f9d57'],
                ['occupied', 'Occupied', st.occupied, '#2f6fe0'],
                ['reserved', 'Reserved', st.reserved, '#e08a1e'],
                ['cleaning', 'Cleaning', st.cleaning, '#8e5bd6'],
                ['blocked', 'Out of order', st.blocked, '#d64545']
            ];

            $t.before('<div class="hk-room-stats">' + tiles.map(function (t) {
                return '<a class="hk-rs" data-f="' + t[0] + '" style="--c:' + t[3] + '"><b>' + (t[2] == null ? '–' : t[2]) + '</b><span>' + t[1] + '</span></a>';
            }).join('') + '</div>');

            this.$el.find('.hk-rs').on('click', function () {
                var f = $(this).attr('data-f');

                window.location.hash = '#CRoom' + (f ? '/list/primaryFilter=' + f : '');
            });
        },

        hkCss: function () {
            var css = '.hk-room-stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:0 0 12px}' +
                '.hk-rs{display:block;cursor:pointer;background:#fff;border:1px solid #e3eaf4;border-top:3px solid var(--c);border-radius:12px;padding:9px 14px;box-shadow:0 3px 10px rgba(8,34,68,.06);text-decoration:none!important}' +
                '.hk-rs:hover{transform:translateY(-2px);box-shadow:0 8px 18px rgba(8,34,68,.12)}' +
                '.hk-rs b{display:block;font-size:22px;line-height:1.2;color:var(--c);font-weight:800}' +
                '.hk-rs span{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5f7391}' +
                '.hk-room-tabs .hk-tab{border-radius:99px!important;padding:5px 14px!important;font-size:12.5px!important;border-width:1.5px!important;margin:0 6px 6px 0!important;box-shadow:none!important}' +
                '.hk-room-tabs .hk-avail{display:inline-block;margin:0 12px 6px 0;padding:6px 16px;border-radius:99px;background:linear-gradient(135deg,#0a2c55,#16438c);color:#f3d98b!important;font-weight:800;font-size:12.5px;text-decoration:none!important;box-shadow:0 4px 12px rgba(10,44,85,.25)}' +
                '.hk-room-tabs .hk-sub{display:flex;align-items:center;flex-wrap:wrap;margin-top:2px}.hk-room-tabs .hk-sub small{width:86px;font-weight:800;letter-spacing:.08em;color:#5f7391;opacity:1!important}' +
                '.hk-rooms .list-container table tbody tr td{transition:none!important;border-top:1px solid rgba(255,255,255,.7)!important}' +
                '.hk-rooms .list-container table tbody tr:hover td{background-image:linear-gradient(rgba(10,44,85,.05),rgba(10,44,85,.05))}' + /* no filter here: a filter on the cell makes the row menu open in the wrong place */
                '.hk-rooms td[data-name="hotel"]{font-weight:700;color:#0a2c55}' +
                '.hk-pill{display:inline-block;padding:3px 12px;border-radius:99px;font-size:11.5px;font-weight:800;letter-spacing:.03em}' +
                '.hk-pill.available{background:#dcf5e6;color:#14753f}.hk-pill.occupied{background:#dbe8ff;color:#1b4fb3}.hk-pill.reserved{background:#fff0d6;color:#a35f00}' +
                '.hk-pill.cleaning{background:#ece2fb;color:#6a3fb5}.hk-pill.blocked,.hk-pill.outoforder{background:#fde2e2;color:#b42323}' +
                '@media(max-width:900px){.hk-room-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}';
            var st = document.getElementById('hk-rooms-css');

            if (!st) {
                st = document.createElement('style');
                st.id = 'hk-rooms-css';
                document.head.appendChild(st);
            }

            if (st.textContent !== css) { st.textContent = css; }
        },

        colorRows: function () {
            var self = this;

            if (!this.collection) { return; }

            this.collection.models.forEach(function (m) {
                var $tr = self.$el.find('tr[data-id="' + m.id + '"]');

                if (!$tr.length) { return; }

                var c = self.colorOf(m.get('hotelId'));

                $tr.children('td').css({'background-color': c + '2e'});
                $tr.children('td').first().css({'box-shadow': 'inset 6px 0 0 ' + c});
                

                var $s = $tr.find('td[data-name="roomStatus"]');

                if ($s.length && !$s.find('.hk-pill').length) {
                    var tx = $s.text().trim();

                    if (tx) {
                        $s.html('<span class="hk-pill ' + tx.toLowerCase().replace(/[^a-z]/g, '') + '">' + $('<div>').text(tx).html() + '</span>');
                    }
                }

                var b = self.bedInfo && self.bedInfo[m.id];

                if (b && b.cap > 0) {
                    var $cell = $tr.find('td.cell').eq(1).length ? $tr.find('td.cell').eq(1) : $tr.children('td').eq(1);
                    var txt = b.used > 0
                        ? b.used + ' of ' + b.cap + ' beds taken' + (b.kind && b.kind !== 'No Sharing' ? ' · ' + b.kind.replace(' Sharing', '').replace('Family Sharing', 'Family') : '')
                        : b.cap + ' beds free' + (b.sharing && b.sharing !== 'No Sharing' ? ' · ' + b.sharing : '');
                    var col = b.used === 0 ? '#1b7f3b' : (b.free === 0 ? '#b3261e' : '#b45309');

                    var $old = $tr.find('.hk-beds');

                    if ($old.length === 1 && $old.text() === txt && $old.attr('data-c') === col) { return; }

                    $old.remove();
                    $cell.append('<div class="hk-beds" data-c="' + col + '" style="font-size:11.5px;font-weight:700;color:' + col + ';margin-top:2px">' + $('<div>').text(txt).html() + '</div>');
                }
            });
        },

        watchRows: function () {
            var self = this;
            var el = this.$el[0];

            if (!el || this._mo) { return; }

            this._mo = new MutationObserver(function () {
                if (self._raf) { return; }

                self._raf = window.requestAnimationFrame(function () { self._raf = 0; self.colorRows(); if (self._mo) { self._mo.takeRecords(); } });
            });
            this._mo.observe(el, {childList: true, subtree: true});
            this.colorRows();
        },

        onRemove: function () {
            if (this._mo) { this._mo.disconnect(); }
            Dep.prototype.onRemove && Dep.prototype.onRemove.call(this);
        },

        renderBar: function () {
            var $c = this.$el.find('.list-container').first();

            if (!$c.length) { return; }

            this.$el.find('.hk-room-tabs').remove();

            var self = this;
            var esc = function (s) { return $('<div>').text(s == null ? '' : s).html(); };
            var btn = function (key, label, active, kind, color) {
                var st = 'margin:0 6px 6px 0;font-weight:600;border:2px solid ' + color + ';' +
                    (active ? 'background:' + color + ';color:#fff;' : 'background:#fff;color:' + color + ';');

                return '<button type="button" class="btn hk-tab" data-kind="' + kind + '" data-key="' + esc(key) + '" style="' + st + '">' + esc(label) + '</button>';
            };

            var none = !this.cityTab && !this.hotelTab;
            var html = '<div class="hk-room-tabs" style="margin:0 0 12px 0">' +
                '<div><a class="hk-avail" target="_blank" href="?entryPoint=roomAvailability"><span class="fas fa-calendar-check"></span> Date-wise Availability</a>' + btn('', 'All hotels', none, 'city', '#1f2d3d') +
                btn('Makkah', 'Makkah (' + this.hotelsOf('Makkah').length + ')', this.cityTab === 'Makkah' && !this.hotelTab, 'city', '#0b5d3b') +
                btn('Madinah', 'Madinah (' + this.hotelsOf('Madinah').length + ')', this.cityTab === 'Madinah' && !this.hotelTab, 'city', '#7a4b00') + '</div>';

            ['Makkah', 'Madinah', 'Other'].forEach(function (city) {
                var list = self.hotelsOf(city);

                if (!list.length) { return; }

                html += '<div class="hk-sub"><small style="text-transform:uppercase">' + city + '</small>' +
                    list.map(function (h) {
                        return btn(h.id, h.name, self.hotelTab === h.id, 'hotel', self.colorOf(h.id));
                    }).join('') + '</div>';
            });

            html += '</div>';

            $c.before(html);

            this.$el.find('.hk-room-tabs .hk-tab').on('click', function () {
                var kind = $(this).data('kind'), key = String($(this).data('key'));

                if (kind === 'city') { self.cityTab = key; self.hotelTab = ''; } else { self.hotelTab = key; self.cityTab = ''; }

                self.collection.where = self.searchManager.getWhere();
                self.collection.offset = 0;
                self.collection.reset();
                self.collection.fetch().then(function () { self.renderBar(); self.colorRows(); });
                self.renderBar();
            });

            this.renderStats();
            this.watchRows();
        }
    });
});
