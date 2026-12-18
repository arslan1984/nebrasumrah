define('custom:controllers/walk-in', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/walk-in/index', {}); },
        checkAccess: function () { return true; }
    });
});
