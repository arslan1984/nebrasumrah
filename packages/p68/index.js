/* HKPR68 - Umrah Packages > Package Selling Report / Daily Package Selling Report (PDF, by dates) */
define('custom:views/pkg-report/index', ['view'], function (View) {

    const MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
    const z = n => String(n).padStart(2, '0');
    const ymd = d => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
    const dmy = s => s ? s.split('-').reverse().join('-') : '';
    const parse = t => { const m = /^\s*(\d{2})-(\d{2})-(\d{4})\s*$/.exec(t || ''); if (!m) { return null; } const d = new Date(+m[3], +m[2] - 1, +m[1]); return (d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1]) ? ymd(d) : null; };
    const fmt = v => { const g = String(v).replace(/\D/g, '').slice(0, 8); let o = g.slice(0, 2); if (g.length > 2) { o += '-' + g.slice(2, 4); } if (g.length > 4) { o += '-' + g.slice(4, 8); } return o; };
    const add = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };

    const CSS = '<style>.pr{font-family:"Segoe UI",Inter,Arial,sans-serif;color:#0a2c55;text-transform:uppercase;padding:4px 2px 20px}.pr h3{margin:0;font-weight:800;font-size:20px}.pr .sub{color:#5b6b85;font-size:12px;margin:3px 0 12px}' +
        '.pr .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;background:#fff;border:1px solid #d9b25f;border-radius:12px;padding:10px 12px;margin-bottom:10px}.pr label{font-size:10px;font-weight:700;color:#5b6b85;display:block}' +
        '.pr .dw{display:flex;align-items:center;gap:3px;position:relative}.pr input[type=text]{width:112px;border:1px solid #c9b98a;border-radius:6px;padding:7px 8px;background:#fffdf6;color:#0a2c55;font:600 12px inherit;text-transform:uppercase}.pr input.bad{border-color:#b00020}' +
        '.pr .cal{cursor:pointer;font-size:17px;padding:0 3px}.pr .dp{position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;padding:0}' +
        '.pr .pre button,.pr .go button{border:1px solid #d9b25f;background:#fff;color:#0a2c55;font:700 11px inherit;border-radius:16px;padding:7px 12px;cursor:pointer;text-transform:uppercase;margin-right:4px}.pr .pre button.on,.pr .go button.p{background:#d9b25f}' +
        '.pr .st{font-size:12px;font-weight:700;margin:2px 0 8px;min-height:16px}.pr .st.e{color:#b00020}.pr iframe{width:100%;height:76vh;border:1px solid #d9b25f;border-radius:10px;background:#fff}</style>';

    return View.extend({
        templateContent: '<div class="pr-host"></div>',

        afterRender: function () {
            const type = this.options.type === 'daily' ? 'daily' : 'package', host = this.el.querySelector('.pr-host');
            const title = type === 'daily' ? 'Daily Package Selling Report' : 'Package Selling Report';
            const sub = type === 'daily' ? 'Bookings made on each date, with the totals by sector, package and customer' : 'Every Umrah package departing in the dates, with seats sold and left';
            let blob = null, name = '', preset = type === 'daily' ? '7' : 'm';

            host.innerHTML = CSS + '<div class="pr"><h3>' + title + '</h3><div class="sub">' + sub + '</div><div class="bar">' +
                '<div class="pre"><label>QUICK</label><button data-p="t">TODAY</button><button data-p="7">LAST 7 DAYS</button><button data-p="n7">NEXT 7 DAYS</button><button data-p="m">THIS MONTH</button></div>' +
                '<div><label>' + (type === 'daily' ? 'BOOKED FROM' : 'DEPARTING FROM') + ' (DD-MM-YYYY)</label><span class="dw"><input type="text" id="pr-f" maxlength="10" placeholder="DD-MM-YYYY" inputmode="numeric" autocomplete="off"><span class="cal" data-c="f">&#128197;</span><input type="date" class="dp" id="pr-fp"></span></div>' +
                '<div><label>TO (DD-MM-YYYY)</label><span class="dw"><input type="text" id="pr-t" maxlength="10" placeholder="DD-MM-YYYY" inputmode="numeric" autocomplete="off"><span class="cal" data-c="t">&#128197;</span><input type="date" class="dp" id="pr-tp"></span></div>' +
                '<div class="go"><button class="p" data-a="show">SHOW REPORT</button><button data-a="view">OPEN PDF</button><button data-a="dl">DOWNLOAD PDF</button></div></div>' +
                '<div class="st" id="pr-s"></div><iframe id="pr-fr" title="Report"></iframe></div>';

            const $ = id => host.querySelector('#' + id), say = (t, e) => { const s = $('pr-s'); s.textContent = t; s.className = 'st' + (e ? ' e' : ''); };

            const setP = p => {
                const t = new Date(); let a = t, b = t;

                if (p === '7') { a = add(t, -6); }
                if (p === 'n7') { b = add(t, 6); }
                if (p === 'm') { a = new Date(t.getFullYear(), t.getMonth(), 1); b = new Date(t.getFullYear(), t.getMonth() + 1, 0); }

                preset = p;
                $('pr-f').value = dmy(ymd(a)); $('pr-t').value = dmy(ymd(b));
                host.querySelectorAll('.pre button').forEach(x => x.classList.toggle('on', x.getAttribute('data-p') === p));
            };

            const run = () => {
                const f = parse($('pr-f').value), t = parse($('pr-t').value);

                $('pr-f').classList.toggle('bad', !f); $('pr-t').classList.toggle('bad', !t);

                if (!f || !t) { return say('Enter both dates as DD-MM-YYYY', true); }
                if (t < f) { $('pr-t').classList.add('bad'); return say('The end date must not be before the start date', true); }

                say('Preparing the report...');

                Espo.Ajax.getRequest('HkPkgReport', {type: type, from: f, to: t}).then(r => {
                    const bin = atob(r.pdf), u = new Uint8Array(bin.length);

                    for (let i = 0; i < bin.length; i++) { u[i] = bin.charCodeAt(i); }

                    if (blob) { URL.revokeObjectURL(blob); }

                    blob = URL.createObjectURL(new Blob([u], {type: 'application/pdf'})); name = r.filename;
                    $('pr-fr').src = blob;
                    say((type === 'daily' ? r.rows + ' BOOKING(S), ' : r.rows + ' PACKAGE(S), ') + r.pax + ' PAX');
                }, x => { if (x) { x.errorIsHandled = true; } say('Could not make the report. Check the dates and try again.', true); });
            };

            host.addEventListener('click', e => {
                const p = e.target.getAttribute('data-p'), a = e.target.getAttribute('data-a'), c = e.target.getAttribute('data-c');

                if (p) { setP(p); run(); }
                if (a === 'show') { run(); }
                if (a === 'view' && blob) { window.open(blob, '_blank'); }
                if (a === 'dl' && blob) { const l = document.createElement('a'); l.href = blob; l.download = name; document.body.appendChild(l); l.click(); l.remove(); }
                if ((a === 'view' || a === 'dl') && !blob) { say('Press SHOW REPORT first', true); }

                if (c) {
                    const pk = $(c === 'f' ? 'pr-fp' : 'pr-tp'), cur = parse($(c === 'f' ? 'pr-f' : 'pr-t').value);

                    pk.value = cur || ymd(new Date());

                    try { pk.showPicker(); } catch (x) { pk.focus(); pk.click(); }
                }
            });

            host.addEventListener('change', e => {
                if ((e.target.id === 'pr-fp' || e.target.id === 'pr-tp') && e.target.value) {
                    $(e.target.id === 'pr-fp' ? 'pr-f' : 'pr-t').value = dmy(e.target.value);
                    host.querySelectorAll('.pre button').forEach(x => x.classList.remove('on'));
                    run();
                }
            });

            host.addEventListener('input', e => {
                if (e.target.id === 'pr-f' || e.target.id === 'pr-t') { e.target.value = fmt(e.target.value); e.target.classList.remove('bad'); host.querySelectorAll('.pre button').forEach(x => x.classList.remove('on')); }
            });

            host.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'pr-f' || e.target.id === 'pr-t')) { run(); } });

            this.once('remove', () => { if (blob) { URL.revokeObjectURL(blob); } });
            setP(preset); run();
        }
    });
});
