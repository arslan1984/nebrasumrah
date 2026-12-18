define('custom:controllers/c-room', ['controllers/record'], function (Dep) {

    return Dep.extend({

        actionKurki: function () {
            this.main('custom:views/c-room/kurki2', {});
        },

        checkAccess: function (action) {
            if (action === 'kurki') { return true; }
            return Dep.prototype.checkAccess.call(this, action);
        },
    });
});
