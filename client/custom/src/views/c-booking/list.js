define('custom:views/c-booking/list', ['views/list'], function (ListView) {

    return class extends ListView {

        afterRender() {
            super.afterRender();

            this.buildFrontDesk();
            this.buildSortBar('CBooking', [['checkIn','Check-in date'],['checkOut','Check-out date'],['createdAt','Booked on']], 'checkIn', 'asc');
        }

        buildSortBar(entity, fields, defField, defOrder) {
            this.$el.find('.hk-sort').remove();

            const key = 'hkSort' + entity;
            let saved = null;

            try { saved = JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (e) {}

            const cur = {
                f: (this.collection && this.collection.orderBy) || (saved && saved.f) || defField,
                o: (this.collection && this.collection.order) || (saved && saved.o) || defOrder
            };

            const opts = fields.map(x => '<option value="' + x[0] + '"' + (cur.f === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('');
            const html = '<div class="hk-sort"><span class="hk-sort-l"><span class="fas fa-arrow-down-wide-short"></span> Sort by date</span>' +
                '<select class="hk-sort-f">' + opts + '</select>' +
                '<a class="hk-sort-o' + (cur.o === 'asc' ? ' on' : '') + '" data-o="asc"><span class="fas fa-arrow-up"></span> Oldest first</a>' +
                '<a class="hk-sort-o' + (cur.o !== 'asc' ? ' on' : '') + '" data-o="desc"><span class="fas fa-arrow-down"></span> Newest first</a></div>' +
                '<style>.hk-sort{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px;background:#fff;border:1px solid #e3eaf4;border-radius:12px;padding:8px 12px}' +
                '.hk-sort-l{font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#0a2c55;margin-right:6px}' +
                '.hk-sort-f{border:1px solid #cfd9ea;border-radius:8px;padding:5px 8px;background:#f4f7fc;color:#0a2c55;font-weight:600;cursor:pointer}' +
                '.hk-sort-o{padding:6px 12px;border-radius:99px;background:#eaf0fa;color:#0a2c55!important;font-weight:700;font-size:12px;cursor:pointer;text-decoration:none!important}' +
                '.hk-sort-o.on{background:#0a2c55;color:#fff!important}</style>';

            const anchor = this.$el.find('.list-container').first();

            if (anchor.length) { anchor.before(html); } else { this.$el.prepend(html); }

            const apply = (f, o) => {
                try { window.localStorage.setItem(key, JSON.stringify({f: f, o: o})); } catch (e) {}

                this.collection.orderBy = f;
                this.collection.order = o;
                this.collection.offset = 0;
                this.collection.fetch();
                this.$el.find('.hk-sort-o').each((i, el) => el.classList.toggle('on', el.getAttribute('data-o') === o));
            };

            this.$el.find('.hk-sort-f').on('change', e => apply(e.currentTarget.value, this.collection.order || cur.o));
            this.$el.find('.hk-sort-o').on('click', e => apply(this.$el.find('.hk-sort-f').val(), e.currentTarget.getAttribute('data-o')));
        }

        buildFrontDesk() {
            if (!this.$el || !this.$el.length) {
                return;
            }

            this.$el.addClass('hk-booking-list');
            this.$el.find('.hk-fd').remove();

            const active = (this.collection && this.collection.data && this.collection.data.primaryFilter) || '';

            const groups = [
                {
                    title: 'Check-in', icon: 'fa-sign-in-alt', color: '#1faa6b', items: [
                        ['arrivalsToday', 'Today'], ['checkInTomorrow', 'Tomorrow'], ['checkInWeek', 'Next 7 days'],
                        ['checkInOverdue', 'Overdue', true], ['inHouse', 'In house']
                    ]
                },
                {
                    title: 'Check-out', icon: 'fa-sign-out-alt', color: '#f5a132', items: [
                        ['departuresToday', 'Today'], ['checkOutTomorrow', 'Tomorrow'], ['checkOutWeek', 'Next 7 days'],
                        ['checkOutOverdue', 'Overdue', true], ['checkedOut', 'Checked out']
                    ]
                }
            ];

            const html = '<div class="hk-fd">' + groups.map(g =>
                '<div class="hk-fd-group" style="--c:' + g.color + '"><div class="hk-fd-title"><span class="fas ' + g.icon + '"></span> ' + g.title + '</div><div class="hk-fd-items">' +
                g.items.map(i =>
                    '<a class="hk-fd-item' + (active === i[0] ? ' on' : '') + (i[2] ? ' warn' : '') + '" data-filter="' + i[0] + '">' +
                    '<b data-count="' + i[0] + '">–</b><span>' + i[1] + '</span></a>'
                ).join('') + '</div></div>'
            ).join('') +
            '<a class="hk-fd-all' + (active ? '' : ' on') + '" data-filter="">All bookings</a></div>' +
            '<style>' +
            '.hk-fd{display:flex;gap:12px;flex-wrap:wrap;align-items:stretch;margin:0 0 12px}' +
            '.hk-fd-group{flex:1 1 380px;background:#fff;border:1px solid #e3eaf4;border-radius:14px;padding:10px 12px;border-top:4px solid var(--c)}' +
            '.hk-fd-title{font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#0a2c55;margin-bottom:8px}' +
            '.hk-fd-title .fas{color:var(--c);margin-right:5px}' +
            '.hk-fd-items{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}' +
            '.hk-fd-item{display:block;text-align:center;padding:7px 4px;border-radius:10px;background:#f4f7fc;border:1px solid transparent;cursor:pointer;text-decoration:none!important;color:#35507a}' +
            '.hk-fd-item b{display:block;font-size:19px;font-weight:800;color:#0a2c55;line-height:1.1}' +
            '.hk-fd-item span{display:block;font-size:10.5px;font-weight:600;margin-top:2px}' +
            '.hk-fd-item:hover{border-color:var(--c);background:#fff}' +
            '.hk-fd-item.on{background:var(--c);color:#fff}.hk-fd-item.on b{color:#fff}' +
            '.hk-fd-item.warn b{color:#c2272d}.hk-fd-item.warn.on b{color:#fff}' +
            '.hk-fd-all{align-self:center;padding:8px 14px;border-radius:99px;background:#eaf0fa;color:#0a2c55!important;font-weight:700;font-size:12px;cursor:pointer;text-decoration:none!important}' +
            '.hk-fd-all.on{background:#0a2c55;color:#fff!important}' +
            '@media(max-width:700px){.hk-fd-items{grid-template-columns:repeat(3,minmax(0,1fr))}}' +
            '</style>';

            const anchor = this.$el.find('.list-container').first();

            if (anchor.length) {
                anchor.before(html);
            } else {
                this.$el.prepend(html);
            }

            this.$el.find('.hk-fd [data-filter]').on('click', e => {
                const f = e.currentTarget.getAttribute('data-filter');

                window.location.hash = f ? '#CBooking/list/primaryFilter=' + f : '#CBooking';
            });

            const els = this.$el.find('.hk-fd [data-count]').toArray();
            let cache = {};

            try {
                cache = JSON.parse(window.localStorage.getItem('hkBookingCounts') || '{}') || {};
            } catch (e) {}

            els.forEach(el => {
                const v = cache[el.getAttribute('data-count')];

                el.textContent = v === undefined ? '–' : String(v);
            });

            clearTimeout(this._hkCountTimer);

            /* one count at a time, after the list itself has loaded, so the server is never flooded */
            const next = i => {
                if (i >= els.length || !this.$el || !this.$el.length) {
                    return;
                }

                const f = els[i].getAttribute('data-count');

                Espo.Ajax.getRequest('CBooking', {primaryFilter: f, maxSize: 1, select: 'id'})
                    .then(r => {
                        const n = (r && r.total) || 0;

                        els[i].textContent = String(n);
                        cache[f] = n;

                        try {
                            window.localStorage.setItem('hkBookingCounts', JSON.stringify(cache));
                        } catch (e) {}
                    })
                    .catch(() => {})
                    .then(() => next(i + 1));
            };

            this._hkCountTimer = setTimeout(() => next(0), 700);
        }
    };
});
