define('custom:views/c-hotel/list2', ['views/list'], function (Dep) {
    return Dep.extend({
        hotels: null,
        cityTab: '',

        cityOf: function (h) {
            var t = ((h.city || '') + ' ' + (h.name || '')).toLowerCase();
            if (/mak|mec/.test(t)) { return 'Makkah'; }
            if (/madin|medin|hamouda|nebras/.test(t)) { return 'Madinah'; }
            return 'Other';
        },

        setup: function () {
            Dep.prototype.setup.call(this);
            this.hotels = [];
            var self = this, orig = this.searchManager.getWhere.bind(this.searchManager);

            this.searchManager.getWhere = function () {
                var w = orig() || [];
                if (self.cityTab) {
                    var ids = self.hotels.filter(function (h) { return h.city === self.cityTab; }).map(function (h) { return h.id; });
                    w = w.concat([{type: 'in', attribute: 'id', value: ids.length ? ids : ['none']}]);
                }
                return w;
            };

            this.wait(Espo.Ajax.getRequest('CHotel', {maxSize: 200, select: 'name,city', orderBy: 'name', order: 'asc'}).then(function (r) {
                self.hotels = (r.list || []).map(function (h) { return {id: h.id, name: h.name, city: self.cityOf(h)}; });
            }));
        },

        css: function () {
            if (document.getElementById('hk-hotel-tabs-css')) { return; }
            var s = document.createElement('style');
            s.id = 'hk-hotel-tabs-css';
            s.textContent = '.hk-hotel-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}' +
                '.hk-hotel-tabs .hk-tab{border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;border-radius:20px;padding:6px 16px;font-size:12px;font-weight:800;cursor:pointer}' +
                '.hk-hotel-tabs .hk-tab.on{background:#0b2a5b;color:#f3d98b;border-color:#0b2a5b}' +
                '.hk-city-tag{display:inline-block;margin-left:10px;border-radius:12px;padding:1px 9px;font-size:10px;font-weight:800;letter-spacing:.4px}' +
                '.hk-city-tag.Makkah{background:#e3ecfb;color:#16438c}.hk-city-tag.Madinah{background:#e4f5ea;color:#1a7a43}';
            document.head.appendChild(s);
        },

        bar: function () {
            var self = this, count = function (c) { return self.hotels.filter(function (h) { return h.city === c; }).length; };
            this.$el.find('.hk-hotel-tabs').remove();
            var html = '<div class="hk-hotel-tabs">' + [['', 'All hotels', self.hotels.length], ['Makkah', 'Makkah', count('Makkah')], ['Madinah', 'Madinah', count('Madinah')]].map(function (t) {
                return '<button type="button" class="hk-tab' + (self.cityTab === t[0] ? ' on' : '') + '" data-city="' + t[0] + '">' + t[1] + ' (' + t[2] + ')</button>';
            }).join('') + '</div>';
            var $c = this.$el.find('.list-container').first();
            $c.before(html);
            this.$el.find('.hk-hotel-tabs .hk-tab').on('click', function () {
                self.cityTab = String($(this).data('city'));
                self.collection.where = self.searchManager.getWhere();
                self.collection.offset = 0;
                self.collection.reset();
                self.collection.fetch().then(function () { self.bar(); self.tag(); });
                self.bar();
            });
        },

        tag: function () {
            var self = this;
            this.$el.find('.list-container tr[data-id]').each(function () {
                var id = $(this).data('id'), h = self.hotels.filter(function (x) { return x.id === id; })[0];
                var $a = $(this).find('td a.link').first();
                if (h && h.city !== 'Other' && $a.length && !$(this).find('.hk-city-tag').length) { $a.after('<span class="hk-city-tag ' + h.city + '">' + h.city.toUpperCase() + '</span>'); }
            });
        },

        afterRender: function () {
            Dep.prototype.afterRender.call(this);
            this.css();
            this.bar();
            var self = this;
            this.listenTo(this.collection, 'sync', function () { setTimeout(function () { self.tag(); }, 60); });
            setTimeout(function () { self.tag(); }, 300);
        }
    });
});
