/* HKLAP200: public landing page only. A small laptop in the hero, and the Agent Login and Register cards get a laptop look
   (dark frame, camera dot, base). Looks only: the forms, fields, buttons and sign-in itself are not touched.
   Nothing here runs inside the CRM (every rule needs the landing layer #hk-lv). */
(function () {
    if (window.__hkLap) { return; }
    window.__hkLap = 1;

    var css =
        /* laptop look for the two cards (not on phones) */
        '@media(min-width:701px){' +
        'body.hk-show-login:has(#hk-lv) #login,#hk-ov2.on .bx{border-radius:14px!important;box-shadow:0 0 0 9px #15171c,0 0 0 10px #4a4e58,0 34px 70px rgba(2,10,28,.6)!important}' +
        /* register card: sit below the top bar, centred in the space left, a little more compact so the base fits */
        '#hk-ov2.on{align-items:flex-start!important;padding-top:78px!important;padding-bottom:42px!important}' +
        '#hk-ov2.on .bx{margin:auto 0!important;padding:22px 28px 24px!important}' +
        '#hk-ov2.on h3{font-size:26px!important}#hk-ov2.on label{margin:8px 0 3px!important}#hk-ov2.on input{height:40px!important}#hk-ov2.on .go{margin-top:14px!important;height:44px!important}#hk-ov2.on .msg{margin-top:6px!important}' +
        '#hk-lapbase{position:fixed;z-index:60;height:13px;pointer-events:none;display:none;background:linear-gradient(#d9dce2,#9096a1);border-radius:0 0 16px 16px/0 0 12px 12px;box-shadow:0 14px 24px rgba(2,10,28,.5)}' +
        '#hk-lapbase:after{content:"";position:absolute;left:50%;top:0;width:15%;height:5px;margin-left:-7.5%;background:#7d838f;border-radius:0 0 8px 8px}' +
        '#hk-lapbase.on{display:block}}' +
        /* hero laptop */
        '#hk-lap{position:absolute;right:6vw;bottom:15vh;width:min(330px,27vw);pointer-events:none;z-index:1;filter:drop-shadow(0 16px 18px rgba(2,10,28,.5));display:none;container-type:inline-size;animation:hklapin .9s ease-out both}' +
        '@keyframes hklapin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}' +
        '@media(min-width:1100px){#hk-lap{display:block}}' +
        'body.hk-show-login #hk-lap,body:has(#hk-ov2.on) #hk-lap{display:none!important}' +
        '#hk-lap .lid{background:#15171c;border-radius:9px 9px 2px 2px;padding:3.2cqw 3.2cqw 2.6cqw;border:1px solid #4a4e58;border-bottom:0;position:relative}' +
        '#hk-lap .lid:before{content:"";position:absolute;top:1.2cqw;left:50%;margin-left:-.7cqw;width:1.4cqw;height:1.4cqw;border-radius:50%;background:#2c2f38}' +
        '#hk-lap .scr{height:44cqw;background:#f4ecd8;border-radius:2px;overflow:hidden;display:flex;font-family:"Segoe UI",Inter,system-ui,Arial,sans-serif;font-size:3.1cqw;color:#0b2a5b;position:relative}' +
        '#hk-lap .sb{width:23%;background:#0b2a5b;color:#dfe8f8;padding:3cqw 1.8cqw;line-height:2}#hk-lap .sb b{color:#e7c873;font-weight:600;display:block;letter-spacing:.08em}#hk-lap .sb .on{background:#1d4c9b;border-radius:2px;color:#fff;padding:0 1cqw}' +
        '#hk-lap .mn{flex:1;position:relative}' +
        '#hk-lap .st{position:absolute;inset:0;padding:2.6cqw;opacity:0;animation:hklaps 12s infinite}#hk-lap .st:nth-child(2){animation-delay:4s}#hk-lap .st:nth-child(3){animation-delay:8s}' +
        '@keyframes hklaps{0%{opacity:0;transform:translateY(5px)}6%,30%{opacity:1;transform:none}36%,100%{opacity:0}}' +
        '#hk-lap .tp{font-weight:700;margin-bottom:2cqw;display:flex;justify-content:space-between}' +
        '#hk-lap .k{background:#fff;border:1px solid #d9c27a;border-radius:4px;padding:1.5cqw 2cqw;margin-bottom:1.6cqw;display:flex;justify-content:space-between;align-items:center}#hk-lap .k b{font-weight:700}' +
        '#hk-lap .gd{background:#0b2a5b;color:#e7c873;border-radius:4px;padding:1.6cqw 2cqw;display:flex;justify-content:space-between;font-weight:700}' +
        '#hk-lap .bs{height:3.4cqw;margin:0 -3%;background:linear-gradient(#d9dce2,#9096a1);border-radius:0 0 3cqw 3cqw/0 0 2cqw 2cqw;position:relative}' +
        '#hk-lap .bs:after{content:"";position:absolute;left:50%;top:0;width:16%;height:1.2cqw;margin-left:-8%;background:#7d838f;border-radius:0 0 2cqw 2cqw}';

    var st = document.createElement('style');
    st.id = 'hk-lap-css';
    st.textContent = css;
    document.head.appendChild(st);

    var HERO = '<div class="lid"><div class="scr"><div class="sb"><b>NEBRAS</b><div>Dashboard</div><div class="on">Live Packages</div><div>Vouchers</div><div>Bookings</div></div><div class="mn">' +
        '<div class="st"><div class="tp"><span>Live Umrah Packages</span><span>178 live</span></div><div class="k"><span>LHE - JED - LHE</span><b>26 Dec</b></div><div class="k"><span>ISB - JED - ISB</span><b>27 Dec</b></div><div class="k"><span>KHI - MED - KHI</span><b>30 Dec</b></div></div>' +
        '<div class="st"><div class="tp"><span>Reserve seats</span><span>LHE - JED</span></div><div class="k"><span>Passengers</span><b>3 adults</b></div><div class="k"><span>Room</span><b>Quad</b></div><div class="gd"><span>Seats on hold</span><span>3</span></div></div>' +
        '<div class="st"><div class="tp"><span>Package Bookings</span><span>Live</span></div><div class="k"><span>UR# On Hold</span><b>3 seats</b></div><div class="k"><span>UB# Confirmed</span><b>2 seats</b></div><div class="gd"><span>Seats updated</span><span>for all agents</span></div></div>' +
        '</div></div></div><div class="bs"></div>';

    var base = document.createElement('div');
    base.id = 'hk-lapbase';
    document.body.appendChild(base);

    function card() {
        var ov = document.querySelector('#hk-ov2.on .bx');
        if (ov) { return ov; }
        if (document.body.classList.contains('hk-show-login') && document.getElementById('hk-lv')) { return document.getElementById('login'); }
        return null;
    }

    function place() {
        var c = card(), lv = document.getElementById('hk-lv');

        if (lv && !document.getElementById('hk-lap')) {
            var h = document.createElement('div');
            h.id = 'hk-lap';
            h.setAttribute('aria-hidden', 'true');
            h.innerHTML = HERO;
            lv.appendChild(h);
        }

        if (!c || window.innerWidth <= 700) { base.classList.remove('on'); return; }
        var r = c.getBoundingClientRect();

        if (r.width < 50 || r.height < 50) { base.classList.remove('on'); return; }
        base.style.left = (r.left - 26) + 'px';
        base.style.width = (r.width + 52) + 'px';
        base.style.top = (r.bottom + 10) + 'px';
        base.classList.add('on');
    }

    setInterval(place, 250);
    window.addEventListener('resize', place);
    place();
})();
