define('custom:views/fields/live-stay-days', ['views/fields/int'], function (Dep) {

    /* Shows the running day of the stay: counts up each day while the pilgrim is in the Kingdom and stops at the program duration. */
    return class extends Dep {

        liveValue() {
            var m = this.model, stored = m.get('numberOfStayDays');

            if (m.get('currentlyInKingdom') !== 'Yes' || m.get('exitStatus') === 'Yes') {
                return stored;
            }

            var sa = new Date(Date.now() + 3 * 3600 * 1000), today = Date.UTC(sa.getUTCFullYear(), sa.getUTCMonth(), sa.getUTCDate());
            var day = function (s) { var p = String(s).match(/^(\d{4})-(\d\d)-(\d\d)/); return p ? Date.UTC(+p[1], +p[2] - 1, +p[3]) : null; };
            var v = null, ed = m.get('entryDate') ? day(m.get('entryDate')) : null;

            if (ed !== null) {
                v = Math.round((today - ed) / 86400000) + 1;
            } else if (stored != null && m.get('importedAt')) {
                var d = String(m.get('importedAt')).replace(' ', 'T') + 'Z', t = new Date(new Date(d).getTime() + 3 * 3600 * 1000);
                v = stored + Math.round((today - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) / 86400000);
            } else {
                v = stored != null ? stored : 1;
            }

            v = Math.max(1, v);
            var pd = m.get('programDuration');

            return pd > 0 ? Math.min(v, pd) : v;
        }

        getValueForDisplay() {
            var v = this.liveValue();

            return v == null ? '' : String(v);
        }
    };
});
