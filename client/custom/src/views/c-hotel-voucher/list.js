define('custom:views/c-hotel-voucher/list', ['views/list'], function (ListView) {

    return class extends ListView {

        afterRender() {
            super.afterRender();

            this.buildFrontDesk();
            this.buildSortBar('CHotelVoucher', [['travelDate','Travel date'],['voucherDate','Voucher date'],['createdAt','Created on']], 'voucherDate', 'desc');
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

            this.$el.addClass('hk-voucher-list');
            this.$el.find('.hk-fd').remove();

            const hm = /primaryFilter=([A-Za-z]+)/.exec(window.location.hash || '');
            const active = (hm && hm[1]) || (this.collection && this.collection.data && this.collection.data.primaryFilter) || '';
            const tips = {
                draft: 'Vouchers saved but not yet sent for approval.',
                pending: 'Vouchers waiting for an approver.',
                approved: 'Approved vouchers.',
                cancelled: 'Cancelled vouchers.',
                createdToday: 'Vouchers created today.',
                byHand: 'Hotel is not set up in Hotel Kurki rooms, so no room or confirmation number was given automatically. Book it directly with the hotel, then enter the confirmation number on the voucher.',
                unpaid: 'Vouchers with a balance still to collect.',
                travelSoon: 'Vouchers whose travel date falls in the next 7 days.'
            };

            const groups = [
                {
                    title: 'Voucher status', icon: 'fa-file-invoice', color: '#2f80ed', items: [
                        ['draft', 'Draft'], ['pending', 'Pending'], ['approved', 'Approved'], ['cancelled', 'Cancelled'], ['createdToday', 'Created today']
                    ]
                },
                {
                    title: 'Needs attention', icon: 'fa-exclamation-circle', color: '#e5484d', items: [
                        ['byHand', 'Book by hand', true], ['unpaid', 'Unpaid', true], ['travelSoon', 'Travel in 7 days']
                    ]
                }
            ];

            const html = '<div class="hk-fd">' + groups.map(g =>
                '<div class="hk-fd-group" style="--c:' + g.color + '"><div class="hk-fd-title"><span class="fas ' + g.icon + '"></span> ' + g.title + '</div><div class="hk-fd-items">' +
                g.items.map(i =>
                    '<a class="hk-fd-item' + (active === i[0] ? ' on' : '') + (i[2] ? ' warn' : '') + '" data-filter="' + i[0] + '" title="' + (tips[i[0]] || '') + '">' +
                    '<b data-count="' + i[0] + '">–</b><span>' + i[1] + '</span></a>'
                ).join('') + '</div></div>'
            ).join('') +
            '<a class="hk-fd-all' + (active ? '' : ' on') + '" data-filter="">All vouchers</a></div>' +
            '<style>' +
            '.hk-fd{display:flex;gap:12px;flex-wrap:wrap;align-items:stretch;margin:0 0 12px}' +
            '.hk-fd-group{flex:1 1 380px;background:#fff;border:1px solid #e3eaf4;border-radius:14px;padding:10px 12px;border-top:4px solid var(--c)}' +
            '.hk-fd-title{font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#0a2c55;margin-bottom:8px}' +
            '.hk-fd-title .fas{color:var(--c);margin-right:5px}' +
            '.hk-fd-items{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}' +
            '.hk-fd-item{display:block;text-align:center;padding:10px 6px;border-radius:10px;background:#f4f7fc;border:1px solid transparent;cursor:pointer;text-decoration:none!important;color:#35507a}' +
            '.hk-fd-item b{display:block;font-size:24px;font-weight:800;color:#0a2c55;line-height:1.1}' +
            '.hk-fd-item span{display:block;font-size:12.5px;font-weight:600;margin-top:3px}' +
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

            this.$el.find('.hk-fd-help').remove();

            const help = {
                byHand: ['fa-hand-paper', '#c2272d', '#fde8e8', 'Book hotel by hand', 'These vouchers have a hotel that is not set up in Hotel Kurki rooms, so the system could not give a room or confirmation number automatically. <b>What to do:</b> book the hotel directly (phone / hotel portal), then open the voucher and type the hotel confirmation number on the hotel line. The voucher is still saved and can be approved &ndash; only the hotel confirmation is missing.'],
                unpaid: ['fa-coins', '#a35f00', '#fff4dc', 'Unpaid', 'Vouchers with a balance still to collect from the agent or customer.'],
                travelSoon: ['fa-plane-departure', '#1b4fb3', '#e6efff', 'Travel in 7 days', 'Vouchers whose travel date is within the next 7 days &ndash; check hotel, transport and payment are ready.']
            }[active];

            if (help) {
                this.$el.find('.hk-fd').first().before('<div class="hk-fd-help" style="display:flex;gap:12px;align-items:flex-start;margin:0 0 12px;padding:12px 16px;border-radius:12px;background:' + help[2] + ';border-left:5px solid ' + help[1] + ';color:#26364f;font-size:13.5px;line-height:1.5"><span class="fas ' + help[0] + '" style="color:' + help[1] + ';font-size:20px;margin-top:2px"></span><div><b style="color:' + help[1] + ';font-size:14px">' + help[3] + '</b><br>' + help[4] + '</div></div>');
            }

            this.$el.find('.hk-fd [data-filter]').on('click', e => {
                const f = e.currentTarget.getAttribute('data-filter');

                window.location.hash = f ? '#CHotelVoucher/list/primaryFilter=' + f : '#CHotelVoucher';
            });

            const paint = r => {
                this.$el.find('.hk-fd [data-count]').each((i, el) => {
                    const v = r ? r[el.getAttribute('data-count')] : undefined;

                    el.textContent = v === undefined ? '–' : String(v);
                });
            };

            /* last known numbers show at once; fresh ones come in one light request after the list itself has loaded */
            try {
                paint(JSON.parse(window.localStorage.getItem('hkVoucherCounts') || 'null'));
            } catch (e) {}

            clearTimeout(this._hkCountTimer);

            this._hkCountTimer = setTimeout(() => {
                Espo.Ajax.getRequest('HotelKurki/VoucherCounts').then(r => {
                    paint(r);

                    try {
                        window.localStorage.setItem('hkVoucherCounts', JSON.stringify(r));
                    } catch (e) {}
                }).catch(() => {});
            }, 700);
        }
    };
});
