/* Shared passenger tools: names, passport expiry, sharing pop-up, passport OCR (MRZ with check digits), error pop-up. */
define('custom:hk-pax2', [], function () {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LIB = new URL('client/custom/lib/tesseract', document.baseURI).href;
    var TESS = LIB + '/tesseract.min.js';
    var esc = function (s) { return $('<div>').text(s == null ? '' : s).html(); };

    var P = {esc: esc};

    P.css = function () {
        if ($('#hk-pax-css').length) { return; }
        $('head').append('<style id="hk-pax-css">' +
            '.hkp-ov{position:fixed;inset:0;background:rgba(11,42,91,.55);z-index:20000;display:flex;align-items:center;justify-content:center;padding:16px}' +
            '.hkp-box{background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:86vh;overflow:auto;border-top:6px solid #d9b25f;box-shadow:0 18px 50px rgba(0,0,0,.35);padding:22px 26px;color:#1f2937}' +
            '.hkp-box h3{margin:0 0 6px;color:#0b2a5b;font-size:20px;font-weight:800}' +
            '.hkp-box p{margin:0 0 12px;color:#475569;font-size:14px}' +
            '.hkp-box ul{margin:0 0 14px;padding-left:20px;font-size:13.5px}.hkp-box li{margin:0 0 7px}.hkp-box li b{color:#b3261e}' +
            '.hkp-act{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px}' +
            '.hkp-b{border:1px solid #d9b25f;border-radius:8px;padding:10px 20px;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
            '.hkp-g{border:1.5px solid #c9a646;border-radius:8px;padding:9px 18px;font-weight:700;cursor:pointer;background:#fff;color:#0b2a5b}' +
            '.hkp-ch{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0 4px}' +
            '.hkp-ch button{border:1.5px solid #c9a646;border-radius:10px;padding:18px 8px;font-weight:800;font-size:15px;background:#fbfaf5;color:#0b2a5b;cursor:pointer}' +
            '.hkp-ch button:hover{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
            '.hkp-ch small{display:block;font-weight:500;font-size:11.5px;margin-top:4px;opacity:.8}' +
            '.hk-bad{border-color:#dc3545!important;background:#fff1f2!important;border-style:solid!important}' +
            '.hkp-err{color:#b3261e;font-size:11.5px;font-weight:600;margin-top:3px}' +
            '.hkp-card{border:1px solid #efe6c8;border-radius:10px;padding:12px;margin-bottom:12px;background:#fffdf7}' +
            '.hkp-g1{display:grid;grid-template-columns:34px 100px 1.2fr 1.2fr 1.1fr 1.1fr;gap:10px;align-items:start}' +
            '.hkp-g2{display:grid;grid-template-columns:34px 130px 190px 1fr auto auto;gap:10px;align-items:center;margin-top:10px}' +
            '.hkp-lbl{font-size:11px;font-weight:700;color:#0b2a5b;margin-bottom:3px;display:block;text-transform:uppercase;letter-spacing:.3px}' +
            '.hkp-card input,.hkp-card select{text-transform:uppercase}' +
            '.hkp-scan{border:1.5px solid #16438c;color:#16438c;background:#fff;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer;white-space:nowrap}' +
            '.hkp-shb{display:inline-block;background:#fdf3d4;border:1px solid #d9b25f;color:#7a4b00;border-radius:12px;padding:3px 10px;font-weight:700;font-size:12px;cursor:pointer}' +
            '@media(max-width:900px){.hkp-g1,.hkp-g2{grid-template-columns:1fr 1fr}}' +
            '</style>');
    };

    /* ---------- dates: typed DD-MM-YYYY, shown like 28 October 2026 ---------- */
    P.longDate = function (iso) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
        return m ? parseInt(m[3], 10) + ' ' + MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
    };
    P.parseDate = function (txt) {
        var m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(txt || '').trim());
        if (!m) { return null; }
        var d = +m[1], mo = +m[2], y = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
        if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) { return null; }
        return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
    };
    P.maskDate = function (v) {
        var d = String(v || '').replace(/[^0-9]/g, '').slice(0, 8), o = d.slice(0, 2);
        if (d.length > 2) { o += '-' + d.slice(2, 4); }
        if (d.length > 4) { o += '-' + d.slice(4); }
        return o;
    };
    P.isoToTyped = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };

    /* ---------- pop-ups ---------- */
    P.modal = function (html, wire) {
        var $o = $('<div class="hkp-ov"><div class="hkp-box">' + html + '</div></div>').appendTo('body');
        wire && wire($o, function () { $o.remove(); });
        return $o;
    };

    P.sharingPopup = function (current, done) {
        P.modal('<h3>Which sharing do you need?</h3><p>This passenger is in a Sharing room. Choose who the room is shared with.</p>' +
            '<div class="hkp-ch"><button data-v="Family">Family<small>Whole room for one family</small></button>' +
            '<button data-v="Male Sharing">Male Sharing<small>Men only</small></button>' +
            '<button data-v="Female Sharing">Female Sharing<small>Women only</small></button></div>' +
            '<div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($o, close) {
            $o.find('[data-v]').on('click', function () { var v = $(this).data('v'); close(); done(v); });
            $o.find('[data-c]').on('click', function () { close(); done(null); });
        });
    };

    P.errorPopup = function (errors, onFix, onRestart) {
        P.modal('<h3>Please correct the information</h3><p>All passenger details must be 100% accurate before the booking can go ahead. Please read each point:</p><ul>' +
            errors.map(function (e) { return '<li><b>' + esc(e.where) + ':</b> ' + esc(e.msg) + '</li>'; }).join('') + '</ul>' +
            '<div class="hkp-act"><button class="hkp-g" data-fix>Go back and fix</button><button class="hkp-b" data-restart>Start again</button></div>', function ($o, close) {
            $o.find('[data-fix]').on('click', function () { close(); onFix && onFix(); });
            $o.find('[data-restart]').on('click', function () { close(); onRestart && onRestart(); });
        });
    };

    P.info = function (title, text, ok) {
        P.modal('<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p><div class="hkp-act"><button class="hkp-b" data-ok>OK</button></div>', function ($o, close) {
            $o.find('[data-ok]').on('click', function () { close(); ok && ok(); });
        });
    };

    /* ---------- validation ---------- */
    P.NAME_RE = /^[A-Z][A-Z' \-]*$/;

    /** pax rows: {type, givenName, surname, passport, expiry(ISO), room, sharing, sex}. Returns [{i, field, where, msg}] */
    P.validate = function (pax, opt) {
        opt = opt || {};
        var errs = [], seen = {}, minExp = null;

        if (opt.departure && /^\d{4}-\d{2}-\d{2}/.test(opt.departure)) {
            var d = new Date(opt.departure.slice(0, 10) + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 6);
            minExp = d.toISOString().slice(0, 10);
        }

        pax.forEach(function (p, i) {
            var w = 'Passenger ' + (i + 1), add = function (field, msg) { errs.push({i: i, field: field, where: w, msg: msg}); };
            var g = (p.givenName || '').trim().toUpperCase(), s = (p.surname || '').trim().toUpperCase(), pp = (p.passport || '').trim().toUpperCase();

            if (!g) { add('givenName', 'Enter the given name exactly as printed on the passport.'); } else if (!P.NAME_RE.test(g)) { add('givenName', 'Given name may contain letters only (no digits or symbols). Copy it from the passport.'); }
            if (!s) { add('surname', 'Enter the surname (family name) exactly as printed on the passport.'); } else if (!P.NAME_RE.test(s)) { add('surname', 'Surname may contain letters only (no digits or symbols). Copy it from the passport.'); }
            if (!pp) { add('passport', 'Enter the passport number.'); } else if (!/^[A-Z0-9]{6,9}$/.test(pp)) { add('passport', 'Passport number must be 6 to 9 letters/digits with no spaces or dashes.'); } else if (seen[pp] !== undefined) { add('passport', 'This passport number is already used by passenger ' + (seen[pp] + 1) + '. Each passenger needs their own passport.'); } else { seen[pp] = i; }

            if (!p.expiry) { add('expiry', 'Enter the passport expiry date as DD-MM-YYYY (for example 28-10-2031).'); }
            else {
                if (p.expiry < (opt.today || '0000')) { add('expiry', 'This passport has already expired. A valid passport is required.'); }
                else if (minExp && p.expiry < minExp) { add('expiry', 'The passport must be valid for at least 6 months after departure (' + P.longDate(opt.departure.slice(0, 10)) + '). It expires on ' + P.longDate(p.expiry) + '.'); }
            }

            if (p.room === 'Sharing' && !p.sharing) { add('sharing', 'Choose the sharing type (Family, Male Sharing or Female Sharing).'); }
            if (p.sex === 'M' && p.sharing === 'Female Sharing') { add('sharing', 'The passport says male, but Female Sharing is selected. Choose Male Sharing or Family.'); }
            if (p.sex === 'F' && p.sharing === 'Male Sharing') { add('sharing', 'The passport says female, but Male Sharing is selected. Choose Female Sharing or Family.'); }
        });

        return errs;
    };

    P.markErrors = function ($root, errs) {
        $root.find('.hk-bad').removeClass('hk-bad'); $root.find('.hkp-err').remove();
        var first = null;
        errs.forEach(function (e) {
            var $f = $root.find('[data-i="' + e.i + '"][data-k="' + e.field + '"]');
            $f.addClass('hk-bad');
            if (!first) { first = $f; }
        });
        first && first.length && first[0].scrollIntoView({block: 'center'});
    };

    /* ---------- passport OCR: machine readable zone with check digits ---------- */
    var W = [7, 3, 1];
    var val = function (c) { if (c === '<') { return 0; } if (c >= '0' && c <= '9') { return +c; } return c.charCodeAt(0) - 55; };
    var chk = function (s) { var t = 0; for (var i = 0; i < s.length; i++) { t += val(s[i]) * W[i % 3]; } return String(t % 10); };
    var toNum = function (s) { return s.replace(/O/g, '0').replace(/[IL]/g, '1').replace(/B/g, '8').replace(/S/g, '5').replace(/Z/g, '2').replace(/G/g, '6'); };
    var toAlp = function (s) { return s.replace(/0/g, 'O').replace(/1/g, 'I').replace(/8/g, 'B').replace(/5/g, 'S').replace(/2/g, 'Z'); };

    P.parseMrz = function (text) {
        var lines = String(text || '').toUpperCase().split(/\r?\n/).map(function (l) { return l.replace(/[^A-Z0-9<]/g, ''); }).filter(function (l) { return l.length >= 28; });
        for (var i = 0; i < lines.length - 1; i++) {
            var a = lines[i], b = lines[i + 1];
            if (a.length < 40 || b.length < 40) { continue; }
            a = (a + '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<').slice(0, 44); b = (b + '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<').slice(0, 44);
            if (a[0] !== 'P') { continue; }

            var number = b.slice(0, 9), ncd = toNum(b[9]), nat = toAlp(b.slice(10, 13)), dob = toNum(b.slice(13, 19)), dcd = toNum(b[19]), sex = b[20],
                exp = toNum(b.slice(21, 27)), ecd = toNum(b[27]), opt = b.slice(28, 42), ocd = b[42], fcd = toNum(b[43]);
            number = number.replace(/O(?=\d)/g, 'O');

            if (chk(number) !== ncd || chk(dob) !== dcd || chk(exp) !== ecd) { continue; }
            if (chk(b.slice(0, 10) + b.slice(13, 20) + b.slice(21, 43)) !== fcd && chk(b.slice(0, 10) + dob + dcd + exp + ecd + opt + ocd) !== fcd) { continue; }

            var names = a.slice(5).split('<<'), surname = toAlp(names[0].replace(/</g, ' ')).trim(), given = toAlp((names.slice(1).join(' ') || '').replace(/</g, ' ')).replace(/\s+/g, ' ').trim();
            var y2 = +exp.slice(0, 2), ey = 2000 + y2, bd = +dob.slice(0, 2), by = bd > (new Date().getFullYear() % 100) ? 1900 + bd : 2000 + bd;

            return {
                surname: surname, givenName: given, passport: number.replace(/</g, ''), nationality: nat.replace(/</g, ''),
                sex: sex === 'M' || sex === 'F' ? sex : '', expiry: ey + '-' + exp.slice(2, 4) + '-' + exp.slice(4, 6), dob: by + '-' + dob.slice(2, 4) + '-' + dob.slice(4, 6)
            };
        }
        return null;
    };

    P.loadOcr = function () {
        if (window.Tesseract) { return Promise.resolve(); }
        return new Promise(function (res, rej) {
            var s = document.createElement('script'); s.src = TESS; s.onload = res; s.onerror = function () { rej(new Error('ocr-load')); }; document.head.appendChild(s);
        });
    };

    function fileToCanvas(file, cropBottom) {
        return new Promise(function (res, rej) {
            var img = new Image();
            img.onload = function () {
                var sy = cropBottom ? Math.floor(img.height * 0.62) : 0, sh = img.height - sy, k = Math.min(3, Math.max(1, 2400 / img.width));
                var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(sh * k);
                var x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.6)'; x.drawImage(img, 0, sy, img.width, sh, 0, 0, c.width, c.height);
                res(c);
            };
            img.onerror = function () { rej(new Error('bad-image')); };
            img.src = URL.createObjectURL(file);
        });
    }

    /** file -> Promise(data) ; rejects with Error(msg) containing instructions. */
    P.scan = function (file, progress) {
        return P.loadOcr().then(function () {
            progress && progress('Reading passport…');
            return window.Tesseract.createWorker('eng', 1, {workerPath: LIB + '/worker.min.js', corePath: LIB, langPath: LIB, workerBlobURL: false, gzip: true, cacheMethod: 'none'});
        }, function () { throw new Error('The passport reader could not be loaded. Check the internet connection and try again, or type the details by hand.'); })
            .then(function (worker) {
                var run = function (cb) {
                    return fileToCanvas(file, cb).then(function (c) {
                        return worker.setParameters({tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<', tessedit_pageseg_mode: '6'})
                            .then(function () { return worker.recognize(c); }).then(function (r) { return r.data.text; });
                    });
                };
                return run(true).then(function (t) { return P.parseMrz(t) || run(false).then(P.parseMrz); })
                    .then(function (d) { worker.terminate(); return d; }, function (e) { worker.terminate(); throw e; });
            }).then(function (d) {
                if (!d) { throw new Error('The passport photo could not be read with full accuracy. Please upload a clear, straight, well-lit photo of the photo page, showing the two lines of < characters at the bottom, or type the details by hand.'); }
                return d;
            });
    };

    return P;
});
