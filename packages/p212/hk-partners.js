/* HKPARTNERS212: public landing page only. A navy band after "What Our Customers Say" with name cards travelling round a ring;
   the names change every few seconds. Airlines come from the live packages (their real logos from the CRM Airlines list),
   hotels are our own hotels (their photos), services are the ones we provide. Nothing here runs inside the CRM or portal
   (every step needs the landing sections #hk-land / #hk-rev). */
(function () {
    if (window.__hkPartners) { return; }
    window.__hkPartners = 1;

    var HOTELS = [
        ['Wedam Six', 'wedam-six'], ['Hamouda Nebras 1 & 2', 'hamouda-nebras-12'], ['White Lion', 'white-lion'], ['Qadat Al Diyafah', 'qadat-al-diyafah'],
        ['Masarat Khalil', 'masarat-khalil'], ['Hamouda Al Masi', 'hamouda-al-masi'], ['Masarat Golden', 'masarat-golden'], ['Land Premium', 'land-premium']
    ];
    var SERVICES = ['Umrah Visa', 'Round Trip Bus Transport', 'Ziyarat', 'Accommodation'];

    function root() {
        var r = document.baseURI.replace(/[?#].*$/, '').replace(/\/portal(\/.*)?$/, '/');
        if (r.charAt(r.length - 1) !== '/') { r = r.replace(/[^\/]*$/, ''); }
        return r;
    }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

    var css =
        '#hk-land section#hk-prt{position:relative;background:#0b2a5b;backdrop-filter:none;padding:54px 5vw;display:flex;align-items:center;justify-content:center;gap:5vw;flex-wrap:wrap;overflow:hidden;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif}' +
        '#hk-prt:before{content:"";position:absolute;right:6%;top:50%;width:560px;height:560px;margin-top:-280px;border-radius:50%;background:radial-gradient(circle,rgba(231,200,115,.16),rgba(231,200,115,0) 66%);pointer-events:none}' +
        '#hk-prt .pt{position:relative;max-width:400px;color:#f4ecd8}' +
        '#hk-prt .pt small{letter-spacing:.18em;text-transform:uppercase;color:#e7c873;font-weight:700;font-size:11px}' +
        '#hk-prt .pt h2{font-family:"Cormorant Garamond",Georgia,serif;font-size:40px;line-height:1.08;margin:8px 0 12px;color:#fff;font-weight:700;text-align:left}' +
        '#hk-prt .pt h2 em{color:#e7c873;font-style:italic}' +
        '#hk-prt .pt p{margin:0 0 18px;font-size:14.5px;line-height:1.6;color:#dfe8f8}' +
        '#hk-prt .ch{display:flex;gap:8px;flex-wrap:wrap}#hk-prt .ch span{border:1px solid rgba(231,200,115,.6);color:#e7c873;border-radius:999px;padding:5px 13px;font-size:12px;font-weight:600}' +
        '#hk-prt .orb{position:relative;width:min(420px,92vw);height:min(420px,92vw);flex:none}' +
        '#hk-prt .ring{position:absolute;inset:12%;border-radius:50%;border:1.5px dashed rgba(231,200,115,.55)}' +
        '#hk-prt .ring2{position:absolute;inset:26%;border-radius:50%;border:1px solid rgba(231,200,115,.22)}' +
        '#hk-prt .core{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff;pointer-events:none}' +
        '#hk-prt .core b{font-family:"Cormorant Garamond",Georgia,serif;font-size:50px;color:#e7c873;line-height:1;font-weight:700}' +
        '#hk-prt .core span{font-size:13.5px;font-weight:600;margin-top:5px;letter-spacing:.03em;max-width:150px;line-height:1.35}' +
        '#hk-prt .card{position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;background:#fff;color:#0b2a5b;border-radius:10px;padding:6px 13px 6px 7px;min-width:124px;box-shadow:0 8px 22px rgba(2,10,28,.42);font-weight:700;font-size:12.5px;white-space:nowrap;will-change:transform;visibility:hidden}' +
        '#hk-prt .card.ok{visibility:visible}' +
        '#hk-prt .card .lg{width:28px;height:28px;border-radius:50%;background:#0b2a5b;color:#e7c873;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex:none;overflow:hidden;border:1px solid #e7c873}' +
        '#hk-prt .card .lg img{width:100%;height:100%;display:block}#hk-prt .card .lg.ai{background:#fff}#hk-prt .card .lg.ai img{object-fit:contain;padding:2px}#hk-prt .card .lg.ht img{object-fit:cover}' +
        '#hk-prt .card .nm{display:flex;flex-direction:column;line-height:1.15;transition:opacity .45s,transform .45s}' +
        '#hk-prt .card .n1{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
        '#hk-prt .card .nm small{font-size:9.5px;font-weight:600;color:#b8862d;letter-spacing:.06em;text-transform:uppercase;margin-top:1px}' +
        '#hk-prt .card.sw .nm,#hk-prt .card.sw .lg{opacity:0}#hk-prt .card .lg{transition:opacity .45s}' +
        '@media(max-width:760px){#hk-land section#hk-prt{padding:38px 16px;gap:18px}#hk-prt .pt{max-width:100%}#hk-prt .pt h2{font-size:31px}#hk-prt .card{font-size:11px;min-width:104px;padding:5px 10px 5px 6px}#hk-prt .card .lg{width:24px;height:24px}#hk-prt .core b{font-size:38px}#hk-prt .ring{inset:17%}#hk-prt .ring2{inset:31%}#hk-prt .card .n1{max-width:112px}#hk-prt .core span{font-size:12px}}';

    var pool = null, started = false;

    function build(sec) {
        var R = root() + 'client/custom/res/hotels/', N = 5, cards = [], used = {}, ang = -1.2, paused = false, vis = true, last = performance.now(), turn = 0;
        var still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
        var airs = pool.airlines.length, total = pool.items.length;

        sec.innerHTML =
            '<div class="pt"><small>Our network</small><h2>Airlines, hotels and <em>services</em> we work with</h2>' +
            '<p>Every Umrah package is built on trusted airlines, our own hotels in Makkah and Madinah, and complete ground services, so your pilgrims travel with confidence.</p>' +
            '<div class="ch"><span>Airlines</span><span>Hotels</span><span>Services</span></div></div>' +
            '<div class="orb" role="img" aria-label="Airlines, hotels and services we work with"><div class="ring"></div><div class="ring2"></div>' +
            '<div class="core"><b>' + total + '</b><span>Airlines, Hotels &amp; Services</span></div></div>';
        var orb = sec.querySelector('.orb');

        function pick() {
            var k, t = 0;
            do { k = Math.floor(Math.random() * pool.items.length); t++; } while (used[k] && t < 60);
            return k;
        }
        function paint(c, k) {
            if (c.k != null) { delete used[c.k]; }
            c.k = k; used[k] = 1;
            var it = pool.items[k], lg = c.el.querySelector('.lg'), nm = c.el.querySelector('.nm');
            if (it.t === 'Airline') {
                lg.className = 'lg ai';
                lg.innerHTML = it.logo ? '<img alt="" src="' + it.logo + '">' : esc(it.n.charAt(0));
            } else if (it.t === 'Hotel') {
                lg.className = 'lg ht';
                lg.innerHTML = '<img alt="" src="' + R + it.f + '/1.jpg" onerror="this.parentNode.textContent=\'' + esc(it.n.charAt(0)) + '\'">';
            } else {
                lg.className = 'lg';
                lg.textContent = it.n.charAt(0);
            }
            nm.innerHTML = '<span class="n1" title="' + esc(it.n) + '">' + esc(it.n) + '</span><small>' + esc(it.t) + '</small>';
        }
        for (var i = 0; i < N; i++) {
            var el = document.createElement('div');
            el.className = 'card';
            el.innerHTML = '<span class="lg"></span><div class="nm"></div>';
            orb.appendChild(el);
            var c = {el: el, k: null};
            paint(c, pick());
            cards.push(c);
        }
        function place() {
            var W = orb.clientWidth, H = orb.clientHeight, Rr = W * (W < 400 ? 0.33 : 0.38), cx = W / 2, cy = H / 2;
            cards.forEach(function (c, i) {
                var a = ang + i * Math.PI * 2 / N, w = c.el.offsetWidth, h = c.el.offsetHeight;
                c.el.style.transform = 'translate(' + Math.round(cx + Rr * Math.cos(a) - w / 2) + 'px,' + Math.round(cy + Rr * Math.sin(a) - h / 2) + 'px)';
                c.el.classList.add('ok');
            });
        }
        function loop(t) {
            if (!document.body.contains(sec)) { return; }
            var d = Math.min((t - last) / 1000, 0.1);
            last = t;
            if (vis && !paused && !still && !document.hidden) { ang += d * 0.22; place(); }
            requestAnimationFrame(loop);
        }
        place();
        requestAnimationFrame(loop);
        var tm = setInterval(function () {
            if (!document.body.contains(sec)) { clearInterval(tm); return; }
            if (paused || !vis || still || document.hidden) { return; }
            var c = cards[turn++ % N];
            c.el.classList.add('sw');
            setTimeout(function () { paint(c, pick()); c.el.classList.remove('sw'); place(); }, 450);
        }, 1500);
        if (window.IntersectionObserver) {
            new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, {threshold: 0}).observe(sec);
        }
        orb.addEventListener('mouseenter', function () { paused = true; });
        orb.addEventListener('mouseleave', function () { paused = false; });
        window.addEventListener('resize', place);
    }

    function ensure() {
        var rev = document.getElementById('hk-rev');
        if (!rev || !pool || document.getElementById('hk-prt')) { return; }
        var sec = document.createElement('section');
        sec.id = 'hk-prt';
        rev.parentNode.insertBefore(sec, rev.nextSibling);
        build(sec);
    }

    function load() {
        if (started) { return; }
        started = true;
        var items = [], airlines = [];

        function finish() {
            HOTELS.forEach(function (h) { items.push({t: 'Hotel', n: h[0], f: h[1]}); });
            SERVICES.forEach(function (s) { items.push({t: 'Service', n: s}); });
            pool = {items: items, airlines: airlines};
            ensure();
        }

        fetch(root() + '?entryPoint=publicPackages').then(function (r) { return r.json(); }).then(function (j) {
            var seen = {}, logos = (j && j.logos) || {};
            ((j && j.list) || []).forEach(function (p) {
                var key = String(p.aname || p.airline || '').toUpperCase().trim();
                if (!key || seen[key]) { return; }
                seen[key] = 1;
                var it = {t: 'Airline', n: String(p.aname || p.airline || '').trim(), logo: logos[p.alogo || ''] || ''};
                airlines.push(it);
                items.push(it);
            });
            finish();
        }).catch(finish);
    }

    var st = document.createElement('style');
    st.id = 'hk-prt-css';
    st.textContent = css;
    document.head.appendChild(st);

    /* the landing sections are drawn a moment after the page loads (and again when the layer is rebuilt) */
    setInterval(function () {
        if (!document.getElementById('hk-rev')) { return; }
        if (!started) { load(); } else { ensure(); }
    }, 1200);
})();
