define('custom:controllers/c-air-group', ['controllers/record'], function (Dep) {

    return Dep.extend({

        actionOpenSeats: function (options) {
            this.main('custom:views/c-air-group/open-seats2', {id: (options || {}).id});
        },

        actionLive: function () {
            this.main('custom:views/c-air-group/live3', {});
        },

        actionImport: function () {
            this.main('custom:views/c-air-group/import-groups', {});
        },

        checkAccess: function (action) {
            if (action === 'openSeats' || action === 'live' || action === 'import') { return true; }
            return Dep.prototype.checkAccess.call(this, action);
        },
    });
});
