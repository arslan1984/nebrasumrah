/* Shared passenger tools: names, passport expiry, sharing pop-up, passport OCR (MRZ with check digits), error pop-up. */
define('custom:hk-pax3', [], function () {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LIB = new URL('client/custom/lib/tesseract', String(document.baseURI).replace(/#.*$/, '').replace(/\/portal\/.*$/, '/')).href; /* HKPX131: the agent portal page lives under /portal/, the reader files do not */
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
            '.hkp-g1{display:grid;grid-template-columns:34px 1.2fr 1.2fr 1fr 1.05fr 1.05fr 95px 105px;gap:10px;align-items:start}' +
            '.hkp-g2{display:grid;grid-template-columns:34px 130px 190px 1fr auto auto auto;gap:10px;align-items:center;margin-top:10px}' +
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

            if (!p.dob) { add('dobTxt', 'Enter the date of birth as DD-MM-YYYY exactly as on the passport (for example 15-03-1990).'); }
            else if (p.dob > (opt.today || '9999')) { add('dobTxt', 'The date of birth cannot be in the future.'); }
            if (!p.sex) { add('sex', 'Select the gender exactly as shown on the passport.'); }
            if (p.dob && opt.refDate && p.dob <= (opt.today || '9999')) {
                var want = P.typeFromDob(p.dob, opt.refDate);
                if (want && p.type !== want) { add('type', 'The passport date of birth makes this passenger ' + (want === 'Adult' ? 'an Adult' : 'a ' + want) + ', but ' + p.type + ' is selected. Change the type.'); }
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

    P.typeFromDob = function (dobIso, refIso) {
        var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobIso || ''), r = /^(\d{4})-(\d{2})-(\d{2})/.exec(refIso || '');
        if (!d || !r) { return null; }
        var age = +r[1] - +d[1]; if (+r[2] < +d[2] || (+r[2] === +d[2] && +r[3] < +d[3])) { age--; }
        return age < 2 ? 'Infant' : (age < 12 ? 'Child' : 'Adult');
    };

    function tidyNames(a) {
        /* the reader often mistakes the filler '<' for K, L, C...: tidy the name zone (names are not check-digit protected, so the agent confirms them) */
        var r = a.slice(5);
        if (r.indexOf('<<') < 0 && r.indexOf('<K<K') > 0) { r = r.replace('<K<K', '<<'); } /* HKPX142: the double '<' between surname and given names is often read as '<K<K' */
        r = r.replace(/<([KC])\1/g, '<$1').replace(/<[KL]</g, '<<').replace(/<[KL](?=[BCDFGJMPQSTVXZ])/g, '<').replace(/[<KLC]{3,}$/, '');
        /* the double '<' that separates surname from given names is often damaged (read as C<, K<, L< or a single <): rebuild it */
        if (r.indexOf('<<') < 0 && r.indexOf('<') > 0) {
            var m = /[A-Z]([CKL])<(?=[A-Z])/.exec(r);
            r = m ? r.slice(0, m.index + 1) + '<<' + r.slice(m.index + 3) : r.replace('<', '<<');
        }
        return r;
    }

    var CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<';
    var okB = function (b) {
        if (b.length !== 44) { return false; }
        if (!/^[A-Z<]{3}$/.test(toAlp(b.slice(10, 13))) || !/^[MF<]$/.test(b[20])) { return false; }
        var dd = toNum(b.slice(13, 19)), ee = toNum(b.slice(21, 27));
        if (!/^\d{6}$/.test(dd) || !/^\d{6}$/.test(ee) || +dd.slice(2, 4) < 1 || +dd.slice(2, 4) > 12 || +dd.slice(4, 6) < 1 || +dd.slice(4, 6) > 31 || +ee.slice(2, 4) < 1 || +ee.slice(2, 4) > 12 || +ee.slice(4, 6) < 1 || +ee.slice(4, 6) > 31) { return false; }
        var d = toNum(b.slice(13, 19)), e = toNum(b.slice(21, 27)), dc = toNum(b[19]), ec = toNum(b[27]);
        return chk(b.slice(0, 9)) === toNum(b[9]) && chk(d) === dc && chk(e) === ec &&
            (chk(b.slice(0, 10) + b.slice(13, 20) + b.slice(21, 43)) === toNum(b[43]) || chk(b.slice(0, 10) + d + dc + e + ec + b.slice(28, 43)) === toNum(b[43]));
    };
    /** repairs a second line the reader got slightly wrong (one letter dropped, added or swapped) - only accepted when ALL the check digits agree */
    var fixB = function (b) {
        var i, k, t;
        if (b.length === 44 && okB(b)) { return b; }
        if (b.length === 43) { for (i = 0; i <= 43; i++) { for (k = 0; k < CH.length; k++) { t = b.slice(0, i) + CH[k] + b.slice(i); if (okB(t)) { return t; } } } }
        else if (b.length === 45 || b.length === 46) { for (i = 0; i < b.length; i++) { t = b.slice(0, i) + b.slice(i + 1); if (b.length === 45 ? okB(t) : !!fixB(t)) { return b.length === 45 ? t : fixB(t); } } }
        else if (b.length === 44) {
            /* a single look-alike letter (O/0, I/1, S/5, Z/2, B/8, G/6) is repaired; anything else is not guessed */
            var G = ['0OQDR', '1IL', '5S', '2Z', '8B', '6G', 'UV', 'MN', 'EF']; /* HKPX142: also Q/R, U/V, M/N, E/F, still only accepted when every check digit agrees */
            for (i = 0; i < 44; i++) { G.forEach(function (g) { if (g.indexOf(b[i]) < 0) { return; } for (var q = 0; q < g.length; q++) { var t2 = b.slice(0, i) + g[q] + b.slice(i + 1); if (!t && g[q] !== b[i] && okB(t2)) { t = t2; } } }); if (t) { return t; } }
        }
        return null;
    };
    var coerce = function (b) {
        var nat = toAlp(b.slice(10, 13));
        return nat === 'PAK' ? toAlp(b.slice(0, 2)) + toNum(b.slice(2, 9)) + b.slice(9) : b;
    };

    /** every valid passport found in the text (a photo may hold several) */
    P.parseAll = function (text) {
        var lines = String(text || '').toUpperCase().split(/\r?\n/).map(function (l) { return l.replace(/[^A-Z0-9<]/g, ''); }).filter(function (l) { return l.length >= 28; });
        var out = [], seen = {};
        for (var i = 0; i < lines.length - 1; i++) {
            var a = lines[i], b = lines[i + 1];
            if (a.length < 30 || b.length < 41 || a[0] !== 'P') { continue; }
            a = (a + '<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<').slice(0, 44);

            /* the empty personal-number zone is all '<' filler: the reader often shows K / L / C there */
            if (b.length >= 36 && b.length < 44) { b = b.slice(0, 28) + new Array(45 - b.length).join('<') + b.slice(28); }
            if (b.length === 44) { var op = b.slice(28, 42); if (!/[A-JM-Z]/.test(op.replace(/[KLC]/g, '')) ) { b = b.slice(0, 28) + op.replace(/[KLC]/g, '<') + (/[KLC]/.test(b[42]) ? '<' : b[42]) + b[43]; } }
            var fx = fixB(coerce(b)) || fixB(b);
            if (!fx) { continue; }
            var c2 = coerce(fx); if (okB(c2)) { fx = c2; }
            b = fx;

            var number = b.slice(0, 9), nat = toAlp(b.slice(10, 13)), dob = toNum(b.slice(13, 19)), sex = b[20], exp = toNum(b.slice(21, 27));
            var nz = tidyNames(a), names = nz.split('<<'), surname = toAlp(names[0].replace(/</g, ' ')).trim(), given = toAlp((names.slice(1).join(' ') || '').replace(/</g, ' ')).replace(/\s+/g, ' ').trim();
            var ey = 2000 + (+exp.slice(0, 2)), bd = +dob.slice(0, 2), by = bd > (new Date().getFullYear() % 100) ? 1900 + bd : 2000 + bd;
            var pn = number.replace(/</g, '');
            if (nat === 'PAK' && !/^[A-Z]{2}\d{7}$/.test(pn)) { continue; }
            if (seen[pn]) { i++; continue; }
            seen[pn] = 1;

            out.push({
                surname: surname, givenName: given, passport: pn, nationality: nat.replace(/</g, ''),
                sex: sex === 'M' || sex === 'F' ? sex : '', expiry: ey + '-' + exp.slice(2, 4) + '-' + exp.slice(4, 6), dob: by + '-' + dob.slice(2, 4) + '-' + dob.slice(4, 6)
            });
            i++;
        }
        return out;
    };

    P.parseMrz = function (text) { return P.parseAll(text)[0] || null; };

    P.loadOcr = function () {
        if (window.Tesseract) { return Promise.resolve(); }
        return new Promise(function (res, rej) {
            /* the reader is a UMD file: hide the page's AMD loader for a moment so it registers the global Tesseract */
            var amd = window.define, back = function () { if (amd) { window.define = amd; } };
            window.define = undefined;
            var s = document.createElement('script'); s.src = TESS;
            s.onload = function () { back(); window.Tesseract ? res() : rej(new Error('ocr-load')); };
            s.onerror = function () { back(); rej(new Error('ocr-load')); };
            document.head.appendChild(s);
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

    /** Rebuilds the text from the reader's character boxes: a '<' filler is a short glyph, so any short glyph is turned back into '<' (stops filler being read as K, L, C...). */
    function textFromData(data) {
        var lines = [];
        try {
            (data.blocks || []).forEach(function (bl) { (bl.paragraphs || []).forEach(function (pa) { (pa.lines || []).forEach(function (ln) {
                var syms = []; (ln.words || []).forEach(function (w) { (w.symbols || []).forEach(function (sy) { syms.push(sy); }); });
                if (!syms.length) { return; }
                var hs = syms.filter(function (y) { return /[A-Z0-9]/.test(y.text); }).map(function (y) { return y.bbox.y1 - y.bbox.y0; }).sort(function (x, y) { return x - y; });
                var med = hs.length ? hs[Math.floor(hs.length * 0.6)] : 0;
                lines.push(syms.map(function (y) {
                    var h = y.bbox.y1 - y.bbox.y0;
                    return (med && h < med * 0.74) || y.text === '<' ? '<' : y.text;
                }).join(''));
            }); }); });
        } catch (e) { lines = []; }
        return lines.length ? lines.join('\n') : data.text;
    }

    /** file(s) -> Promise(list of passports). One photo can hold several passports; several files are read one after another. */
    P.scan = function (files, progress) {
        files = Array.prototype.slice.call(files && files.length != null && !files.name ? files : [files]);
        return P.loadOcr().then(function () {
            progress && progress('Reading passport…');
            return window.Tesseract.createWorker('eng', 1, {workerPath: LIB + '/worker.min.js', corePath: LIB, langPath: LIB, workerBlobURL: false, gzip: true, cacheMethod: 'write'});
        }, function () { throw new Error('The passport reader could not be loaded. Check the internet connection and try again, or type the details by hand.'); })
            .then(function (worker) {
                var all = [], seen = {}, failed = 0;
                var add = function (list, src) { list.forEach(function (d) { if (!seen[d.passport]) { seen[d.passport] = 1; d.file = src; all.push(d); } }); return list.length; }; /* HKPX141: every passport remembers the photo it was read from */
                var run = function (file, crop) {
                    return fileToCanvas(file, crop).then(function (c) {
                        return worker.setParameters({tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<', tessedit_pageseg_mode: '6'})
                            .then(function () { return worker.recognize(c, {}, {blocks: true, text: true}); }).then(function (r) { return P.parseAll(textFromData(r.data)).concat(P.parseAll(r.data.text)); });
                    });
                };
                var chain = Promise.resolve();
                files.forEach(function (file) {
                    chain = chain.then(function () { return run(file, true); }).then(function (a) {
                        /* a photo may show more than one passport: always look at the whole picture too */
                        return run(file, false).then(function (b) { return add(a.concat(b), file); });
                    }).then(function (n) { if (!n) { failed++; } });
                });
                return chain.then(function () { worker.terminate(); all.failed = failed; return all; }, function (e) { worker.terminate(); throw e; });
            }).then(function (list) {
                if (!list.length) { throw new Error('The passport photo could not be read with full accuracy. Please upload a clear, straight, well-lit photo of the photo page, showing the two lines of < characters at the bottom, or type the details by hand.'); }
                return list;
            });
    };

    return P;
});
