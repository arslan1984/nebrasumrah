define('custom:controllers/c-package-booking2', ['controllers/record'], function (Dep) {

    return Dep.extend({

        checkAccess: function (action) {
            if (action === 'book' || action === 'receipt' || action === 'confirm' || action === 'review' || action === 'rights' || action === 'queue' || action === 'dept' || action === 'track' || action === 'tba' || action === 'tbaPick' || action === 'res' || action === 'bk') { return true; }
            return Dep.prototype.checkAccess.call(this, action);
        },

        actionBook: function (options) {
            this.main('custom:views/c-package-booking/reserve7', {id: (options || {}).id, tba: (options || {}).tba});
        },

        /* HKTBA271 */
        actionTba: function () {
            this.main('custom:views/c-package-booking/tba1', {});
        },

        /* HKRB302: Reservation and Booking lists */
        actionRes: function (options) { this.main('custom:views/c-package-booking/hklist1', {kind: 'res', st: (options || {}).st}); },
        actionBk: function (options) { this.main('custom:views/c-package-booking/hklist1', {kind: 'bk', st: (options || {}).st}); },

        actionTbaPick: function () {
            this.main('custom:views/c-package-booking/tbapick1', {});
        },

        actionConfirm: function (options) {
            this.main('custom:views/c-package-booking/confirm7', {id: (options || {}).id});
        },

        actionReview: function (options) {
            this.main('custom:views/c-package-booking/review1', {id: (options || {}).id});
        },

        /* HKDEPT213 */
        actionQueue: function () {
            this.main('custom:views/c-package-booking/queue1', {});
        },

        actionDept: function (options) {
            this.main('custom:views/c-package-booking/dept1', {id: (options || {}).id, line: (options || {}).line});
        },

        /* HKTRACK221 */
        actionTrack: function (options) {
            this.main('custom:views/c-package-booking/track1', {id: (options || {}).id});
        },

        actionRights: function () {
            this.main('custom:views/c-package-booking/rights1', {});
        },

        actionReceipt: function (options) {
            this.main('custom:views/c-package-booking/receipt6', {id: (options || {}).id, view: (options || {}).view}); /* HKVU339 */
        },
    });
});

// HKVU339
