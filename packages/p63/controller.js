define('custom:controllers/alert-bar', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/alert-bar/index', {});
        },

        checkAccess: function () { return true; }
    });
});
