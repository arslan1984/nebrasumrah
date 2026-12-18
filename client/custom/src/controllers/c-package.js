define('custom:controllers/c-package', ['controllers/record'], function (Dep) {

    return Dep.extend({

        actionOpenSeats: function (options) {
            this.main('custom:views/c-package/popen1', {id: (options || {}).id});
        },

        actionLive: function () {
            this.main('custom:views/c-package/live9', {});
        },

        actionUmrah: function () {
            this.main('custom:views/c-package/umrah6', {});
        },

        checkAccess: function (action) {
            if (action === 'openSeats' || action === 'live' || action === 'umrah') { return true; }
            return Dep.prototype.checkAccess.call(this, action);
        },
    });
});
