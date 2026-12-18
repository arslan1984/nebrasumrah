define('custom:views/c-room/list3', ['custom:views/c-room/list2'], function (Dep) {
    return Dep.extend({
        setup: function () {
            Dep.prototype.setup.call(this);
            var self = this;
            this.hkNow = function () {
                if (!self.isRendered() || document.hidden) { return; }
                // never refresh while the person is filtering: it cancelled / overwrote their search
                if (Date.now() < (self.hkQuiet || 0) || $('.popover:visible, .filter-popover:visible').length) { return; }
                try { if (self.collection.isBeingFetched && self.collection.isBeingFetched()) { return; } } catch (e) {}
                try { window.sessionStorage.removeItem('hkRoomStats'); } catch (e) {}
                try { self.loadStats(); } catch (e) {}
                try { self.collection.fetch().then(function () { try { self.colorRows(); } catch (e) {} }); } catch (e) {}
            };
            this.hkStorage = function (ev) { if (ev.key === 'hkRoomChanged') { self.hkNow(); } };
            this.hkVis = function () { if (!document.hidden) { self.hkNow(); } };
            window.addEventListener('storage', this.hkStorage);
            document.addEventListener('visibilitychange', this.hkVis);
            try { this.hkBc = new BroadcastChannel('hk-room'); this.hkBc.onmessage = function () { self.hkNow(); }; } catch (e) {}
            this.listenTo(this.collection, 'sync', function () {
                if (!self.isRendered() || self.collection.total !== 0 || Date.now() > (self.hkQuiet || 0)) { return; }
                setTimeout(function () { self.hkEmptyNotice(); }, 150);
            });
            this.hkAct = function () { self.hkQuiet = Date.now() + 25000; };
            document.addEventListener('click', this.hkAct, true);
            document.addEventListener('keydown', this.hkAct, true);
            this.hkTimer = setInterval(function () { self.hkNow(); }, 60000);
        },
        hkEmptyNotice: function () {
            $('#hk-room-empty').remove();

            var self = this, names = [];

            try { var d = JSON.parse((window.localStorage.getItem('espo-listSearch-CRoom') || '').replace('__JSON__:', '') || '{}'); if (d.primary) { names.push(this.translate(d.primary, 'presetFilters', 'CRoom') || d.primary); } } catch (e) {}
            if (this.hotelTab) { var h = (this.hotels || []).filter(function (x) { return x.id === self.hotelTab; })[0]; names.push(h ? h.name : 'selected hotel'); }
            else if (this.cityTab) { names.push(this.cityTab); }

            var $o = $('<div id="hk-room-empty" style="position:fixed;inset:0;z-index:99999;background:rgba(8,28,56,.45);display:flex;align-items:center;justify-content:center">' +
                '<div style="background:#fff;border-radius:16px;max-width:460px;width:92%;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35);border-top:5px solid #d4a017">' +
                '<div style="background:#0a2c55;color:#f3d98b;padding:14px 20px;font-weight:800;letter-spacing:.04em">NO ROOMS FOUND</div>' +
                '<div style="padding:18px 20px;color:#27364b;font-size:14px;line-height:1.5">No room matches the current search' +
                (names.length ? ' (<b>' + $('<div>').text(names.join(' + ')).html() + '</b>)' : '') + '. Other rooms are not lost - a filter is hiding them.</div>' +
                '<div style="padding:0 20px 18px;text-align:right"><button class="btn" id="hk-re-ok" style="margin-right:8px;border:2px solid #0a2c55;border-radius:99px;background:#fff;color:#0a2c55;font-weight:700;padding:5px 18px">OK</button>' +
                '<button class="btn" id="hk-re-clear" style="border-radius:99px;background:#0a2c55;color:#f3d98b;font-weight:700;padding:6px 18px;border:0">Clear filters</button></div></div></div>');

            $('body').append($o);
            $o.on('click', '#hk-re-ok', function () { $o.remove(); });
            $o.on('click', '#hk-re-clear', function () {
                try { window.localStorage.removeItem('espo-listSearch-CRoom'); } catch (e) {}
                $o.remove();
                window.location.hash = '#CRoom';
                window.location.reload();
            });
        },
        onRemove: function () {
            $('#hk-room-empty').remove();
            clearInterval(this.hkTimer);
            document.removeEventListener('click', this.hkAct, true);
            document.removeEventListener('keydown', this.hkAct, true);
            window.removeEventListener('storage', this.hkStorage);
            document.removeEventListener('visibilitychange', this.hkVis);
            try { this.hkBc.close(); } catch (e) {}
            if (Dep.prototype.onRemove) { return Dep.prototype.onRemove.apply(this, arguments); }
        }
    });
});
