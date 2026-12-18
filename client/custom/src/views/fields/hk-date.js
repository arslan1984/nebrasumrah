define('custom:views/fields/hk-date', ['views/fields/date'], function (Dep) {
    return Dep.extend({
        // view / list / detail: 28 October 2026
        convertDateValueForDetail: function (value) {
            var m = (window.moment || require('moment')).utc(value, 'YYYY-MM-DD');
            return m.isValid() ? m.format('DD MMMM YYYY') : value;
        }
    });
});
