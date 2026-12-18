define('custom:views/fields/hk-datetime', ['views/fields/datetime'], function (Dep) {
    return Dep.extend({
        // view / list / detail: 28 October 2026, 14:30   (edit keeps DD-MM-YYYY)
        getDateStringValue: function () {
            var mode = this.mode;
            if (mode !== 'detail' && mode !== 'list' && mode !== 'listLink') {
                return Dep.prototype.getDateStringValue.call(this);
            }
            if (mode === 'detail' && !this.model.has(this.name)) return -1;
            var v = this.model.get(this.name);
            if (!v) return '';
            var dt = this.getDateTime();
            var mo = dt.toMoment(v);
            if (!mo || !mo.isValid()) return Dep.prototype.getDateStringValue.call(this);
            var tf = (dt.timeFormat || 'HH:mm');
            if (this.params && this.params.hasSeconds) tf = tf.replace(/:mm/, ':mm:ss');
            return mo.format('DD MMMM YYYY, ' + tf);
        }
    });
});
