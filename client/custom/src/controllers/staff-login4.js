define('custom:controllers/staff-login4', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-login/index4', {}); },
        checkAccess: function () { return true; }
    });
});
