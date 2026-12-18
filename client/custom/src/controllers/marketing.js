define('custom:controllers/marketing', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/marketing/index', {});
        },

        checkAccess: function () { return true; }
    });
});
