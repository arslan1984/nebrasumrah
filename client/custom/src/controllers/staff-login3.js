define('custom:controllers/staff-login3', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-login/index3', {}); },
        checkAccess: function () { return true; }
    });
});
