define('custom:controllers/my-team', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'index',

        actionIndex: function () {
            this.main('custom:views/my-team/index', {});
        },

        checkAccess: function () { return true; }
    });
});
