define('custom:controllers/pkg-report', ['controller'], function (Dep) {

    return Dep.extend({

        defaultAction: 'package',

        actionPackage: function () {
            this.main('custom:views/pkg-report/index', {type: 'package'});
        },

        actionDaily: function () {
            this.main('custom:views/pkg-report/index', {type: 'daily'});
        },

        checkAccess: function () { return true; }
    });
});
