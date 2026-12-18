define('custom:controllers/c-mofa-entry', ['controllers/record'], function (Dep) {

    return Dep.extend({

        actionImport: function () {
            this.main('custom:views/c-mofa-entry/import1', {});
        },

        actionGroups: function () {
            this.main('custom:views/c-mofa-entry/groups1', {});
        },

        actionAssign: function (options) {
            this.main('custom:views/c-mofa-entry/assign1', {group: (options && options.group) || ''});
        },

        actionMerge: function () {
            this.main('custom:views/c-mofa-entry/merge1', {});
        },

        actionNames: function () {
            this.main('custom:views/c-mofa-entry/names1', {});
        },

        checkAccess: function (action) {
            if (action === 'import' || action === 'groups' || action === 'assign' || action === 'names' || action === 'merge') { return true; }
            return Dep.prototype.checkAccess.call(this, action);
        }
    });
});
