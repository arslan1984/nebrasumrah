define(
    'custom:views/dashlets/hotel-kurki-dashboard4',
    ['views/dashlets/abstract/base'],
    (BaseView) => {

        /*
         * Hotel Kurki Dashboard - one card with the whole front desk overview:
         * quick actions, room / check-in / check-out / revenue tiles, occupancy, today's arrivals and
         * departures, room status, housekeeping, revenue summary, recent bookings, portal import status.
         * All numbers come from the CRM (rooms, bookings) and refresh by themselves.
         */

    if (!window.hkFitGrid) {
        /* the dashboard page is exactly as tall as its dashlets: never a long empty scroll below them */
        window.hkFitGrid = function () {
            var g = document.querySelector('.home-content .grid-stack, .dashlets.grid-stack');

            if (!g) { return false; }

            var top = g.getBoundingClientRect().top, max = 0;

            g.querySelectorAll(':scope > .grid-stack-item').forEach(function (i) {
                max = Math.max(max, i.getBoundingClientRect().bottom - top);
            });

            if (max > 0) {
                var h = Math.ceil(max + 12) + 'px';

                if (g.style.height !== h) { g.style.setProperty('height', h, 'important'); }
            }

            return true;
        };

        window.hkWatchGrid = function () {
            if (window.__hkGridTimer) { return; }

            window.__hkGridTimer = setInterval(function () {
                if (!window.hkFitGrid() && !/#Home|^$|#$/.test(location.hash)) {
                    clearInterval(window.__hkGridTimer);
                    window.__hkGridTimer = null;
                }
            }, 600);
        };
    }

        return class extends BaseView {

            templateContent = `
                <style>
                    .hkd { --navy:#0a2c55; --navy2:#0e3d73; --ink:#10243f; --muted:#6b7f9b; --line:#e3eaf4; --gold:#d9b25f;
                           font-family: "Inter","Segoe UI",Arial,sans-serif; color: var(--ink); }
                    .hkd * { box-sizing: border-box; }
                    .hkd a { text-decoration: none; }

                    /* banner */
                    .hkd-banner { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
                                  min-height: 118px; padding: 18px 22px; border-radius: 18px; overflow: visible; z-index: 5; margin-bottom: 14px;
                                  background: linear-gradient(90deg, rgba(4,21,40,0.96) 0%, rgba(4,21,40,0.82) 38%, rgba(10,44,85,0.35) 70%, rgba(10,44,85,0.1) 100%),
                                              url('client/custom/img/hotel-banner.jpg') center right / cover no-repeat,
                                              linear-gradient(135deg, #041528, #0e3d73);
                                  border: 1px solid rgba(217,178,95,0.5); box-shadow: 0 8px 24px rgba(4,21,40,0.22); }
                    .hkd-welcome small { display: block; font-size: 17px; color: rgba(255,255,255,0.85); }
                    .hkd-welcome b { display: block; font-size: 30px; font-weight: 800; line-height: 1.15; color: #fff; }
                    .hkd-welcome span { display: block; margin-top: 4px; font-size: 12.5px; color: rgba(255,255,255,0.78); }
                    .hkd-actions { display: flex; gap: 10px; flex-wrap: wrap; }
                    .hkd-btn { display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border: 0; border-radius: 12px; cursor: pointer;
                               background: #fff; color: var(--navy); font-size: 13px; font-weight: 700; box-shadow: 0 3px 10px rgba(4,21,40,0.14); }
                    .hkd-btn:hover { transform: translateY(-1px); }
                    .hkd-btn.primary { background: linear-gradient(135deg, #0a2c55, #1565c0); color: #fff; }
                    .hkd-btn.gold { background: linear-gradient(135deg, #d9b25f, #f1d9a0); color: #041528; }

                    /* tiles */
                    .hkd-import { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; padding: 10px 16px; border-radius: 14px; background: linear-gradient(135deg, #041528, #0a2c55); border: 1px solid rgba(217,178,95,0.4); color: #e6effb; font-size: 12.5px; }
                    .hkd-alerts { display: flex; flex-wrap: wrap; gap: 8px; margin: -4px 0 14px; align-items: center; }
                    .hkd-alerts:empty { display: none; }
                    .hkd-alerts .lead { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #5f7391; margin-right: 4px; }
                    .hkd-alert { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 99px; font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid transparent; transition: transform .12s, box-shadow .12s; }
                    .hkd-alert:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(8,34,68,.14); }
                    .hkd-alert b { font-size: 14px; font-weight: 800; }
                    .hkd-alert.red { background: #fde8e8; color: #b42318; border-color: #f7c7c2; }
                    .hkd-alert.amber { background: #fff3df; color: #a85d00; border-color: #f5d9a8; }
                    .hkd-alert.blue { background: #e6f0fd; color: #1b5fc2; border-color: #c4d9f6; }
                    .hkd-alert.grey { background: #eef1f6; color: #44556e; border-color: #d9e0ec; }
                    .hkd-alert.green { background: #e3f6ea; color: #1a7f45; border-color: #bfe6cc; cursor: default; }
                    .hkd-search { position: relative; margin-top: 12px; max-width: 520px; }
                    .hkd-search > .fas { position: absolute; left: 14px; top: 12px; color: #9aa8bd; font-size: 13px; }
                    .hkd-search input { width: 100%; box-sizing: border-box; height: 38px; padding: 0 14px 0 38px; border-radius: 99px; border: 1px solid rgba(217,178,95,.5); background: rgba(255,255,255,.96); color: #0d2748; font-size: 13.5px; outline: none; }
                    .hkd-search input:focus { box-shadow: 0 0 0 3px rgba(217,178,95,.35); }
                    .hkd-search-res { display: none; position: absolute; z-index: 50; left: 0; right: 0; top: 44px; background: #fff; border-radius: 14px; box-shadow: 0 14px 36px rgba(8,34,68,.28); max-height: 360px; overflow: auto; color: #0d2748; }
                    .hkd-search-res .grp { padding: 8px 14px 4px; font-size: 10.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #5f7391; background: #f4f7fc; }
                    .hkd-search-res .it { padding: 8px 14px; font-size: 13px; cursor: pointer; border-top: 1px solid #edf1f7; display: flex; justify-content: space-between; gap: 10px; }
                    .hkd-search-res .it:hover { background: #eef4ff; }
                    .hkd-search-res .it em { font-style: normal; display: inline; }
                    .hkd-search-res .it .t { color: #0d2748; font-weight: 600; }
                    .hkd-search-res .it .s { color: #5f7391; white-space: nowrap; font-size: 12px; }
                    .hkd-search-res .none { padding: 14px; color: #5f7391; font-size: 13px; }
                    .hkd-clock { position: absolute; top: 12px; right: 22px; transform: scale(.92); transform-origin: top right; display: flex; align-items: center; gap: 16px; padding: 10px 18px; border-radius: 16px; background: rgba(255,255,255,.07); border: 1px solid rgba(217,178,95,.45); backdrop-filter: blur(4px); text-align: center; }
                    .hkd-clock .cl { display: flex; flex-direction: column; align-items: center; gap: 2px; }
                    .hkd-clock small { display: block; font-size: 9px; letter-spacing: .12em; color: #e6c77d; font-weight: 700; margin-top: 3px; }
                    .hkd-clock b { display: block; font-size: 14px; font-weight: 800; color: #fff; letter-spacing: .03em; font-variant-numeric: tabular-nums; }
                    .hkd-clock i { width: 1px; align-self: stretch; background: rgba(217,178,95,.4); }
                    .hkd-clock svg line.h, .hkd-clock svg line.m, .hkd-clock svg line.s { transform-origin: 50px 50px; }
                    @media (max-width: 900px) { .hkd-clock { position: static; margin-bottom: 8px; } }
                    .hkd-task .hkd-count { font-style: normal; font-size: 11px; font-weight: 800; background: #eef1f6; color: #44556e; border-radius: 99px; padding: 2px 8px; margin-left: 6px; }
                    .hkd-task .tk { display: flex; justify-content: space-between; gap: 10px; padding: 8px 4px; border-top: 1px solid #edf1f7; font-size: 12.5px; cursor: pointer; color: #0d2748; }
                    .hkd-task .tk:first-child { border-top: 0; }
                    .hkd-task .tk:hover { background: #f4f8ff; }
                    .hkd-task .tk em { font-style: normal; color: #5f7391; white-space: nowrap; font-size: 11.5px; }
                    .hkd-task .tk b { font-weight: 700; }
                    .hkd-task .ok { color: #1a7f45; font-size: 12.5px; padding: 8px 2px; }
                    .hkd-import-dot { width: 10px; height: 10px; min-width: 10px; border-radius: 50%; background: #9aa8bd; }
                    .hkd-import-text { flex: 1; min-width: 0; line-height: 1.4; overflow-wrap: anywhere; }
                    .hkd-import-btn { padding: 7px 18px; border: 0; border-radius: 999px; background: linear-gradient(135deg, #d9b25f, #f1d9a0); color: #041528; font-size: 12px; font-weight: 800; cursor: pointer; white-space: nowrap; }
                    .hkd-import-btn:disabled { opacity: .6; cursor: wait; }
                    .hkd-import-msg { margin: -8px 0 14px; padding: 8px 14px; border-radius: 10px; font-size: 12px; display: none; }
                    .hkd-import-msg.ok { display: block; background: #e6f8ee; color: #11693f; }
                    .hkd-import-msg.bad { display: block; background: #fdeaea; color: #a32727; }
                    .hkd-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
                    .hkd-tile { position: relative; padding: 14px; border-radius: 16px; border: 1px solid var(--line); background: #fff; cursor: pointer;
                                box-shadow: 0 4px 14px rgba(8,34,68,0.06); display: grid; grid-template-columns: 48px 1fr; column-gap: 12px; align-items: center; }
                    .hkd-tile:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(8,34,68,0.12); }
                    .hkd-tile.t1 { background: linear-gradient(135deg,#eaf8f1,#fff); } .hkd-tile.t2 { background: linear-gradient(135deg,#eaf0ff,#fff); }
                    .hkd-tile.t3 { background: linear-gradient(135deg,#e6f6fd,#fff); } .hkd-tile.t4 { background: linear-gradient(135deg,#fff3e3,#fff); }
                    .hkd-tile.t5 { background: linear-gradient(135deg,#f3ecff,#fff); }
                    .hkd-ic { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 19px; }
                    .hkd-num { font-size: 29px; font-weight: 800; line-height: 1.1; color: var(--navy); }
                    .hkd-lab { font-size: 12.5px; font-weight: 600; color: var(--ink); margin-top: 2px; }
                    .hkd-sub { font-size: 11px; color: var(--muted); }
                    .hkd-meter { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; margin-top: 10px; font-size: 11.5px; font-weight: 700; color: var(--ink); }
                    .hkd-meter i { flex: 1; height: 7px; border-radius: 99px; background: #e5ebf4; overflow: hidden; display: block; }
                    .hkd-meter i em { display: block; height: 100%; border-radius: 99px; }
                    .hkd-badge { grid-column: 1 / -1; justify-self: end; margin-top: 6px; padding: 2px 9px; border-radius: 99px; font-size: 11px; font-weight: 700; background: #e3f6ec; color: #17803f; }
                    .hkd-badge.down { background: #fde8e8; color: #b42323; }

                    /* cards */
                    .hkd-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
                    .hkd-card { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 16px 18px; box-shadow: 0 4px 14px rgba(8,34,68,0.06); min-width: 0; }
                    .hkd-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
                    .hkd-head h4 { margin: 0; font-size: 15px; font-weight: 800; color: var(--navy); display: flex; align-items: center; gap: 9px; }
                    .hkd-head h4 .fas { color: var(--navy2); }
                    .hkd-head a { font-size: 11.5px; font-weight: 600; color: #2f80ed; cursor: pointer; }

                    /* donut */
                    .hkd-occ { display: grid; grid-template-columns: 150px 1fr; gap: 16px; align-items: center; }
                    .hkd-donut { position: relative; width: 150px; height: 150px; border-radius: 50%; background: conic-gradient(#2f80ed 0 0%, #e3e9f2 0 100%); }
                    .hkd-donut::after { content: ""; position: absolute; inset: 15px; border-radius: 50%; background: #fff; }
                    .hkd-donut div { position: absolute; inset: 0; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
                    .hkd-donut b { font-size: 28px; font-weight: 800; color: var(--navy); line-height: 1; }
                    .hkd-donut span { font-size: 11px; color: var(--muted); margin-top: 3px; }
                    .hkd-legend { width: 100%; border-collapse: collapse; font-size: 12.5px; }
                    .hkd-legend td { padding: 7px 0; border-bottom: 1px solid #eef2f8; }
                    .hkd-legend td:nth-child(2), .hkd-legend td:nth-child(3) { text-align: right; font-weight: 700; }
                    .hkd-legend td:nth-child(3) { color: var(--muted); font-weight: 500; width: 46px; }
                    .hkd-legend tr.total td { border-bottom: 0; font-weight: 800; color: var(--navy); }
                    .hkd-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 8px; }
                    .hkd-pax { margin-top: 10px; font-size: 11.5px; color: var(--muted); }
                    .hkd-pax b { color: var(--navy); }

                    /* lists */
                    .hkd-list { width: 100%; border-collapse: collapse; font-size: 12.5px; }
                    .hkd-list th { text-align: left; font-size: 10.5px; font-weight: 700; color: var(--muted); padding: 0 0 7px; border-bottom: 1px solid var(--line); }
                    .hkd-list td { padding: 7px 0; border-bottom: 1px solid #f0f3f9; vertical-align: middle; }
                    .hkd-list td:nth-child(2), .hkd-list th:nth-child(2) { width: 18%; }
                    .hkd-list td:nth-child(3), .hkd-list th:nth-child(3) { width: 24%; color: var(--muted); }
                    .hkd-person { display: flex; align-items: center; gap: 9px; min-width: 0; }
                    .hkd-person span.n { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; color: var(--ink); }
                    .hkd-person small { display: block; font-size: 10.5px; color: var(--muted); font-weight: 400; }
                    .hkd-av { width: 28px; height: 28px; min-width: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: #fff; }
                    .hkd-empty { padding: 22px 0; text-align: center; font-size: 12px; color: var(--muted); }
                    .hkd-done { opacity: .5; }

                    /* room status */
                    .hkd-rs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
                    .hkd-rs div { text-align: center; padding: 9px 4px; border-radius: 12px; border: 1px solid transparent; font-size: 11.5px; font-weight: 600; }
                    .hkd-rs div .fas { display: block; font-size: 17px; margin-bottom: 3px; }
                    .hkd-rs div b { display: block; font-size: 19px; font-weight: 800; margin-top: 1px; }
                    .hkd-bar { display: flex; height: 11px; border-radius: 99px; overflow: hidden; background: #e5ebf4; margin: 14px 0 9px; }
                    .hkd-bar i { display: block; height: 100%; }
                    .hkd-keys { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 11px; color: var(--ink); }

                    /* housekeeping */
                    .hkd-hk { display: grid; grid-template-columns: 124px 1fr; gap: 14px; align-items: center; }
                    .hkd-hk .hkd-donut { width: 124px; height: 124px; background: conic-gradient(#1faa6b 0 0%, #e3e9f2 0 100%); }
                    .hkd-hk .hkd-donut::after { inset: 13px; }
                    .hkd-hk .hkd-donut b { font-size: 23px; }

                    /* revenue */
                    .hkd-rev { display: flex; align-items: flex-start; justify-content: space-between; }
                    .hkd-rev b.big { font-size: 28px; font-weight: 800; color: var(--navy); }
                    .hkd-rev small { display: block; font-size: 11px; color: var(--muted); }
                    .hkd-bars { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; align-items: end; height: 104px; margin-top: 10px; }
                    .hkd-bars div { min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; height: 100%; font-size: 10.5px; color: var(--muted); }
                    .hkd-bars i { display: block; width: 70%; min-height: 4px; border-radius: 5px 5px 0 0; background: linear-gradient(180deg, #4b95f3, #2f6fd8); margin-bottom: 5px; }
                    .hkd-bars div.today i { background: linear-gradient(180deg, #f1d9a0, #d9b25f); }
                    .hkd-money { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 10px; font-size: 11.5px; color: var(--muted); }
                    .hkd-money b { color: var(--navy); }


                    /* vouchers and operations */
                    .hkd-ops { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
                    .hkd-op { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; cursor: pointer; border-left: 4px solid var(--c, #2f80ed); transition: transform .12s, box-shadow .12s; }
                    .hkd-op:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(10,44,85,0.12); }
                    .hkd-op b { display: block; font-size: 24px; font-weight: 800; color: var(--navy); line-height: 1.1; }
                    .hkd-op span { display: block; font-size: 11.5px; font-weight: 600; color: var(--muted); margin-top: 3px; }
                    .hkd-op.warn b { color: #c2272d; }
                    .hkd-sec { display: flex; align-items: center; justify-content: space-between; margin: 4px 2px 8px; font-size: 13px; font-weight: 800; color: var(--navy); }
                    .hkd-sec a { font-size: 11.5px; font-weight: 600; color: var(--navy2); cursor: pointer; }
                    .hkd-pill.Draft { background: #e8ecf2; color: #4a5a70; } .hkd-pill.Approved { background: #dff5e8; color: #17703f; }
                    .hkd-pill.Paid { background: #dff5e8; color: #17703f; } .hkd-pill.Unpaid { background: #fde2e2; color: #a12727; } .hkd-pill.Partially { background: #fff1d6; color: #9a6400; }
                    .hkd-hand { display: inline-block; margin-left: 6px; padding: 1px 7px; border-radius: 99px; font-size: 10px; font-weight: 800; background: #fde2e2; color: #a12727; }
                    .hkd-recent tr[data-go] { cursor: pointer; } .hkd-recent tr[data-go]:hover td { background: #f6f9fe; }
                    @media (max-width: 1200px) { .hkd-ops { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
                    @media (max-width: 640px) { .hkd-ops { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

                    /* recent + footer */
                    .hkd-recent { overflow-x: auto; margin-bottom: 14px; }
                    .hkd-recent table { width: 100%; min-width: 620px; border-collapse: collapse; font-size: 12.5px; }
                    .hkd-recent th { text-align: left; font-size: 10.5px; font-weight: 700; color: var(--muted); padding: 0 8px 7px 0; border-bottom: 1px solid var(--line); }
                    .hkd-recent td { padding: 8px 8px 8px 0; border-bottom: 1px solid #f0f3f9; }
                    .hkd-recent td a { color: var(--navy2); font-weight: 700; cursor: pointer; }
                    .hkd-pill { display: inline-block; padding: 2px 10px; border-radius: 99px; font-size: 11px; font-weight: 700; background: #e8eef7; color: #35507a; }
                    .hkd-pill.Confirmed { background: #dff5e8; color: #17703f; } .hkd-pill.Pending { background: #fff1d6; color: #9a6400; }
                    .hkd-pill.CheckedIn { background: #dcebff; color: #0e4a99; } .hkd-pill.CheckedOut { background: #e8ecf2; color: #4a5a70; }
                    .hkd-pill.Cancelled { background: #fde2e2; color: #a12727; }
                    .hkd-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 11px 18px; border-radius: 14px;
                                background: linear-gradient(90deg, #eaf2fd, #f4f8fe); border: 1px solid var(--line); font-size: 12px; color: var(--navy); }
                    .hkd-foot .fas { margin-right: 7px; color: var(--navy2); }
                    .hkd-foot em { font-style: normal; color: var(--muted); margin-left: 6px; }

                    @media (max-width: 1200px) { .hkd-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } .hkd-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
                    @media (max-width: 760px) {
                        .hkd-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } .hkd-tile:last-child { grid-column: span 2; } .hkd-row { grid-template-columns: 1fr; }
                        .hkd-occ { grid-template-columns: 1fr; justify-items: center; } .hkd-welcome b { font-size: 24px; } .hkd-btn { padding: 9px 12px; }
                    }
                </style>

                <div class="hkd">
                    <div class="hkd-banner">
                        <div class="hkd-clock"><div class="cl"><svg viewBox="0 0 100 100" width="84" height="84" data-hk-analog="Asia/Karachi"><circle cx="50" cy="50" r="47" fill="#071d38" stroke="#d9b25f" stroke-width="3"/><g stroke="#e6c77d" stroke-width="2" stroke-linecap="round"><line x1="50" y1="7" x2="50" y2="14"/><line x1="93" y1="50" x2="86" y2="50"/><line x1="50" y1="93" x2="50" y2="86"/><line x1="7" y1="50" x2="14" y2="50"/></g><g stroke="rgba(230,199,125,.45)" stroke-width="1"><line x1="75" y1="8.7" x2="71.5" y2="14.8"/><line x1="91.3" y1="25" x2="85.2" y2="28.5"/><line x1="91.3" y1="75" x2="85.2" y2="71.5"/><line x1="75" y1="91.3" x2="71.5" y2="85.2"/><line x1="25" y1="91.3" x2="28.5" y2="85.2"/><line x1="8.7" y1="75" x2="14.8" y2="71.5"/><line x1="8.7" y1="25" x2="14.8" y2="28.5"/><line x1="25" y1="8.7" x2="28.5" y2="14.8"/></g><line class="h" x1="50" y1="50" x2="50" y2="29" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><line class="m" x1="50" y1="50" x2="50" y2="17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><line class="s" x1="50" y1="56" x2="50" y2="14" stroke="#d9b25f" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#d9b25f"/></svg><small>PAKISTAN</small><b data-hk-clock="Asia/Karachi">--:--</b></div><i></i><div class="cl"><svg viewBox="0 0 100 100" width="84" height="84" data-hk-analog="Asia/Riyadh"><circle cx="50" cy="50" r="47" fill="#071d38" stroke="#d9b25f" stroke-width="3"/><g stroke="#e6c77d" stroke-width="2" stroke-linecap="round"><line x1="50" y1="7" x2="50" y2="14"/><line x1="93" y1="50" x2="86" y2="50"/><line x1="50" y1="93" x2="50" y2="86"/><line x1="7" y1="50" x2="14" y2="50"/></g><g stroke="rgba(230,199,125,.45)" stroke-width="1"><line x1="75" y1="8.7" x2="71.5" y2="14.8"/><line x1="91.3" y1="25" x2="85.2" y2="28.5"/><line x1="91.3" y1="75" x2="85.2" y2="71.5"/><line x1="75" y1="91.3" x2="71.5" y2="85.2"/><line x1="25" y1="91.3" x2="28.5" y2="85.2"/><line x1="8.7" y1="75" x2="14.8" y2="71.5"/><line x1="8.7" y1="25" x2="14.8" y2="28.5"/><line x1="25" y1="8.7" x2="28.5" y2="14.8"/></g><line class="h" x1="50" y1="50" x2="50" y2="29" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><line class="m" x1="50" y1="50" x2="50" y2="17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><line class="s" x1="50" y1="56" x2="50" y2="14" stroke="#d9b25f" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#d9b25f"/></svg><small>MAKKAH &amp; MADINAH</small><b data-hk-clock="Asia/Riyadh">--:--</b></div></div>
                        <div class="hkd-welcome">
                            <small>Welcome back,</small>
                            <b>Nebras Travel Travel Voucher &amp; Kurki System</b>
                            <span style="color:#e6c77d;font-weight:600;letter-spacing:.04em;margin-top:6px"><i class="far fa-calendar-alt" style="margin-right:7px"></i><em data-hk-date style="font-style:normal"></em><em style="font-style:normal;opacity:.7;margin:0 10px">|</em>Umrah &bull; Tickets &bull; Hotels &bull; Transport &mdash; your day at a glance</span>
                            <div class="hkd-search"><span class="fas fa-search"></span><input type="text" data-hk-search placeholder="Search voucher, booking, guest, agent ..." autocomplete="off"><div class="hkd-search-res" data-hk-res></div></div>
                        </div>
                        <div class="hkd-actions">
                            <button type="button" class="hkd-btn primary" data-go="#CBooking/create"><span class="fas fa-plus"></span> New Booking</button>
                            <button type="button" class="hkd-btn gold" data-act="scan"><span class="fas fa-qrcode"></span> Scan Voucher</button>
                            <button type="button" class="hkd-btn gold" data-go="#CHotelVoucher/create"><span class="fas fa-file-invoice"></span> Travel Voucher</button>
                            <button type="button" class="hkd-btn" data-go="#CHotelVoucher"><span class="fas fa-list"></span> All Vouchers</button>
                            <button type="button" class="hkd-btn" data-go="#CTransport"><span class="fas fa-bus"></span> Transport</button>
                            <button type="button" class="hkd-btn" data-go="#CBooking/list/primaryFilter=arrivalsToday"><span class="fas fa-sign-in-alt"></span> Check In</button>
                            <button type="button" class="hkd-btn" data-go="#CBooking/list/primaryFilter=departuresToday"><span class="fas fa-sign-out-alt"></span> Check Out</button>
                            <button type="button" class="hkd-btn" data-go="#CRoom"><span class="fas fa-bed"></span> View Rooms</button>
                            <button type="button" class="hkd-btn" data-url="?entryPoint=roomAvailability"><span class="fas fa-calendar-check"></span> Room Availability Report</button>
                        </div>
                    </div>

                    <div class="hkd-import">
                        <span class="hkd-import-dot" data-import-dot></span>
                        <span class="hkd-import-text" data-import-text>Voucher auto import: checking ...</span>
                        <button type="button" class="hkd-import-btn" data-act="importNow"><span class="fas fa-sync-alt"></span> Run now</button>
                    </div>
                    <div class="hkd-import-msg" data-import-msg></div>
                    <div class="hkd-alerts" data-alerts></div>

                    <div class="hkd-tiles">
                        <div class="hkd-tile t1" data-go="#CRoom/list/primaryFilter=available">
                            <div class="hkd-ic" style="background:#1faa6b"><span class="fas fa-bed"></span></div>
                            <div><div class="hkd-num" data-v="free">–</div><div class="hkd-lab">Available Rooms</div><div class="hkd-sub">of <span data-v="total">–</span> total</div></div>
                            <div class="hkd-meter"><i><em data-bar="free" style="background:#1faa6b;width:0"></em></i><span data-v="freePct">–</span></div>
                        </div>
                        <div class="hkd-tile t2" data-go="#CRoom/list/primaryFilter=occupied">
                            <div class="hkd-ic" style="background:#4258e8"><span class="fas fa-bed"></span></div>
                            <div><div class="hkd-num" data-v="occupied">–</div><div class="hkd-lab">Occupied Rooms</div><div class="hkd-sub">of <span data-v="total2">–</span> total</div></div>
                            <div class="hkd-meter"><i><em data-bar="occupied" style="background:#4258e8;width:0"></em></i><span data-v="occupiedPct">–</span></div>
                        </div>
                        <div class="hkd-tile t3" data-go="#CBooking/list/primaryFilter=arrivalsToday">
                            <div class="hkd-ic" style="background:#2fa8dd"><span class="fas fa-sign-in-alt"></span></div>
                            <div><div class="hkd-num" data-v="arrivals">–</div><div class="hkd-lab">Today's Check-ins</div><div class="hkd-sub"><span data-v="paxArrivals">–</span> guests arriving</div></div>
                        </div>
                        <div class="hkd-tile t4" data-go="#CBooking/list/primaryFilter=departuresToday">
                            <div class="hkd-ic" style="background:#f5a132"><span class="fas fa-sign-out-alt"></span></div>
                            <div><div class="hkd-num" data-v="departures">–</div><div class="hkd-lab">Today's Check-outs</div><div class="hkd-sub"><span data-v="paxDepartures">–</span> guests departing</div></div>
                        </div>
                        <div class="hkd-tile t5" data-go="#CHotelVoucher/list/primaryFilter=createdToday">
                            <div class="hkd-ic" style="background:#9b5de5"><span class="fas fa-coins"></span></div>
                            <div><div class="hkd-num" data-v="revToday">–</div><div class="hkd-lab">Today's Booking Value</div><div class="hkd-sub">PKR <span data-v="revToday3">–</span> · SAR <span data-v="revTodaySar">–</span></div></div>
                            <div class="hkd-badge" data-v="revChange">–</div>
                        </div>
                    </div>

                    <div class="hkd-row">
                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-chart-bar"></span> Occupancy Overview</h4></div>
                            <div class="hkd-occ">
                                <div class="hkd-donut" data-donut="occ"><div><b data-v="occRate">–</b><span>Occupancy Rate</span></div></div>
                                <table class="hkd-legend">
                                    <tr data-go="#CRoom/list/primaryFilter=available" style="cursor:pointer"><td><i class="hkd-dot" style="background:#1faa6b"></i>Available</td><td data-v="free2">–</td><td data-v="freePct2">–</td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=occupied" style="cursor:pointer"><td><i class="hkd-dot" style="background:#2f80ed"></i>Occupied</td><td data-v="occupied2">–</td><td data-v="occupiedPct2">–</td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=reserved" style="cursor:pointer"><td><i class="hkd-dot" style="background:#f5a132"></i>Reserved</td><td data-v="reserved">–</td><td data-v="reservedPct">–</td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=cleaning" style="cursor:pointer"><td><i class="hkd-dot" style="background:#9b5de5"></i>Cleaning</td><td data-v="cleaning">–</td><td data-v="cleaningPct">–</td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=blocked" style="cursor:pointer"><td><i class="hkd-dot" style="background:#e5484d"></i>Out of Order</td><td data-v="blocked">–</td><td data-v="blockedPct">–</td></tr>
                                    <tr class="total"><td>Total Rooms</td><td data-v="total3">–</td><td></td></tr>
                                </table>
                            </div>
                            <div class="hkd-pax">Guests in house: <b data-v="paxInHouse">–</b> &nbsp;·&nbsp; Guests of active bookings: <b data-v="paxActive">–</b></div>
                        </div>

                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-user"></span> Today's Arrivals</h4><a data-go="#CBooking/list/primaryFilter=arrivalsToday">View All</a></div>
                            <table class="hkd-list"><thead><tr><th>Guest</th><th>Room</th><th>Time</th></tr></thead><tbody data-list="arrivals"></tbody></table>
                        </div>

                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-sign-out-alt"></span> Today's Departures</h4><a data-go="#CBooking/list/primaryFilter=departuresToday">View All</a></div>
                            <table class="hkd-list"><thead><tr><th>Guest</th><th>Room</th><th>Time</th></tr></thead><tbody data-list="departures"></tbody></table>
                        </div>
                    </div>

                    <div class="hkd-row">
                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-bed"></span> Room Status</h4><a data-go="#CRoom/list/primaryFilter=available">View All</a></div>
                            <div class="hkd-rs">
                                <div data-go="#CRoom/list/primaryFilter=available" style="cursor:pointer;background:#eaf8f1;color:#1a7f50"><span class="fas fa-bed"></span>Available<b data-v="free3">–</b></div>
                                <div data-go="#CRoom/list/primaryFilter=occupied" style="cursor:pointer;background:#eaf0ff;color:#2a4fc1"><span class="fas fa-user"></span>Occupied<b data-v="occupied3">–</b></div>
                                <div data-go="#CRoom/list/primaryFilter=reserved" style="cursor:pointer;background:#fff3e3;color:#b9670c"><span class="fas fa-calendar-alt"></span>Reserved<b data-v="reserved2">–</b></div>
                                <div data-go="#CRoom/list/primaryFilter=blocked" style="cursor:pointer;background:#fdeaea;color:#c2272d"><span class="fas fa-exclamation-triangle"></span>Out of Order<b data-v="blocked2">–</b></div>
                            </div>
                            <div class="hkd-bar" data-bar-stack="rooms"></div>
                            <div class="hkd-keys" data-keys="rooms"></div>
                        </div>

                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-broom"></span> Housekeeping</h4><a data-go="#CRoom/list/primaryFilter=cleaning">View All</a></div>
                            <div class="hkd-hk">
                                <div class="hkd-donut" data-donut="hk"><div><b data-v="readyPct">–</b><span>Rooms Ready</span></div></div>
                                <table class="hkd-legend">
                                    <tr data-go="#CRoom/list/primaryFilter=available" style="cursor:pointer"><td><i class="hkd-dot" style="background:#1faa6b"></i>Clean &amp; ready</td><td data-v="clean4">–</td><td></td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=cleaning" style="cursor:pointer"><td><i class="hkd-dot" style="background:#9b5de5"></i>In Progress</td><td data-v="cleaning2">–</td><td></td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=occupied" style="cursor:pointer"><td><i class="hkd-dot" style="background:#2f80ed"></i>In use (guest in room)</td><td data-v="occupied4">–</td><td></td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=blocked" style="cursor:pointer"><td><i class="hkd-dot" style="background:#e5484d"></i>Out of Order</td><td data-v="blocked3">–</td><td></td></tr>
                                    <tr class="total"><td>Total Rooms</td><td data-v="total4">–</td><td></td></tr>
                                </table>
                            </div>
                        </div>

                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-chart-line"></span> Revenue Summary</h4><a data-go="#CBooking/list/primaryFilter=active">View All</a></div>
                            <div class="hkd-rev">
                                <div><b class="big">PKR <span data-v="revToday2">–</span> &nbsp;·&nbsp; SAR <span data-v="revTodaySar2">–</span></b><small>Today's booking value<br>Yesterday: <span data-v="revYest2">–</span></small></div>
                                <span class="hkd-badge" style="grid-column:auto;margin:0" data-v="revChange2">–</span>
                            </div>
                            <div class="hkd-bars" data-bars="week"></div>
                            <div class="hkd-money"><span>Voucher profit: <b data-v="mProfitPkr">–</b> PKR</span><span>Balance due: <b data-v="mBalPkr">–</b> PKR</span></div>
                        </div>
                    </div>

                    <div class="hkd-sec"><span><span class="fas fa-file-invoice"></span> Travel Vouchers</span><a data-go="#CHotelVoucher">All vouchers</a></div>
                    <div class="hkd-ops">
                        <div class="hkd-op" style="--c:#8a96a8" data-go="#CHotelVoucher/list/primaryFilter=draft"><b data-v="vDraft">–</b><span>Draft</span></div>
                        <div class="hkd-op" style="--c:#f5a132" data-go="#CHotelVoucher/list/primaryFilter=pending"><b data-v="vPending">–</b><span>Pending approval</span></div>
                        <div class="hkd-op" style="--c:#1faa6b" data-go="#CHotelVoucher/list/primaryFilter=approved"><b data-v="vApproved">–</b><span>Approved</span></div>
                        <div class="hkd-op" style="--c:#e5484d" data-go="#CHotelVoucher/list/primaryFilter=cancelled"><b data-v="vCancelled">–</b><span>Cancelled</span></div>
                        <div class="hkd-op warn" style="--c:#d9534f" data-go="#CHotelVoucher/list/primaryFilter=byHand"><b data-v="vByHand">–</b><span>Book hotel by hand</span></div>
                        <div class="hkd-op" style="--c:#9b5de5" data-go="#CHotelVoucher/list/primaryFilter=unpaid"><b data-v="vUnpaid">–</b><span>Unpaid / part paid</span></div>
                    </div>
                    <div class="hkd-sec"><span><span class="fas fa-bus"></span> Transport, Travel &amp; Money</span></div>
                    <div class="hkd-ops">
                        <div class="hkd-op" style="--c:#2fa8dd" data-go="#CTransport/list/primaryFilter=today"><b data-v="tToday">–</b><span>Transport today</span></div>
                        <div class="hkd-op warn" style="--c:#d9534f" data-go="#CTransport/list/primaryFilter=unconfirmed"><b data-v="tUnconfirmed">–</b><span>Transport not confirmed</span></div>
                        <div class="hkd-op" style="--c:#2f80ed" data-go="#CHotelVoucher/list/primaryFilter=travelSoon"><b data-v="vTravel">–</b><span>Vouchers travelling in 7 days</span></div>
                        <div class="hkd-op" style="--c:#f5a132" data-go="#CBooking/list/primaryFilter=pending"><b data-v="bPending">–</b><span>Bookings waiting confirmation</span></div>
                        <div class="hkd-op" style="--c:#9b5de5" data-go="#CBooking/list/primaryFilter=balanceDue"><b data-v="bDue">–</b><span>Bookings with balance due</span></div>
                        <div class="hkd-op" style="--c:#1faa6b" data-go="#CHotelVoucher/list/primaryFilter=createdToday"><b data-v="vToday">–</b><span>Vouchers created today</span></div>
                    </div>

                    <div class="hkd-row" style="grid-template-columns: repeat(2, minmax(0, 1fr))">
                        <div class="hkd-card hkd-recent">
                            <div class="hkd-head"><h4><span class="fas fa-file-invoice"></span> Latest Vouchers</h4><a data-go="#CHotelVoucher">View All</a></div>
                            <table>
                                <thead><tr><th>Voucher</th><th>Family head</th><th>PAX</th><th>Travel</th><th>Status</th><th>Payment</th></tr></thead>
                                <tbody data-list="vouchers"></tbody>
                            </table>
                        </div>
                        <div class="hkd-card hkd-recent">
                            <div class="hkd-head"><h4><span class="fas fa-plane-departure"></span> Departing in the Next 7 Days</h4><a data-go="#CHotelVoucher/list/primaryFilter=travelSoon">View All</a></div>
                            <table>
                                <thead><tr><th>Date</th><th>Voucher</th><th>Family head</th><th>PAX</th><th>Flight</th></tr></thead>
                                <tbody data-list="travel"></tbody>
                            </table>
                        </div>
                    </div>
                    <div class="hkd-money" style="margin:0 2px 14px;padding:10px 16px;background:#fff;border:1px solid var(--line);border-radius:14px">
                        <span>Voucher profit: <b data-v="mProfitPkr">–</b> PKR · <b data-v="mProfitSar">–</b> SAR</span>
                        <span>Balance to collect: <b data-v="mBalPkr">–</b> PKR · <b data-v="mBalSar">–</b> SAR</span>
                    </div>

                    <div class="hkd-card hkd-recent">
                        <div class="hkd-head"><h4><span class="fas fa-calendar-check"></span> Recent Bookings</h4><a data-go="#CBooking">View All Bookings</a></div>
                        <table>
                            <thead><tr><th>Booking</th><th>Voucher</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>PAX</th><th>Status</th></tr></thead>
                            <tbody data-list="recent"></tbody>
                        </table>
                    </div>

                    <div class="hkd-foot">
                        <span><span class="fas fa-bell"></span><b>Hotel Kurki</b><em>— Excellence in every stay</em><em data-v="portal">· Portal import: checking ...</em></span>
                        <span><span class="fas fa-sun"></span><span data-v="clock">–</span></span>
                    </div>
                </div>
            `;

            setup() {
                super.setup();

                try {
                    window.__hkIsAdmin = !!this.getUser().isAdmin();
                } catch (e) {}

                /* the layout / lock script is loaded here (the scriptList entry cannot load an AMD module) */
                if (window.Espo && Espo.loader && typeof Espo.loader.requirePromise === 'function') {
                    Espo.loader.requirePromise('custom:hotel-kurki-layout').then(() => {
                        if (this.isRendered && this.isRendered()) {
                            this.reRender();
                        }
                    }).catch(() => {});
                }

                this.events = {
                    'click [data-go], [data-url]': 'actionGo',
                    'click [data-act="scan"]': 'actionScan',
                    'click [data-act="importNow"]': 'actionImportNow'
                };

                this.timer = null;
                this.clockTimer = null;
            }

            afterRender() {
                super.afterRender();
                window.hkWatchGrid();

                try {
                    const d = this.el.querySelector('[data-hk-date]');

                    if (d) {
                        d.textContent = new Date().toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi'});
                    }
                } catch (e) {}

                try {
                    const box = this.el.querySelector('[data-hk-search]');
                    const res = this.el.querySelector('[data-hk-res]');
                    let timer = null;
                    let seq = 0;

                    if (box && res) {
                        const contains = (fields, q) => [{type: 'or', value: fields.map(f => ({type: 'contains', attribute: f, value: q}))}];
                        const get = (entity, fields, select, q) => Espo.Ajax.getRequest(entity, {maxSize: 5, select: select, where: contains(fields, q)}).then(r => r.list || []).catch(() => []);

                        const run = async () => {
                            const q = box.value.trim();
                            const mine = ++seq;

                            if (q.length < 2) {
                                res.style.display = 'none';

                                return;
                            }

                            const [vouchers, bookings, guests] = await Promise.all([
                                get('CHotelVoucher', ['name', 'familyHead', 'agentName', 'manualNo'], 'name,familyHead,agentName,status', q),
                                get('CBooking', ['bookingNumber', 'guestName', 'voucherNo', 'confirmationNumber'], 'bookingNumber,guestName,voucherNo,bookingStatus', q),
                                get('CGuest', ['name'], 'name,voucherNo', q)
                            ]);

                            if (mine !== seq) {
                                return;
                            }

                            const row = (go, title, sub) => '<div class="it" data-hk-go="' + go + '"><em class="t">' + this.esc(title) + '</em><em class="s">' + this.esc(sub || '') + '</em></div>';
                            let html = '';

                            if (vouchers.length) {
                                html += '<div class="grp">Travel vouchers</div>' + vouchers.map(r => row('#CHotelVoucher/view/' + r.id, r.name + ' \u2014 ' + (r.familyHead || ''), (r.agentName || '') + (r.status ? ' \u00b7 ' + r.status : ''))).join('');
                            }

                            if (bookings.length) {
                                html += '<div class="grp">Bookings</div>' + bookings.map(r => row('#CBooking/view/' + r.id, (r.bookingNumber || '') + ' \u2014 ' + (r.guestName || ''), (r.voucherNo || '') + (r.bookingStatus ? ' \u00b7 ' + r.bookingStatus : ''))).join('');
                            }

                            if (guests.length) {
                                html += '<div class="grp">Guests</div>' + guests.map(r => row('#CGuest/view/' + r.id, r.name || '', r.voucherNo || '')).join('');
                            }

                            res.innerHTML = html || '<div class="none">Nothing found for \u201c' + this.esc(q) + '\u201d</div>';
                            res.style.display = 'block';
                        };

                        box.addEventListener('input', () => {
                            clearTimeout(timer);
                            timer = setTimeout(run, 300);
                        });

                        box.addEventListener('keydown', e => {
                            if (e.key === 'Escape') {
                                res.style.display = 'none';
                            }
                        });

                        res.addEventListener('click', e => {
                            const it = e.target.closest('[data-hk-go]');

                            if (it) {
                                res.style.display = 'none';
                                box.value = '';
                                window.location.hash = it.getAttribute('data-hk-go');
                            }
                        });

                        document.addEventListener('click', e => {
                            if (!e.target.closest || !e.target.closest('.hkd-search')) {
                                res.style.display = 'none';
                            }
                        });
                    }
                } catch (e) {}

                try {
                    const paintClock = () => {
                        const nodes = this.el.querySelectorAll('[data-hk-clock]');

                        if (!nodes.length || !this.el.isConnected) {
                            clearInterval(this.hkClock);

                            return;
                        }

                        Array.prototype.forEach.call(nodes, n => {
                            n.textContent = new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit', hour12: true, timeZone: n.getAttribute('data-hk-clock')});
                        });

                        Array.prototype.forEach.call(this.el.querySelectorAll('[data-hk-analog]'), svg => {
                            const parts = new Intl.DateTimeFormat('en-GB', {hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false, timeZone: svg.getAttribute('data-hk-analog')}).formatToParts(new Date());
                            const g = t => Number((parts.find(x => x.type === t) || {}).value || 0);
                            const sec = g('second');
                            const min = g('minute') + sec / 60;
                            const hr = (g('hour') % 12) + min / 60;

                            svg.querySelector('.h').style.transform = 'rotate(' + hr * 30 + 'deg)';
                            svg.querySelector('.m').style.transform = 'rotate(' + min * 6 + 'deg)';
                            svg.querySelector('.s').style.transform = 'rotate(' + sec * 6 + 'deg)';
                        });
                    };

                    clearInterval(this.hkClock);
                    paintClock();
                    this.hkClock = setInterval(paintClock, 1000);
                } catch (e) {}

                try {
                    const loadTasks = async () => {
                        if (!this.el.isConnected || !this.el.querySelector('[data-task]')) {
                            clearInterval(this.hkTasks);

                            return;
                        }

                        const fmt = d => d.toLocaleDateString('en-CA', {timeZone: 'Asia/Karachi'});
                        const today = fmt(new Date());
                        const in3 = fmt(new Date(Date.now() + 3 * 86400000));
                        const get = (entity, select, where) => Espo.Ajax.getRequest(entity, {maxSize: 6, select: select, where: where, orderBy: 'createdAt', order: 'desc'}).catch(() => ({list: [], total: 0}));
                        const voucherWhere = [{type: 'notEquals', attribute: 'status', value: 'Cancelled'}, {type: 'greaterThanOrEquals', attribute: 'travelDate', value: today}, {type: 'lessThanOrEquals', attribute: 'travelDate', value: in3}];

                        const [rooms, flights, unpaid] = await Promise.all([
                            get('CBooking', 'bookingNumber,guestName,pax,roomNumbers', [{type: 'equals', attribute: 'checkIn', value: today}, {type: 'in', attribute: 'bookingStatus', value: ['Pending', 'Confirmed']}, {type: 'or', value: [{type: 'isNull', attribute: 'roomNumbers'}, {type: 'equals', attribute: 'roomNumbers', value: ''}]}]),
                            get('CHotelVoucher', 'name,familyHead,travelDate,departureFlight,depDepartureAt', voucherWhere.concat([{type: 'isNull', attribute: 'depDepartureAt'}])),
                            get('CHotelVoucher', 'name,familyHead,travelDate,paymentStatus', voucherWhere.concat([{type: 'in', attribute: 'paymentStatus', value: ['Unpaid', 'Partially']}]))
                        ]);

                        const show = (key, res, line, go) => {
                            const box = this.el.querySelector('[data-task="' + key + '"]');
                            const cnt = this.el.querySelector('[data-task-count="' + key + '"]');
                            const list = res.list || [];

                            if (cnt) {
                                cnt.textContent = res.total || list.length;
                            }

                            if (box) {
                                box.innerHTML = list.length
                                    ? list.map(r => '<div class="tk" data-hk-go="' + go(r) + '"><b>' + this.esc(line(r)[0]) + '</b><em>' + this.esc(line(r)[1]) + '</em></div>').join('')
                                    : '<div class="ok"><span class="fas fa-check-circle"></span> Nothing to do</div>';
                            }
                        };

                        show('norooms', rooms, r => [(r.bookingNumber || '') + ' \u2014 ' + (r.guestName || ''), (r.pax || 0) + ' guests'], r => '#CBooking/view/' + r.id);
                        show('noflight', flights, r => [(r.name || '') + ' \u2014 ' + (r.familyHead || ''), r.travelDate || ''], r => '#CHotelVoucher/view/' + r.id);
                        show('unpaid', unpaid, r => [(r.name || '') + ' \u2014 ' + (r.familyHead || ''), (r.paymentStatus || '') + ' \u00b7 ' + (r.travelDate || '')], r => '#CHotelVoucher/view/' + r.id);
                    };

                    this.el.addEventListener('click', e => {
                        const it = e.target.closest ? e.target.closest('.hkd-task [data-hk-go]') : null;

                        if (it) {
                            window.location.hash = it.getAttribute('data-hk-go');
                        }
                    });

                    clearInterval(this.hkTasks);
                    loadTasks();
                    this.hkTasks = setInterval(loadTasks, 90000);
                } catch (e) {}

                this.load();
                this.tick();

                clearInterval(this.timer);
                clearInterval(this.clockTimer);

                this.timer = setInterval(() => this.load(), 90000);
                this.clockTimer = setInterval(() => this.tick(), 30000);
            }


            /* Umrah package and group flight bookings: seats waiting for payment, holds about to expire, flights leaving soon */
            hkExtraAlerts(box) {
                /* Makkah / Madinah check-ins and check-outs due today and tomorrow, opens the Check-In / Check-Out report */
                fetch('?entryPoint=stayCounts', {credentials: 'same-origin', cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(d => {
                    if (!d || !box.isConnected) { return; }

                    const rows = [];

                    [['Makkah', 'checkIn', 'check-in', 'fa-sign-in-alt', 'green', 'in'], ['Makkah', 'checkOut', 'check-out', 'fa-sign-out-alt', 'amber', 'out'],
                     ['Madinah', 'checkIn', 'check-in', 'fa-sign-in-alt', 'green', 'in'], ['Madinah', 'checkOut', 'check-out', 'fa-sign-out-alt', 'amber', 'out']].forEach(x => {
                        const c = (d[x[0]] || {})[x[1]] || {today: 0, tomorrow: 0};

                        if (!c.today && !c.tomorrow) { return; }

                        const txt = '<b>' + c.today + '</b> ' + x[0] + ' ' + x[2] + '(s) today' + (c.tomorrow ? ' &nbsp;&middot;&nbsp; <b>' + c.tomorrow + '</b> tomorrow' : '');
                        rows.push('<span class="hkd-alert ' + x[4] + '" data-url="?entryPoint=stayReport&city=' + x[0] + '&type=' + x[5] + '&from=' + (c.today ? d.dates.today : d.dates.tomorrow) + '&to=' + (c.today ? d.dates.today : d.dates.tomorrow) + '"><span class="fas ' + x[3] + '"></span>' + txt + '</span>');
                    });

                    if (!rows.length) { return; }

                    if (box.querySelector('.hkd-alert.green') && !box.querySelector('.lead')) { box.innerHTML = '<span class="lead">Needs attention</span>'; }

                    box.insertAdjacentHTML('afterbegin', rows.join(''));
                }).catch(() => {});

                const cap = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
                const quiet = x => { if (x) { x.errorIsHandled = true; } };
                const count = (scope, where) => Espo.Ajax.getRequest(scope, {maxSize: 1, select: 'id', where: where}).then(r => r.total || 0).catch(x => { quiet(x); return 0; });
                const held = scope => Espo.Ajax.getRequest(scope, {maxSize: 200, select: 'id,holdExpiry', where: [{type: 'equals', attribute: 'status', value: 'On Hold'}]})
                    .then(r => r.list || []).catch(x => { quiet(x); return []; });
                const today = this.getDateTime().getToday();
                const week = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
                const dep = [{type: 'between', attribute: 'departureDate', value: [today, week]}, {type: 'in', attribute: 'status', value: ['Opened', 'Sold']}];
                const done = [{type: 'equals', attribute: 'status', value: 'Confirmed'}, {type: 'today', attribute: 'confirmedAt'}];

                Promise.all([held('CPackageBooking'), held('CGroupBooking'), count('CPackageBooking', done), count('CGroupBooking', done), count('CPackage', dep), count('CAirGroup', dep)]).then(r => {
                    const soon = list => list.filter(x => x.holdExpiry && new Date(String(x.holdExpiry).replace(' ', 'T') + 'Z').getTime() - Date.now() < 3600e3).length;
                    const items = [
                        [soon(r[0]) + soon(r[1]), 'red', 'fa-hourglass-end', 'seat hold(s) expire within 1 hour', '#CPackageBooking/list/primaryFilter=onHold'],
                        [r[0].length, 'amber', 'fa-kaaba', 'Umrah package booking(s) on hold - awaiting payment', '#CPackageBooking/list/primaryFilter=onHold'],
                        [r[1].length, 'amber', 'fa-plane', 'group flight booking(s) on hold - awaiting payment', '#CGroupBooking/list/primaryFilter=onHold'],
                        [r[2], 'green', 'fa-check-circle', 'Umrah package booking(s) confirmed today', '#CPackageBooking'],
                        [r[3], 'green', 'fa-check-circle', 'group flight booking(s) confirmed today', '#CGroupBooking'],
                        [r[4], 'blue', 'fa-kaaba', 'Umrah package(s) departing in 7 days', '#CPackage'],
                        [r[5], 'blue', 'fa-plane-departure', 'group flight(s) departing in 7 days', '#CAirGroup']
                    ].filter(i => Number(i[0]) > 0);

                    if (!items.length || !box.isConnected) { return; }

                    if (box.querySelector('.hkd-alert.green') && !box.querySelector('.lead')) { box.innerHTML = '<span class="lead">Needs attention</span>'; }

                    box.insertAdjacentHTML('beforeend', items.map(i => '<span class="hkd-alert ' + i[1] + '" data-go="' + i[4] + '"><span class="fas ' + i[2] + '"></span><b>' + this.num(i[0]) + '</b> ' + cap(i[3]) + '</span>').join(''));
                });
            }

            onRemove() {
                clearInterval(this.timer);
                clearInterval(this.clockTimer);

                if (super.onRemove) {
                    super.onRemove();
                }
            }

            actionGo(event) {
                const url = event.currentTarget.getAttribute('data-url');

                if (url) {
                    window.open(url, '_blank');

                    return;
                }

                const target = event.currentTarget.getAttribute('data-go');

                if (target) {
                    window.location.hash = target;
                }
            }

            /** opens the voucher scanner (works even when the Data Center card is not on the dashboard) */
            actionScan() {
                const button = document.querySelector('[data-action="scanVoucher"]');

                if (button) {
                    button.click();

                    return;
                }

                let holder = document.getElementById('hk-scan-holder');

                if (!holder) {
                    holder = document.createElement('div');
                    holder.id = 'hk-scan-holder';
                    holder.style.display = 'none';
                    document.body.appendChild(holder);
                }

                const open = view => {
                    try {
                        view.render().then(() => view.actionScanVoucher());
                    } catch (e) {
                        window.alert('The scanner could not start: ' + (e && e.message ? e.message : e));
                    }
                };

                if (this._scanView) {
                    open(this._scanView);

                    return;
                }

                this.createView('hkScanner', 'custom:views/dashlets/hotel-kurki-data-center', {
                    selector: '#hk-scan-holder',
                    el: '#hk-scan-holder',
                    id: 'hkScanner',
                    name: 'HotelKurkiDataCenter',
                    dashletName: 'HotelKurkiDataCenter'
                }, view => {
                    this._scanView = view;
                    open(view);
                }).catch(e => {
                    window.alert('The scanner could not start: ' + (e && e.message ? e.message : e));
                });
            }

            /* ---------------- helpers ---------------- */

            esc(value) {
                return String(value === null || value === undefined ? '' : value)
                    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            }

            num(value) {
                return (Number(value) || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
            }

            pct(part, whole) {
                return whole > 0 ? Math.round(part * 100 / whole) : 0;
            }

            key(date) {
                const p = n => String(n).padStart(2, '0');

                return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate());
            }

            time12(value) {
                const m = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));

                if (!m) {
                    return '–';
                }

                const hour = Number(m[1]);

                return String(hour % 12 || 12).padStart(2, '0') + ':' + m[2] + ' ' + (hour >= 12 ? 'PM' : 'AM');
            }

            short(date) {
                const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date || ''));

                return m ? m[3] + '.' + m[2] + '.' + m[1] : '–';
            }

            set(name, value) {
                const items = this.el.querySelectorAll('[data-v="' + name + '"]');

                Array.prototype.forEach.call(items, element => {
                    element.textContent = String(value);
                });
            }

            async fetchAll(entityType, select, where, orderBy, order, limit) {
                const size = 200;
                const all = [];

                let offset = 0;

                while (offset < (limit || 4000)) {
                    const params = { select: select, maxSize: size, offset: offset, where: where || [] };

                    if (orderBy) {
                        params.orderBy = orderBy;
                        params.order = order || 'asc';
                    }

                    const response = await Espo.Ajax.getRequest(entityType, params);
                    const list = (response && response.list) || [];

                    all.push(...list);
                    offset += size;

                    if (list.length < size) {
                        break;
                    }
                }

                return all;
            }

            avatar(name, index) {
                const colors = ['#2f80ed', '#4258e8', '#2fa8dd', '#1faa6b', '#9b5de5', '#f5a132'];
                const parts = String(name || '?').trim().split(/\s+/);
                const initials = ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();

                return '<span class="hkd-av" style="background:' + colors[index % colors.length] + '">' + this.esc(initials) + '</span>';
            }

            tick() {
                const now = new Date();

                this.set('clock', now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + '  |  ' +
                    now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
            }

            /* ---------------- data ---------------- */

            async load() {
                if (!this.el) {
                    return;
                }

                const today = this.key(new Date());

                const bookingFields = 'bookingNumber,voucherNo,guestName,roomNumbers,pax,checkIn,checkOut,checkInTime,checkOutTime,bookingStatus,totalAmount,amountPaid,balance,createdAt';

                try {
                    const [rooms, current, week, recent] = await Promise.all([
                        this.fetchAll('CRoom', 'roomNumber,roomStatus'),
                        this.fetchAll('CBooking', bookingFields, [
                            { type: 'in', attribute: 'bookingStatus', value: ['Pending', 'Confirmed', 'Checked In', 'Checked Out'] },
                            { type: 'greaterThanOrEquals', attribute: 'checkOut', value: today }
                        ]),
                        this.fetchAll('CHotelVoucher', 'createdAt,totalSelling,sellCurrency', [
                            { type: 'greaterThanOrEquals', attribute: 'createdAt', value: new Date(Date.now() - 8 * 86400000).toISOString().slice(0, 10) + ' 00:00:00' },
                            { type: 'notEquals', attribute: 'status', value: 'Cancelled' }
                        ]),
                        this.fetchAll('CBooking', bookingFields, [], 'createdAt', 'desc', 8)
                    ]);

                    let stats = null;

                    try {
                        stats = await Espo.Ajax.getRequest('HotelKurki/RoomStats');
                    } catch (error) {
                        stats = null;
                    }

                    this.drawRooms(rooms, stats);
                    this.drawBookings(current, today);
                    this.drawRevenue(week, current);
                    this.drawRecent(recent.slice(0, 8));
                } catch (error) {
                    console.error('Hotel Kurki dashboard:', error);
                }

                try {
                    this.drawOps(await Espo.Ajax.getRequest('HotelKurki/OpsStats'));
                } catch (error) {
                    console.error('Hotel Kurki dashboard (vouchers):', error);
                }

                try {
                    const imports = await Espo.Ajax.getRequest('HotelKurki/ImportStatus');
                    this.renderImport(imports);

                    this.set('portal', !imports.configured ? '· Portal import: not set up'
                        : '· Portal import: ' + (imports.lastOk === false ? 'problem' : 'running') + ' · imported today: ' + (imports.importedToday || 0));
                } catch (error) {
                    this.set('portal', '');
                }
            }

            renderImport(s) {
                const text = this.el.querySelector('[data-import-text]');
                const dot = this.el.querySelector('[data-import-dot]');

                if (!text || !dot) {
                    return;
                }

                let message;
                let color = '#9aa8bd';

                if (!s.configured) {
                    message = 'Voucher auto import: settings problem - ' + (s.configError || 'create data/hotel-kurki-portal.json');
                } else if (!s.enabled) {
                    message = 'Voucher auto import: switched off';
                } else if (!s.lastRun) {
                    message = 'Voucher auto import: waiting for the first run';
                    color = '#d9b25f';
                } else {
                    const minutes = Math.max(0, Math.round((Date.now() - new Date(s.lastRun).getTime()) / 60000));
                    const ago = minutes < 1 ? 'just now' : (minutes < 60 ? minutes + ' min ago' : Math.round(minutes / 60) + ' h ago');

                    message = 'Voucher auto import ' + (s.lastOk ? 'running' : 'problem') + ' · checked ' + ago +
                        ' · imported today: ' + (s.importedToday || 0) + (s.lastMessage ? ' · ' + s.lastMessage : '');
                    color = s.lastOk ? '#35d07f' : '#ff6b6b';
                }

                dot.style.background = color;
                text.textContent = message;
            }

            async actionImportNow() {
                const button = this.el.querySelector('[data-act="importNow"]');
                const box = this.el.querySelector('[data-import-msg]');

                if (button) {
                    button.disabled = true;
                    button.textContent = 'Checking ...';
                }

                try {
                    const result = await Espo.Ajax.postRequest('HotelKurki/ImportNow', {}, { timeout: 180000 });

                    box.className = 'hkd-import-msg ' + (result.ok ? 'ok' : 'bad');
                    box.textContent = (result.ok ? '' : 'Problem: ') + (result.message || 'Done.');
                } catch (error) {
                    box.className = 'hkd-import-msg bad';
                    box.textContent = 'Import failed: ' + ((error && (error.statusText || error.message)) || 'unknown error');
                }

                if (button) {
                    button.disabled = false;
                    button.innerHTML = '<span class="fas fa-sync-alt"></span> Run now';
                }

                this.load();
            }

            drawOps(o) {
                const v = o.vouchers || {};
                const t = o.transport || {};
                const b = o.bookings || {};
                const m = o.money || {};
                const n = x => this.num(x || 0);

                const map = {
                    vDraft: v.draft, vPending: v.pending, vApproved: v.approved, vCancelled: v.cancelled, vByHand: v.byHand, vUnpaid: v.unpaid,
                    vTravel: v.travelSoon, vToday: v.createdToday, tToday: t.today, tUnconfirmed: t.unconfirmed, bPending: b.pending, bDue: b.balanceDue,
                    mProfitPkr: m.profitPkr, mProfitSar: m.profitSar, mBalPkr: m.balancePkr, mBalSar: m.balanceSar
                };

                Object.keys(map).forEach(k => this.set(k, n(map[k])));

                /* things that need attention today */
                const alertBox = this.el.querySelector('[data-alerts]');

                if (alertBox) {
                    const items = [
                        [v.byHand, 'red', 'fa-hand-paper', 'hotel(s) to book by hand', '#CHotelVoucher/list/primaryFilter=byHand'],
                        [v.pending, 'amber', 'fa-hourglass-half', 'voucher(s) waiting approval', '#CHotelVoucher/list/primaryFilter=pending'],
                        [t.unconfirmed, 'amber', 'fa-bus', 'transport trip(s) not confirmed', '#CTransport/list/primaryFilter=unconfirmed'],
                        [b.pending, 'blue', 'fa-calendar-check', 'booking(s) waiting confirmation', '#CBooking/list/primaryFilter=pending'],
                        [v.travelSoon, 'blue', 'fa-plane-departure', 'voucher(s) travelling in 7 days', '#CHotelVoucher/list/primaryFilter=travelSoon'],
                        [v.draft, 'grey', 'fa-pen', 'draft voucher(s)', '#CHotelVoucher/list/primaryFilter=draft']
                    ].filter(i => Number(i[0]) > 0);

                    alertBox.innerHTML = items.length
                        ? '<span class="lead">Needs attention</span>' + items.map(i => '<span class="hkd-alert ' + i[1] + '" data-go="' + i[4] + '"><span class="fas ' + i[2] + '"></span><b>' + this.num(i[0]) + '</b> ' + (i[3].charAt(0).toUpperCase() + i[3].slice(1)) + '</span>').join('')
                        : '<span class="hkd-alert green"><span class="fas fa-check-circle"></span> All clear &mdash; nothing needs attention right now</span>';

                    this.hkExtraAlerts(alertBox);
                }

                const empty = (cols, text) => '<tr><td colspan="' + cols + '"><div class="hkd-empty">' + text + '</div></td></tr>';
                const pill = x => x ? '<span class="hkd-pill ' + this.esc(String(x).replace(/\s+/g, '')) + '">' + this.esc(x) + '</span>' : '–';

                const body = this.el.querySelector('[data-list="vouchers"]');

                if (body) {
                    body.innerHTML = (o.recent || []).length ? o.recent.map(r =>
                        '<tr data-go="#CHotelVoucher/view/' + this.esc(r.id) + '"><td><a>' + this.esc(r.name || '–') + '</a>' + (r.byHand ? '<span class="hkd-hand">BY HAND</span>' : '') + '</td>' +
                        '<td>' + this.esc(r.head || r.agent || '–') + '</td><td>' + this.esc(r.pax || 0) + '</td><td>' + this.esc(r.travelDate || '–') + '</td>' +
                        '<td>' + pill(r.status) + '</td><td>' + pill(r.payment) + '</td></tr>'
                    ).join('') : empty(6, 'No vouchers yet.');
                }

                const travel = this.el.querySelector('[data-list="travel"]');

                if (travel) {
                    travel.innerHTML = (o.travel || []).length ? o.travel.map(r =>
                        '<tr data-go="#CHotelVoucher/view/' + this.esc(r.id) + '"><td>' + this.esc(r.travelDate || '–') + '</td><td><a>' + this.esc(r.name || '–') + '</a></td>' +
                        '<td>' + this.esc(r.head || '–') + '</td><td>' + this.esc(r.pax || 0) + '</td><td>' + this.esc((r.flight || '–') + (r.sector ? ' · ' + r.sector : '')) + '</td></tr>'
                    ).join('') : empty(5, 'No departures in the next 7 days.');
                }
            }

            drawRooms(rooms, stats) {
                const count = status => rooms.filter(r => r.roomStatus === status).length;

                const live = stats && typeof stats.total === 'number' && stats.total > 0;
                const total = live ? stats.total : rooms.length;
                const free = live ? stats.available : count('Available');
                const occupied = live ? stats.occupied : count('Occupied');
                const reserved = live ? stats.reserved : count('Reserved');
                const cleaning = live ? stats.cleaning : count('Cleaning');
                const blocked = live ? stats.blocked : count('Maintenance') + count('Out of Order');

                const values = {
                    free, free2: free, free3: free, free4: free, clean4: free + reserved, occupied4: occupied,
                    occupied, occupied2: occupied, occupied3: occupied,
                    reserved, reserved2: reserved, reserved3: reserved,
                    cleaning, cleaning2: cleaning,
                    blocked, blocked2: blocked, blocked3: blocked,
                    total, total2: total, total3: total, total4: total
                };

                Object.keys(values).forEach(name => this.set(name, this.num(values[name])));

                this.set('freePct', this.pct(free, total) + '%');
                this.set('freePct2', this.pct(free, total) + '%');
                this.set('occupiedPct', this.pct(occupied, total) + '%');
                this.set('occupiedPct2', this.pct(occupied, total) + '%');
                this.set('reservedPct', this.pct(reserved, total) + '%');
                this.set('cleaningPct', this.pct(cleaning, total) + '%');
                this.set('blockedPct', this.pct(blocked, total) + '%');

                const occRate = this.pct(occupied, total);
                const ready = this.pct(free + reserved, total);

                this.set('occRate', occRate + '%');
                this.set('readyPct', ready + '%');

                const bar = this.el.querySelector('[data-bar="free"]');
                const bar2 = this.el.querySelector('[data-bar="occupied"]');

                if (bar) {
                    bar.style.width = this.pct(free, total) + '%';
                }

                if (bar2) {
                    bar2.style.width = this.pct(occupied, total) + '%';
                }

                const donut = (name, percent, color) => {
                    const element = this.el.querySelector('[data-donut="' + name + '"]');

                    if (element) {
                        element.style.background = 'conic-gradient(' + color + ' 0 ' + percent + '%, #e3e9f2 0 100%)';
                    }
                };

                donut('occ', occRate, '#2f80ed');
                donut('hk', ready, '#1faa6b');

                const segments = [
                    ['Available', free, '#1faa6b'], ['Occupied', occupied, '#2f80ed'], ['Reserved', reserved, '#f5a132'],
                    ['Cleaning', cleaning, '#9b5de5'], ['Out of Order', blocked, '#e5484d']
                ];

                const stack = this.el.querySelector('[data-bar-stack="rooms"]');
                const keys = this.el.querySelector('[data-keys="rooms"]');

                if (stack) {
                    stack.innerHTML = segments.map(s => '<i style="width:' + (total ? s[1] * 100 / total : 0) + '%;background:' + s[2] + '"></i>').join('');
                }

                if (keys) {
                    keys.innerHTML = segments.map(s => '<span><i class="hkd-dot" style="background:' + s[2] + '"></i>' + s[0] + ' ' + this.pct(s[1], total) + '%</span>').join('');
                }
            }

            drawBookings(current, today) {
                const live = ['Pending', 'Confirmed', 'Checked In'];
                const sum = (list, field) => list.reduce((total, b) => total + (Number(b[field]) || 0), 0);

                const arrivals = current.filter(b => b.checkIn === today && live.indexOf(b.bookingStatus) !== -1);
                const departures = current.filter(b => b.checkOut === today && b.bookingStatus !== 'Pending');
                const active = current.filter(b => b.bookingStatus === 'Confirmed' || b.bookingStatus === 'Checked In');
                const inHouse = current.filter(b => b.bookingStatus === 'Checked In');

                this.set('arrivals', this.num(arrivals.length));
                this.set('departures', this.num(departures.length));
                this.set('paxArrivals', this.num(sum(arrivals, 'pax')));
                this.set('paxDepartures', this.num(sum(departures, 'pax')));
                this.set('paxActive', this.num(sum(active, 'pax')));
                this.set('paxInHouse', this.num(sum(inHouse, 'pax')));
                this.set('paid', this.num(sum(active, 'amountPaid')));
                this.set('due', this.num(sum(active, 'balance')));

                const rows = (list, timeField, empty, goAll) => {
                    if (!list.length) {
                        return '<tr><td colspan="3"><div class="hkd-empty">' + empty + '</div></td></tr>';
                    }

                    return list.slice(0, 6).map((b, i) =>
                        '<tr data-go="#CBooking/view/' + this.esc(b.id) + '" style="cursor:pointer" class="' + (b.bookingStatus === 'Checked Out' ? 'hkd-done' : '') + '"><td><div class="hkd-person">' + this.avatar(b.guestName, i) +
                        '<span class="n">' + this.esc(b.guestName || '–') + '<small>' + this.esc(b.pax || 0) + ' guests · ' + this.esc(b.bookingStatus) + '</small></span></div></td>' +
                        '<td>' + this.esc(b.roomNumbers || '–') + '</td><td>' + this.time12(b[timeField]) + '</td></tr>'
                    ).join('') + (list.length > 6 ? '<tr data-go="' + goAll + '" style="cursor:pointer"><td colspan="3"><div class="hkd-empty" style="color:#1b5fc2;font-weight:700">+ ' + (list.length - 6) + ' more &rsaquo; View all</div></td></tr>' : '');
                };

                const arrivalBody = this.el.querySelector('[data-list="arrivals"]');
                const departureBody = this.el.querySelector('[data-list="departures"]');

                if (arrivalBody) {
                    arrivalBody.innerHTML = rows(arrivals, 'checkInTime', 'No arrivals scheduled for today.', '#CBooking/list/primaryFilter=arrivalsToday');
                }

                if (departureBody) {
                    departureBody.innerHTML = rows(departures, 'checkOutTime', 'No departures scheduled for today.', '#CBooking/list/primaryFilter=departuresToday');
                }
            }

            drawRevenue(week, current) {
                const days = [];

                for (let i = 6; i >= 0; i--) {
                    const date = new Date();

                    date.setDate(date.getDate() - i);
                    days.push({ key: this.key(date), label: date.toLocaleDateString('en-US', { weekday: 'short' }), value: 0 });
                }

                week.forEach(b => {
                    const created = new Date(String(b.createdAt || '').replace(' ', 'T') + 'Z');

                    if (isNaN(created.getTime())) {
                        return;
                    }

                    const day = days.find(d => d.key === this.key(created));

                    if (day) {
                        day.value += (Number(b.totalSelling) || 0) * (String(b.sellCurrency || 'PKR') === 'SAR' ? 75 : 1); /* day values are in PKR (SAR x 75) */
                    }
                });

                const today = days[6].value;
                const yesterday = days[5].value;

                this.set('revToday', this.num(today));
                this.set('revToday2', this.num(today));
                this.set('revToday3', this.num(today));
                this.set('revTodaySar', this.num(today / 75));
                this.set('revTodaySar2', this.num(today / 75));
                this.set('revYest', this.num(yesterday) + ' PKR · ' + this.num(yesterday / 75) + ' SAR');
                this.set('revYest2', this.num(yesterday) + ' PKR · ' + this.num(yesterday / 75) + ' SAR');

                let change = '–';
                let down = false;

                if (yesterday > 0) {
                    const diff = Math.round((today - yesterday) * 100 / yesterday);

                    change = (diff >= 0 ? '↑ ' : '↓ ') + Math.abs(diff) + '%';
                    down = diff < 0;
                } else if (today > 0) {
                    change = '↑ new';
                }

                Array.prototype.forEach.call(this.el.querySelectorAll('[data-v="revChange"], [data-v="revChange2"]'), element => {
                    element.textContent = change;
                    element.classList.toggle('down', down);
                });

                const max = Math.max.apply(null, days.map(d => d.value).concat([1]));
                const bars = this.el.querySelector('[data-bars="week"]');

                if (bars) {
                    bars.innerHTML = days.map((d, i) => '<div class="' + (i === 6 ? 'today' : '') + '" title="' + this.num(d.value) + ' PKR · ' + this.num(d.value / 75) + ' SAR"><i style="height:' + Math.max(4, d.value * 86 / max) + 'px"></i>' + d.label + '</div>').join('');
                }
            }

            drawRecent(list) {
                const body = this.el.querySelector('[data-list="recent"]');

                if (!body) {
                    return;
                }

                if (!list.length) {
                    body.innerHTML = '<tr><td colspan="8"><div class="hkd-empty">No bookings yet.</div></td></tr>';

                    return;
                }

                body.innerHTML = list.map(b => '<tr><td><a data-go="#CBooking/view/' + this.esc(b.id) + '">' + this.esc(b.bookingNumber || '–') + '</a></td>' +
                    '<td>' + this.esc(b.voucherNo || '–') + '</td><td>' + this.esc(b.guestName || '–') + '</td><td>' + this.esc(b.roomNumbers || '–') + '</td>' +
                    '<td>' + this.short(b.checkIn) + '</td><td>' + this.short(b.checkOut) + '</td><td>' + this.esc(b.pax || 0) + '</td>' +
                    '<td><span class="hkd-pill ' + this.esc(String(b.bookingStatus || '').replace(/\s+/g, '')) + '">' + this.esc(b.bookingStatus || '–') + '</span></td></tr>').join('');
            }
        };
    }
);
