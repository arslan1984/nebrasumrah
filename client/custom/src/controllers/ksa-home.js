define('custom:controllers/ksa-home', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/staff-dash/index', {}); },
        checkAccess: function () { return true; }
    });
});
