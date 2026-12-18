define('custom:views/c-hotel-voucher/fix-names', [], function () {

    /* Pop-up used on a Travel Voucher: the same tap-the-words way of fixing mutamer names as the Fix Mutamer Names page. */
    var esc = function (s) { return $('<div>').text(s == null ? '' : s).html(); };

    return function (voucherId, voucherName, onChange) {
        $('#hk-fn').remove();
        var $p = $('<div id="hk-fn" style="position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(8,20,48,.6)"><div style="width:min(900px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#fff;border:2px solid #d9b25f;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(8,34,68,.4)">' +
            '<div style="background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:14px 20px;font-weight:700;font-size:17px;border-bottom:4px solid #d9b25f;text-align:center"><i class="fas fa-user-edit"></i> Fix Mutamer Names' + (voucherName ? ' &middot; ' + esc(voucherName) : '') + '</div>' +
            '<div style="padding:10px 18px;background:#fff8e1;border-bottom:1px solid #f0d58a;font-size:12.5px;color:#5a4300">Tap the last word of the mutamer\'s own name. The words you tap up to there become the name shown on the voucher; the rest is the father\'s name.</div>' +
            '<div class="fn-l" style="overflow:auto;padding:4px 0;min-height:120px"><div style="padding:30px;text-align:center;color:#64748b">Loading ...</div></div>' +
            '<div style="padding:12px 20px;text-align:center;border-top:1px solid #e3eaf4"><button class="fn-x" style="min-width:140px;height:42px;border-radius:21px;border:0;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-weight:800">Close</button></div></div></div>');
        var css = '<style>#hk-fn .r{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 18px;border-bottom:1px solid #eef2f8}#hk-fn .r.ok{background:#f1fbf5}#hk-fn .m{flex:0 0 150px;font-size:12px;color:#64748b}#hk-fn .m b{display:block;color:#0b2a5b}' +
            '#hk-fn .ws{flex:1 1 360px;display:flex;flex-wrap:wrap;gap:6px}#hk-fn .w{border:1.5px solid #cfd9ea;background:#f4f7fc;color:#8a94a6;border-radius:20px;padding:4px 12px;font-weight:700;cursor:pointer;font-size:13px}#hk-fn .w:hover{border-color:#d9b25f;background:#fff7dd;color:#0b2a5b}' +
            '#hk-fn .w.n{background:linear-gradient(135deg,#0b2a5b,#16438c);border-color:#0b2a5b;color:#f3d98b}#hk-fn .a button{border:1px solid #cfd9ea;background:#fff;border-radius:18px;padding:4px 12px;font-weight:700;color:#0b2a5b;font-size:12px;cursor:pointer}#hk-fn .s{color:#1a7f45;font-weight:800;font-size:12px}</style>';
        $p.prepend(css);
        $('body').append($p);

        var changed = false;
        var close = function () { $p.remove(); if (changed && onChange) { onChange(); } };
        $p.on('click', '.fn-x', close);

        var load = function () {
            Espo.Ajax.getRequest('Mofa/Names', {voucher: voucherId, limit: 300}).then(function (r) {
                var list = r.list || [];
                if (!list.length) { $p.find('.fn-l').html('<div style="padding:30px;text-align:center;color:#64748b">No MOFA mutamers are linked to this voucher.</div>'); return; }
                $p.find('.fn-l').html(list.map(function (m, i) {
                    var words = (m.full || '').trim().split(/\s+/), own = (m.mn || '').trim().split(/\s+/).filter(Boolean).length;
                    return '<div class="r' + (m.nc == 1 ? '' : ' ok') + '" data-i="' + i + '"><div class="m"><b>' + esc(m.gn) + '</b>' + esc(m.pp) + '</div><div class="ws">' +
                        words.map(function (w, k) { return '<button type="button" class="w' + (m.nc != 1 && k < own ? ' n' : '') + '" data-k="' + k + '">' + esc(w) + '</button>'; }).join('') + '</div><div class="a">' +
                        (m.nc == 1 ? '<button type="button" class="all">No father\'s name</button>' : '<span class="s"><i class="fas fa-check"></i> ' + esc(m.mn) + '</span> <button type="button" class="undo">Undo</button>') + '</div></div>';
                }).join(''));
                $p.find('.r').each(function () {
                    var $r = $(this), m = list[+$r.attr('data-i')], words = (m.full || '').trim().split(/\s+/);
                    var save = function (name) {
                        Espo.Ajax.postRequest('Mofa/SetName', {id: m.id, name: name}).then(function () { changed = true; load(); }, function () { Espo.Ui.error('Could not save the name'); });
                    };
                    $r.find('.w').on('click', function () { save(words.slice(0, +$(this).attr('data-k') + 1).join(' ')); });
                    $r.find('.all').on('click', function () { save(words.join(' ')); });
                    $r.find('.undo').on('click', function () { save(''); });
                });
            });
        };
        load();
    };
});
