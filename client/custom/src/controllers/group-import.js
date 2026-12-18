define('custom:controllers/group-import', ['controller'], function (Dep) {
    return Dep.extend({
        defaultAction: 'index',
        actionIndex: function () { this.main('custom:views/group-import/import-groups3', {}); },
        checkAccess: function () { return true; }
    });
});
