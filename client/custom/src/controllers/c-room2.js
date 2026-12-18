define('custom:controllers/c-room2', ['controllers/record'], function (Dep) {
    return Dep.extend({
        actionKurki: function () { this.main('custom:views/c-room/kurki3', {}); },
        checkAccess: function (action) { if (action === 'kurki') { return true; } return Dep.prototype.checkAccess.call(this, action); },

        // Rooms always open unfiltered. Espo remembers the last filter (e.g. "Occupied today") and it silently
        // hid every room that did not match - only a tile (#CRoom/list/primaryFilter=..) or going Back keeps a filter.
        actionList: function (options) {
            options = options || {};

            var keep = options.primaryFilter || options.isReturn || (options.params && options.params.primaryFilter);

            if (!keep) {
                try { window.localStorage.removeItem('espo-listSearch-CRoom'); } catch (e) {}
            }

            return Dep.prototype.actionList.call(this, options);
        }
    });
});
