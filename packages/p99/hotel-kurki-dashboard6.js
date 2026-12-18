define(
    'custom:views/dashlets/hotel-kurki-dashboard6',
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
                           font-family: "Segoe UI",Arial,sans-serif; color: var(--ink); }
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
                    .hkd-alert.teal { background: #def5f1; color: #0b6b5e; border-color: #aee3da; }
                    .hkd-alert.violet { background: #eee8fb; color: #5a35b0; border-color: #d3c6f2; }
.hkd-alert > span.fas, .hkd-alert > span.far, .hkd-alert > span.fa { width: 26px; height: 26px; flex: 0 0 26px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; margin: 0 !important; background: #0b2a5b !important; color: #f3d98b !important; -webkit-background-clip: border-box !important; background-clip: border-box !important; -webkit-text-fill-color: #f3d98b !important; }
.hkd-alert { padding-left: 8px !important; }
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
                    .hkd-done { opacity: 1; }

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
                    .hkd-ops7 { grid-template-columns: repeat(7, minmax(0, 1fr)) !important; }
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
                    @media (max-width: 1200px) { .hkd-ops, .hkd-ops7 { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } }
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

                    /* ---- redesign: slim hero, today strip, two columns ---- */
                    .hkd-banner { min-height: 0 !important; padding: 12px 20px !important; margin-bottom: 12px !important; flex-wrap: nowrap !important; }
                    .hkd-welcome small { display: none !important; }
                    .hkd-welcome b { font-size: 21px !important; }
                    .hkd-welcome span { margin-top: 2px !important; font-size: 12px !important; }
                    .hkd-search { margin-top: 8px !important; }
                    .hkd-actions { margin-right: 190px; justify-content: flex-end; }
                    .hkd-btn { padding: 8px 14px !important; font-size: 12.5px !important; }
                    .hkd-clock { transform: scale(.66) !important; top: 4px !important; right: 12px !important; }
                    .hkd-import { padding: 6px 14px !important; margin-bottom: 12px !important; font-size: 12.5px; }
                    .hkd-today { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
                    .hkd-today .td { background: #fff; border: 1px solid var(--line); border-top: 3px solid #d9b25f; border-radius: 14px; padding: 10px 14px; cursor: pointer; box-shadow: 0 3px 12px rgba(8,34,68,.06); }
                    .hkd-today .td:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgba(8,34,68,.12); }
                    .hkd-today .td.gold { cursor: default; background: linear-gradient(135deg, #0a2c55, #16438c); border-color: #0a2c55; border-top-color: #f1d9a0; }
                    .hkd-today small { display: block; font-size: 10.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #5f7391; }
                    .hkd-today b { display: block; font-size: 24px; font-weight: 800; line-height: 1.2; color: var(--navy); margin: 2px 0; }
                    .hkd-today em { font-style: normal; font-size: 11.5px; color: #5f7391; }
                    .hkd-today .td.gold small, .hkd-today .td.gold em { color: #e6c77d; } .hkd-today .td.gold b { color: #fff; }
                    .hkd-cols { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 14px; align-items: start; }
                    .hkd-main, .hkd-side { min-width: 0; }
                    .hkd-cols .hkd-card, .hkd-wide .hkd-card { margin-bottom: 14px; border-top: 3px solid #d9b25f; }
                    .hkd-cols .hkd-mofa { margin: 0 0 14px; }
                    .hkd-alerts { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 6px 10px; background: #fff; border: 1px solid var(--line); border-top: 3px solid #d9b25f; border-radius: 16px; padding: 10px 14px 14px; margin: 0 0 14px !important; box-shadow: 0 4px 14px rgba(8,34,68,.06); }
                    .hkd-alerts .lead { grid-column: 1 / -1; font-size: 12px !important; color: var(--navy) !important; margin: 0 0 4px !important; padding: 2px 0 8px; border-bottom: 1px solid #edf1f7; }
                    .hkd-alert { border-radius: 10px !important; position: relative; padding-right: 30px !important; }
                    .hkd-alert::after { content: "›"; position: absolute; right: 12px; font-size: 18px; line-height: 1; opacity: .55; }
                    .hkd-alert.green::after { content: ""; }
                    .hkd-ops7 { grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)) !important; }
                    .hkd-ops7 .hkd-op { --c: #16438c !important; } .hkd-ops7 .hkd-op:nth-child(2) { --c: #c0392b !important; }
                    .hkd-welcome { flex: 0 1 440px !important; min-width: 0; } .hkd-search { max-width: 400px !important; }
                    .hkd-actions { margin-right: 220px !important; flex: 1 1 auto; }
                    .hkd-alerts { grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)) !important; }
                    .hkd-alert { white-space: nowrap; } .hkd-alert b { white-space: nowrap; }
                    .hkd-recent { overflow-x: hidden !important; } .hkd-recent table { min-width: 0 !important; table-layout: auto; } .hkd-recent td, .hkd-recent th { overflow-wrap: anywhere; }
                    .hkd-cols { align-items: stretch !important; }
                    .hkd-main, .hkd-side { display: flex; flex-direction: column; }
                    .hkd-main > .hkd-row2 { flex: 0 0 auto; align-items: stretch; } .hkd-row2 > .hkd-card { display: flex; flex-direction: column; margin-bottom: 14px; } .hkd-row2 [data-lb], .hkd-row2 [data-pv] { flex: 1 1 auto; } .hkd-main > .hkd-card:last-child { margin-bottom: 0; } .hkd-meas .hkd-main > *, .hkd-meas .hkd-side > * { flex: none !important; } .hkd-main > .hkd-row2:last-child { flex: 1 1 auto; } .hkd-main > .hkd-card:last-child { flex: 1 1 auto; } .hkd-row2 [data-lb] > .hkd-lb { flex: 1 1 auto; align-content: center; } @media (max-width: 1449px) { .hkd-cols { grid-template-columns: minmax(0, 1fr) !important; } .hkd-side { display: grid !important; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; align-items: stretch; } .hkd-side > .hkd-card { grid-column: span 2; margin-bottom: 0 !important; } .hkd-side > .hkd-card:nth-child(n+4) { grid-column: span 3; } .hkd-side > .hkd-card:last-child { flex: none; } }
                    @media (max-width: 1299px) { .hkd-side > .hkd-card, .hkd-side > .hkd-card:nth-child(n+4) { grid-column: span 3; } .hkd-side > .hkd-card:last-child:nth-child(odd) { grid-column: 1 / -1; } }
                    @media (max-width: 900px) { .hkd-side { grid-template-columns: minmax(0, 1fr) !important; } .hkd-side > .hkd-card, .hkd-side > .hkd-card:nth-child(n+4) { grid-column: auto !important; } }
                    .hkd-row2:empty { display: none; } .hkd-side > .hkd-card { display: flex; flex-direction: column; } .hkd-side > .hkd-card > table.hkd-list { flex: 1 1 auto; height: 100%; } .hkd-side > .hkd-card .hkd-bars { flex: 1 1 auto; height: auto; min-height: 104px; } .hkd-row2 > .hkd-card > table, .hkd-wide > .hkd-card > table { flex: 1 1 auto; height: 100%; } .hkd-row2:has(> .hkd-card:only-child) { grid-template-columns: minmax(0, 1fr); } .hkd-row2 [data-pv], .hkd-row2 [data-lb] { display: flex; flex-direction: column; } .hkd-row2 [data-pv] > .hkd-pvr { flex: 1 1 auto; } .hkd-side > .hkd-card:last-child { flex: 0 0 auto; }
                    .hkd-main > .hkd-row2 > .hkd-card { margin-bottom: 14px; }
                    @media (max-width: 1150px) { .hkd-cols { grid-template-columns: 1fr; } .hkd-today { grid-template-columns: repeat(3, minmax(0, 1fr)); } .hkd-banner { flex-wrap: wrap !important; } .hkd-actions { margin-right: 0; } .hkd-clock { position: static !important; } }
                    .hkd-row2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
                    .hkd-empty { padding: 14px 2px; color: #5f7391; font-size: 12.5px; }
                    .hkd-lb { display: grid; grid-template-columns: 22px 1fr auto; gap: 4px 10px; align-items: center; padding: 8px 2px; border-top: 1px solid #edf1f7; font-size: 12.5px; color: #0d2748; }
                    .hkd-lb:first-child { border-top: 0; }
                    .hkd-lb .rk { width: 22px; height: 22px; border-radius: 50%; background: #eef1f6; color: #44556e; font-weight: 800; font-size: 11px; display: flex; align-items: center; justify-content: center; }
                    .hkd-lb:nth-child(1) .rk { background: linear-gradient(135deg, #f6dc8c, #d9a93f); color: #3a2600; }
                    .hkd-lb .nm { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
                    .hkd-lb em { font-style: normal; color: #5f7391; font-size: 11.5px; white-space: nowrap; }
                    .hkd-lb .bar { grid-column: 2 / -1; height: 5px; border-radius: 99px; background: #edf1f8; overflow: hidden; } .hkd-lb .bar i { display: block; height: 100%; background: linear-gradient(90deg, #16438c, #d9b25f); border-radius: 99px; }
                    .hkd-tabs { display: flex; align-items: center; gap: 6px; margin: 2px 0 8px; } .hkd-tabs button { border: 0; background: #eef2fb; color: #556b8d; border-radius: 99px; padding: 4px 12px; font-weight: 700; font-size: 11.5px; cursor: pointer; } .hkd-tabs button em { font-style: normal; background: #dde5f3; border-radius: 99px; padding: 0 7px; margin-left: 3px; } .hkd-tabs button.on { background: #12285a; color: #fff; } .hkd-tabs button.on em { background: #d9b25f; color: #12285a; } .hkd-tabs small { margin-left: auto; color: #8a97ad; font-size: 11px; }
                    .hkd-main > .hkd-row2:has([data-lb]) { flex: 0 0 auto !important; } .hkd-row2:has([data-lb]) > .hkd-card { flex: 0 0 auto !important; } .hkd-row2:has([data-lb]) [data-pv] { flex: 0 0 auto !important; } .hkd-row2 [data-lb] { flex: 1 1 0 !important; min-height: 0; max-height: 236px; overflow-y: auto; display: block !important; } .hkd-row2 [data-lb] > .hkd-lb { flex: none !important; padding: 6px 2px; } .hkd-row2 [data-pv] > .hkd-pvr { flex: 0 0 auto !important; padding: 6px 4px; }
                    .hkd-revdark { background: linear-gradient(135deg, #0b2a5b 0%, #12408a 60%, #1b4f9e 100%) !important; border-top: 3px solid #e3bd62 !important; color: #fff; }
                    .hkd-revdark .hkd-head h4, .hkd-revdark .hkd-head h4 span { color: #f0d489 !important; } .hkd-revdark .hkd-head a { color: #bcd6ff !important; } .hkd-revdark .hkd-car { color: #f0d489 !important; }
                    .hkd-revdark .hkd-rev b.big { color: #fff; font-size: 30px; text-shadow: 0 1px 8px rgba(0,0,0,.25); } .hkd-revdark .hkd-rev b.big span { color: #f0d489; }
                    .hkd-revdark .hkd-rev small { color: #b9cbe8 !important; }
                    .hkd-revdark .hkd-bars { height: 92px; } .hkd-revdark .hkd-bars div { color: #9fb6da; } .hkd-revdark .hkd-bars i { background: linear-gradient(180deg, #8fc0ff, #4b95f3); } .hkd-revdark .hkd-bars div.today i { background: linear-gradient(180deg, #f6dc8c, #d9a93f); } .hkd-revdark .hkd-bars div.today { color: #f0d489; font-weight: 700; }
                    .hkd-revdark .hkd-badge { background: rgba(240,212,137,.18) !important; color: #f0d489 !important; }
                    .hkd-cols .hkd-main > .hkd-row2:last-child:has([data-lb]) { flex: 1 1 auto !important; margin-bottom: 14px !important; } .hkd-cols .hkd-main > .hkd-row2:last-child:has([data-lb]) > .hkd-card { flex: 1 1 auto !important; margin-bottom: 0 !important; } .hkd-cols .hkd-main > .hkd-row2:last-child [data-lb] { max-height: none !important; }
                    .hkd-revrow > .hkd-card { margin-bottom: 14px; } .hkd-main > .hkd-row2.hkd-revrow { flex: 1 1 auto !important; }
                    .hkd-pvr { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 11px 4px; border-top: 1px solid #edf1f7; font-size: 12.5px; color: #0d2748; cursor: pointer; }
                    .hkd-pvr:first-child { border-top: 0; } .hkd-pvr:hover { background: #f4f8ff; }
                    .hkd-pvr b { min-width: 52px; text-align: center; padding: 3px 10px; border-radius: 99px; font-size: 13px; background: #e3f6ea; color: #1a7f45; }
                    .hkd-pvr.red b { background: #fde8e8; color: #b42318; } .hkd-pvr.amber b { background: #fff3df; color: #a85d00; }
                    .hkd-car { margin-left: auto; padding: 4px 8px; cursor: pointer; color: #5f7391; font-size: 12px; } .hkd-car:hover { color: #0a2c55; }
                    .hkd-head { display: flex; align-items: center; gap: 8px; }
                    .hkd-card.hkd-closed { padding-bottom: 6px; } .hkd-card.hkd-closed > *:not(.hkd-head) { display: none !important; } .hkd-card.hkd-closed .hkd-car { transform: rotate(-90deg); }
                    @media (max-width: 900px) { .hkd-row2 { grid-template-columns: 1fr; } }
                .hkd-part{cursor:pointer}.hkd-part:hover{text-decoration:underline}.hkd-part small{font-weight:600;opacity:.8}
</style>

                <div class="hkd">
                    <div class="hkd-banner">
                        <div class="hkd-clock"><div class="cl"><svg viewBox="0 0 100 100" width="84" height="84" data-hk-analog="Asia/Karachi"><circle cx="50" cy="50" r="47" fill="#071d38" stroke="#d9b25f" stroke-width="3"/><g stroke="#e6c77d" stroke-width="2" stroke-linecap="round"><line x1="50" y1="7" x2="50" y2="14"/><line x1="93" y1="50" x2="86" y2="50"/><line x1="50" y1="93" x2="50" y2="86"/><line x1="7" y1="50" x2="14" y2="50"/></g><g stroke="rgba(230,199,125,.45)" stroke-width="1"><line x1="75" y1="8.7" x2="71.5" y2="14.8"/><line x1="91.3" y1="25" x2="85.2" y2="28.5"/><line x1="91.3" y1="75" x2="85.2" y2="71.5"/><line x1="75" y1="91.3" x2="71.5" y2="85.2"/><line x1="25" y1="91.3" x2="28.5" y2="85.2"/><line x1="8.7" y1="75" x2="14.8" y2="71.5"/><line x1="8.7" y1="25" x2="14.8" y2="28.5"/><line x1="25" y1="8.7" x2="28.5" y2="14.8"/></g><line class="h" x1="50" y1="50" x2="50" y2="29" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><line class="m" x1="50" y1="50" x2="50" y2="17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><line class="s" x1="50" y1="56" x2="50" y2="14" stroke="#d9b25f" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#d9b25f"/></svg><small>PAKISTAN</small><b data-hk-clock="Asia/Karachi">--:--</b></div><i></i><div class="cl"><svg viewBox="0 0 100 100" width="84" height="84" data-hk-analog="Asia/Riyadh"><circle cx="50" cy="50" r="47" fill="#071d38" stroke="#d9b25f" stroke-width="3"/><g stroke="#e6c77d" stroke-width="2" stroke-linecap="round"><line x1="50" y1="7" x2="50" y2="14"/><line x1="93" y1="50" x2="86" y2="50"/><line x1="50" y1="93" x2="50" y2="86"/><line x1="7" y1="50" x2="14" y2="50"/></g><g stroke="rgba(230,199,125,.45)" stroke-width="1"><line x1="75" y1="8.7" x2="71.5" y2="14.8"/><line x1="91.3" y1="25" x2="85.2" y2="28.5"/><line x1="91.3" y1="75" x2="85.2" y2="71.5"/><line x1="75" y1="91.3" x2="71.5" y2="85.2"/><line x1="25" y1="91.3" x2="28.5" y2="85.2"/><line x1="8.7" y1="75" x2="14.8" y2="71.5"/><line x1="8.7" y1="25" x2="14.8" y2="28.5"/><line x1="25" y1="8.7" x2="28.5" y2="14.8"/></g><line class="h" x1="50" y1="50" x2="50" y2="29" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><line class="m" x1="50" y1="50" x2="50" y2="17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><line class="s" x1="50" y1="56" x2="50" y2="14" stroke="#d9b25f" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#d9b25f"/></svg><small>MAKKAH &amp; MADINAH</small><b data-hk-clock="Asia/Riyadh">--:--</b></div></div>
                        <div class="hkd-welcome">
                            <small>Welcome back,</small>
                            <b>Nebras Travel Voucher &amp; Kurki System</b>
                            <span style="color:#e6c77d;font-weight:600;letter-spacing:.04em;margin-top:6px"><i class="far fa-calendar-alt" style="margin-right:7px"></i><em data-hk-date style="font-style:normal"></em><em style="font-style:normal;opacity:.7;margin:0 10px">|</em>Umrah &bull; Tickets &bull; Hotels &bull; Transport &mdash; your day at a glance</span>
                            <div class="hkd-search"><span class="fas fa-search"></span><input type="text" data-hk-search placeholder="Search voucher, booking, guest, agent ..." autocomplete="off"><div class="hkd-search-res" data-hk-res></div></div>
                        </div>
                        <div class="hkd-actions">
                            <button type="button" class="hkd-btn primary" data-go="#CBooking/create"><span class="fas fa-plus"></span> New Booking</button>
                            <button type="button" class="hkd-btn gold" data-act="scan"><span class="fas fa-qrcode"></span> Scan Voucher</button>
                            <button type="button" class="hkd-btn gold" data-go="#CHotelVoucher/create"><span class="fas fa-file-invoice"></span> Travel Voucher</button>
                            <button type="button" class="hkd-btn" data-url="?entryPoint=roomAvailability"><span class="fas fa-calendar-check"></span> Room Availability Report</button>
                        </div>
                    </div>

                    <div class="hkd-import">
                        <span class="hkd-import-dot" data-import-dot></span>
                        <span class="hkd-import-text" data-import-text>Voucher auto import: checking ...</span>
                        <button type="button" class="hkd-import-btn" data-act="importNow"><span class="fas fa-sync-alt"></span> Run now</button>
                        <button type="button" class="hkd-import-btn" data-act="importAll" style="margin-left:8px"><span class="fas fa-forward"></span> Run until finished</button>
                    </div>
                    <div class="hkd-import-msg" data-import-msg></div>
                    <div class="hkd-today">
                        <div class="td" data-go="#CBooking/list/primaryFilter=arrivalsToday"><small>Arrivals today</small><b data-v="arrivals">–</b><em><span data-v="paxArrivals">–</span> guests</em></div>
                        <div class="td" data-go="#CBooking/list/primaryFilter=departuresToday"><small>Departures today</small><b data-v="departures">–</b><em><span data-v="paxDepartures">–</span> guests</em></div>
                        <div class="td" data-go="#CRoom/list/primaryFilter=occupied"><small>Occupancy</small><b data-v="occRate">–</b><em><span data-v="occupied">–</span> of <span data-v="total">–</span> rooms</em></div>
                        <div class="td" data-go="#CHotelVoucher/list/primaryFilter=pending"><small>Awaiting approval</small><b data-v="vPending">–</b><em>vouchers</em></div>
                        <div class="td" data-go="#CHotelVoucher/list/primaryFilter=unpaid"><small>Balance to collect</small><b data-v="mBalPkr">–</b><em>PKR &middot; <span data-v="mBalSar">–</span> SAR</em></div>
                        <div class="td gold"><small>Voucher profit</small><b data-v="mProfitPkr">–</b><em>PKR &middot; <span data-v="mProfitSar">–</span> SAR</em></div>
                    </div>
                    <div class="hkd-cols">
                        <div class="hkd-main">
                    <div class="hkd-alerts" data-alerts></div>
                    <div class="hkd-mofa" data-mofa></div>
                    <div class="hkd-ops hkd-ops7">
                        <div class="hkd-op" style="--c:#1faa6b" data-go="#CHotelVoucher/list/primaryFilter=approved"><b data-v="vApproved">–</b><span>Approved vouchers</span></div>
                        <div class="hkd-op" style="--c:#e5484d" data-go="#CHotelVoucher/list/primaryFilter=cancelled"><b data-v="vCancelled">–</b><span>Cancelled</span></div>
                        <div class="hkd-op" style="--c:#9b5de5" data-go="#CHotelVoucher/list/primaryFilter=unpaid"><b data-v="vUnpaid">–</b><span>Unpaid / part paid</span></div>
                        <div class="hkd-op" style="--c:#1faa6b" data-go="#CHotelVoucher/list/primaryFilter=createdToday"><b data-v="vToday">–</b><span>Vouchers created today</span></div>
                        <div class="hkd-op" style="--c:#2fa8dd" data-go="#CTransport/list/primaryFilter=today"><b data-v="tToday">–</b><span>Transport today</span></div>
                        <div class="hkd-op" style="--c:#f5a132" data-go="#CBooking/list/primaryFilter=pending"><b data-v="bPending">–</b><span>Bookings waiting confirmation</span></div>
                        <div class="hkd-op" style="--c:#9b5de5" data-go="#CBooking/list/primaryFilter=balanceDue"><b data-v="bDue">–</b><span>Bookings with balance due</span></div>
                    </div>

                        <div class="hkd-row2">
                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-trophy"></span> Top agents this month</h4><a data-go="#CHotelVoucher">All vouchers</a></div>
                            <div class="hkd-tabs" data-lbt><button type="button" data-t="imp" class="on">Imported <em>&ndash;</em></button><button type="button" data-t="crm">In CRM <em>&ndash;</em></button></div>
                            <div data-lb><div class="hkd-empty">Loading ...</div></div>
                        </div>
                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-bus"></span> Transport today</h4><a data-go="#TransportBoard">Transport board</a></div>
                            <div data-pv><div class="hkd-empty">Loading ...</div></div>
                        </div>
                        </div>
                        </div>
                        <div class="hkd-side">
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
                            <div class="hkd-head"><h4><span class="fas fa-sign-in-alt"></span> Today's Arrivals</h4><a data-go="#CBooking/list/primaryFilter=arrivalsToday">View All</a></div>
                            <table class="hkd-list"><thead><tr><th>Guest</th><th>Room</th><th>Time</th></tr></thead><tbody data-list="arrivals"></tbody></table>
                        </div>
                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-sign-out-alt"></span> Today's Departures</h4><a data-go="#CBooking/list/primaryFilter=departuresToday">View All</a></div>
                            <table class="hkd-list"><thead><tr><th>Guest</th><th>Room</th><th>Time</th></tr></thead><tbody data-list="departures"></tbody></table>
                        </div>
                        <div class="hkd-card">
                            <div class="hkd-head"><h4><span class="fas fa-broom"></span> Housekeeping</h4><a data-go="#CHousekeeping">Cleaning Log</a></div>
                            <div class="hkd-hk">
                                <div class="hkd-donut" data-donut="hk"><div><b data-v="readyPct">–</b><span>Rooms Ready</span></div></div>
                                <table class="hkd-legend">
                                    <tr data-go="#CRoom/list/primaryFilter=available" style="cursor:pointer"><td><i class="hkd-dot" style="background:#1faa6b"></i>Clean &amp; ready</td><td data-v="clean4">–</td><td></td></tr>
                                    <tr data-go="#CRoom/list/primaryFilter=cleaning" style="cursor:pointer"><td><i class="hkd-dot" style="background:#9b5de5"></i>Needs cleaning</td><td data-v="cleaning2">–</td><td></td></tr>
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
                        </div>
                        </div>
                    </div>
                    <div class="hkd-wide">
                    <div class="hkd-row2">
                        <div class="hkd-card hkd-recent">
                            <div class="hkd-head"><h4><span class="fas fa-file-invoice"></span> Latest Vouchers</h4><a data-go="#CHotelVoucher">View All</a></div>
                            <table>
                                <thead><tr><th>Voucher</th><th>Family head</th><th>PAX</th><th>Travel</th><th>Status</th><th>Payment</th></tr></thead>
                                <tbody data-list="vouchers"></tbody>
                            </table>
                        </div>
                        <div class="hkd-card hkd-recent">
                            <div class="hkd-head"><h4><span class="fas fa-plane-departure"></span> Departing in the Next 7 Days</h4><a data-go="#CHotelVoucher/list/primaryFilter=travelSoon">View All</a></div>
                            <div class="hkd-tabs" data-dpt><button type="button" data-t="imp" class="on">Imported <em>&ndash;</em></button><button type="button" data-t="crm">In CRM <em>&ndash;</em></button></div>
                            <table>
                                <thead><tr><th>Date</th><th>Voucher</th><th>Family head</th><th>PAX</th><th>Flight</th></tr></thead>
                                <tbody data-list="travel"></tbody>
                            </table>
                        </div>
                    </div>
                    <div class="hkd-card hkd-recent">
                        <div class="hkd-head"><h4><span class="fas fa-calendar-check"></span> Recent Bookings</h4><a data-go="#CBooking">View All Bookings</a></div>
                        <table>
                            <thead><tr><th>Booking</th><th>Voucher</th><th>Guest</th><th>Room</th><th>Check-in</th><th>Check-out</th><th>PAX</th><th>Status</th></tr></thead>
                            <tbody data-list="recent"></tbody>
                        </table>
                    </div>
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
                    const hkAlready = !!document.querySelector('script[src^="custom:hotel-kurki-layout"]');
                    Espo.loader.requirePromise('custom:hotel-kurki-layout').then(() => {
                        if (!hkAlready && this.isRendered && this.isRendered()) {
                            this.reRender();
                        }
                    }).catch(() => {});
                }

                this.events = {
                    'click [data-go], [data-url]': 'actionGo',
                    'click [data-act="scan"]': 'actionScan',
                    'click [data-act="importNow"]': 'actionImportNow',
                    'click [data-act="importAll"]': 'actionImportAll'
                };

                this.timer = null;
                this.clockTimer = null;
            }

            hkExtras() {
                const root = this.el;
                let moves = 0;
                /* the right-hand column is much longer than the left one: move Revenue Summary under the left column so both end together (no empty gap) */
                const fillGap = () => {
                    const main = root.querySelector('.hkd-main'), side = root.querySelector('.hkd-side');
                    if (!main || !side || window.innerWidth <= 1150) { return; }
                    const pick = re => { let f = null; side.querySelectorAll(':scope > .hkd-card').forEach(c => { const h = c.querySelector(':scope > .hkd-head h4'); if (h && re.test(h.textContent)) { f = c; } }); return f; };
                    const rev = pick(/Revenue Summary/), hk = pick(/Housekeeping/);
                    if (!rev || !hk) { return; }
                    /* Revenue Summary + Housekeeping side by side under the left column: no empty gap, no oversized card */
                    /* Revenue Summary and Housekeeping stay in the right-hand column (moving them left made the right column far too short and stretched one card) */
                    rev.classList.add('hkd-revdark');
                };
                /* Today's Arrivals and Today's Departures always have exactly the same height */
                const equalize = () => {
                    const side = root.querySelector('.hkd-side');
                    if (!side) { return; }
                    const cs = Array.prototype.filter.call(side.querySelectorAll(':scope > .hkd-card'), c => { const h = c.querySelector(':scope > .hkd-head h4'); return h && /Today.s (Arrivals|Departures)/.test(h.textContent); });
                    if (cs.length < 2) { return; }
                    cs.forEach(c => { c.style.minHeight = ''; });
                    const m = Math.max.apply(null, cs.map(c => c.getBoundingClientRect().height));
                    cs.forEach(c => { c.style.minHeight = m + 'px'; });
                };
                fillGap(); setTimeout(fillGap, 600); setTimeout(fillGap, 2000);
                [300, 1200, 2500, 5000].forEach(ms => setTimeout(equalize, ms));
                window.addEventListener('resize', () => setTimeout(equalize, 200));
                const balance = () => {
                    return;
                    const main = root.querySelector('.hkd-main'), side = root.querySelector('.hkd-side'), cols = root.querySelector('.hkd-cols');
                    if (!main || !side || !cols) { return; }
                    const row2 = main.querySelector(':scope > .hkd-row2');
                    const find = re => { let f = null; root.querySelectorAll('.hkd-card').forEach(c => { const h = c.querySelector(':scope > .hkd-head h4'); if (h && re.test(h.textContent) && c.closest('.hkd-cols')) { f = c; } }); return f; };
                    const rev = find(/Revenue Summary/), ag = find(/Top agents this month/), tr = find(/Transport today/);
                    if (!rev || !ag || !tr || !row2) { return; }
                    const home = c => { if (c === rev) { side.appendChild(c); } else if (c === ag) { row2.insertBefore(c, row2.firstChild); } else { row2.appendChild(c); } };
                    if (window.innerWidth <= 1150) { [ag, tr, rev].forEach(c => { if ((c === rev ? side : row2) !== c.parentElement) { home(c); } }); return; }
                    cols.classList.add('hkd-meas');
                    const used = e => { const a = e.firstElementChild, z = e.lastElementChild; return a && z ? z.getBoundingClientRect().bottom - a.getBoundingClientRect().top : 0; };
                    const D = used(side) - used(main), inSide = c => c.parentElement === side, hs = [rev, ag, tr].map(c => c.getBoundingClientRect().height + 14);
                    cols.classList.remove('hkd-meas');
                    let best = null, bestAbs = Math.abs(D) - 30;
                    [rev, ag, tr].forEach((c, k) => {
                        const D2 = inSide(c) ? D - 2 * hs[k] : D + 2 * hs[k];
                        if (Math.abs(D2) < bestAbs) { bestAbs = Math.abs(D2); best = c; }
                    });
                    if (best && moves < 8) { moves++; if (inSide(best)) { if (best === rev) { main.appendChild(best); } else { row2.insertBefore(best, best === ag ? row2.firstChild : null); } } else { side.appendChild(best); } }
                };
                let bt = null;
                const later = () => { clearTimeout(bt); bt = setTimeout(balance, 250); };
                [800, 2500, 5000].forEach(ms => setTimeout(balance, ms));
                window.addEventListener('resize', () => { moves = 0; later(); });
                if (window.ResizeObserver && !root.__hkRO) {
                    const cols0 = root.querySelector('.hkd-cols');
                    if (cols0) { root.__hkRO = new ResizeObserver(later); root.__hkRO.observe(cols0); }
                }
                const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
                const day = d => d.toLocaleDateString('en-CA', {timeZone: 'Asia/Karachi'});
                const now = new Date();
                const monthStart = day(now).slice(0, 8) + '01';
                const lb = root.querySelector('[data-lb]');
                if (lb) {
                    const lists = {imp: null, crm: null};
                    let tab = 'imp';
                    const group = (arr, key) => { const m = {}; arr.forEach(v => { const k = (v[key] || '').trim(); if (!k) { return; } (m[k] = m[k] || {n: 0, p: 0}); m[k].n++; m[k].p += Number(v.pax || 0); }); return Object.keys(m).map(k => ({k: k, n: m[k].n, p: m[k].p})).sort((a, b) => b.n - a.n || b.p - a.p); };
                    const draw = () => {
                        const rows = lists[tab];
                        root.querySelectorAll('[data-lbt] button').forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === tab));
                        ['imp', 'crm'].forEach(t => { const e = root.querySelector('[data-lbt] [data-t="' + t + '"] em'); if (e) { e.textContent = lists[t] ? lists[t].reduce((q, x) => q + x.n, 0) : '\u2013'; } });
                        if (!rows) { lb.innerHTML = '<div class="hkd-empty">Loading ...</div>'; return; }
                        const max = rows.length ? rows[0].n : 1;
                        lb.innerHTML = rows.length ? rows.map((x, i) => '<div class="hkd-lb"><span class="rk">' + (i + 1) + '</span><span class="nm" title="' + esc(x.k) + '">' + esc(x.k) + '</span><em><b>' + x.n + '</b> voucher' + (x.n === 1 ? '' : 's') + ' &middot; ' + x.p + ' pax</em><span class="bar"><i style="width:' + Math.round(x.n * 100 / max) + '%"></i></span></div>').join('') : '<div class="hkd-empty">' + (tab === 'imp' ? 'No imported vouchers yet.' : 'No vouchers made in the CRM this month yet.') + '</div>';
                    };
                    root.querySelectorAll('[data-lbt] button').forEach(b => b.addEventListener('click', () => { tab = b.getAttribute('data-t'); draw(); }));
                    /* in the CRM: Travel Vouchers made here this month */
                    Espo.Ajax.getRequest('CHotelVoucher', {maxSize: 200, select: 'agentName,pax', where: [{type: 'notEquals', attribute: 'status', value: 'Cancelled'}, {type: 'greaterThanOrEquals', attribute: 'voucherDate', value: monthStart}]}).then(r => { lists.crm = group(r.list || [], 'agentName'); draw(); }).catch(() => { lists.crm = []; draw(); });
                    /* imported from the portal (saved as bookings): grouped by the agent on the voucher */
                    const all = [];
                    const page = off => Espo.Ajax.getRequest('CBooking', {maxSize: 200, offset: off, select: 'portalAgent,pax', where: [{type: 'notEquals', attribute: 'voucherNo', value: ''}, {type: 'notEquals', attribute: 'bookingStatus', value: 'Cancelled'}]}).then(r => {
                        (r.list || []).forEach(x => all.push(x));
                        return (r.list || []).length === 200 && off < 4800 ? page(off + 200) : null;
                    });
                    page(0).then(() => { lists.imp = group(all, 'portalAgent'); draw(); }).catch(() => { lists.imp = []; draw(); });
                }
                const pv = root.querySelector('[data-pv]');
                if (pv) {
                    const t = day(now);
                    const get = (ent, w, sel) => Espo.Ajax.getRequest(ent, {maxSize: 200, select: sel, where: w}).then(r => r).catch(() => ({list: [], total: 0}));
                    Promise.all([
                        get('CTransportTrip', [{type: 'equals', attribute: 'tripDate', value: t}], 'status,passengers,cost,extraCost,totalCost'),
                        get('CTransportRequest', [{type: 'equals', attribute: 'status', value: 'WAITING'}, {type: 'equals', attribute: 'travelDate', value: t}], 'pax')
                    ]).then(a => {
                        const trips = (a[0].list || []).filter(x => x.status !== 'CANCELLED'), wait = a[1].list || [];
                        const n = st => trips.filter(x => x.status === st).length;
                        const sum = k => trips.reduce((q, x) => q + Number(x[k] || 0), 0);
                        const row = (v, label, cls) => '<div class="hkd-pvr ' + (v ? cls : '') + '" data-go="#TransportBoard"><span>' + label + '</span><b>' + v.toLocaleString('en-US') + '</b></div>';
                        pv.innerHTML = row(trips.length, 'Trips today', '') + row(trips.reduce((q, x) => q + Number(x.passengers || 0), 0), 'Passengers on trips today', '') + row(n('ON THE WAY'), 'Trips on the way', 'amber') + row(n('DONE'), 'Trips done', '') +
                            row(wait.reduce((q, x) => q + Number(x.pax || 0), 0), 'Passengers waiting for a vehicle', 'red') +
                            row(Math.round(sum('cost')), 'Trip cost today (SAR)', '') + row(Math.round(sum('extraCost')), 'Extra expenses today (SAR)', 'amber') + row(trips.filter(x => Number(x.extraCost || 0) > 0).length, 'Trips with extra expenses', 'amber');
                    });
                }
                let closed = [];
                try { closed = JSON.parse(localStorage.getItem('hkd-closed') || '[]'); } catch (e) { closed = []; }
                root.querySelectorAll('.hkd-cols .hkd-card, .hkd-wide .hkd-card').forEach(card => {
                    const head = card.querySelector(':scope > .hkd-head'), h4 = head && head.querySelector('h4');
                    if (!head || head.querySelector('.hkd-car')) { return; }
                    const key = h4 ? h4.textContent.trim() : '';
                    const car = document.createElement('i');
                    car.className = 'fas fa-chevron-down hkd-car'; car.title = 'Collapse / expand';
                    head.appendChild(car);
                    if (closed.indexOf(key) > -1) { card.classList.add('hkd-closed'); }
                    car.addEventListener('click', e => {
                        e.stopPropagation();
                        card.classList.toggle('hkd-closed');
                        const isClosed = card.classList.contains('hkd-closed');
                        closed = closed.filter(k => k !== key); if (isClosed) { closed.push(key); }
                        try { localStorage.setItem('hkd-closed', JSON.stringify(closed)); } catch (er) { /* ignore */ }
                    });
                });
            }

            mofaCard() {
                var host = this.$el.find('[data-mofa]');
                if (!host.length) { return; }
                var self = this;
                var draw = function (d) {
                    var v = function (k) { return d ? Number(d[k] || 0).toLocaleString('en-US') : '-'; };
                    var t = function (label, k, cls, hint) { return '<div class="mm-t ' + cls + '"><small>' + label + '</small><b>' + v(k) + '</b><em>' + hint + '</em></div>'; };
                    var total = d ? d.total : 0, pc = function (k) { return total ? Math.round((d[k] || 0) * 100 / total) : 0; };
                    var bar = d ? '<div class="mm-bar"><i style="width:' + pc('inside') + '%;background:#2e8b57"></i><i style="width:' + pc('notEntered') + '%;background:#d9b25f"></i><i style="width:' + pc('exited') + '%;background:#6b7f9b"></i></div><div class="mm-key"><span><u style="background:#2e8b57"></u>Inside Kingdom ' + pc('inside') + '%</span><span><u style="background:#d9b25f"></u>Not entered ' + pc('notEntered') + '%</span><span><u style="background:#6b7f9b"></u>Exited ' + pc('exited') + '%</span></div>' : '';
                    var css = '<style>.hkd-mofa{margin:0 0 16px}.hkd-mofa .mm{font-family:"Segoe UI",Arial,sans-serif;color:#10243f}.hkd-mofa .mm *{box-sizing:border-box}.hkd-mofa .mm-load{padding:26px;text-align:center;color:#6b7f9b}' +
                '.hkd-mofa .mm-hd{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;border-radius:14px 14px 0 0;background:linear-gradient(120deg,#041528,#0e3d73);border:1px solid rgba(217,178,95,.55)}' +
                '.hkd-mofa .mm-hd b{color:#f3d98b;font-size:15px;letter-spacing:.6px;text-transform:uppercase}.hkd-mofa .mm-hd small{color:rgba(255,255,255,.75);font-size:12px}.hkd-mofa .mm-hd a,.mm-hd a:hover,.mm-hd a:focus{color:#041528!important;background:linear-gradient(135deg,#d9b25f,#f1d9a0)!important;padding:7px 18px!important;border-radius:999px!important;font-family:"Segoe UI",Inter,system-ui,sans-serif!important;font-weight:800!important;font-size:12px!important;text-transform:none!important;letter-spacing:normal!important;text-decoration:none!important;border:0!important}' +
                '.hkd-mofa .mm-body{border:1px solid #e3eaf4;border-top:0;border-radius:0 0 14px 14px;padding:14px;background:#fff}' +
                '.hkd-mofa .mm-big{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.hkd-mofa .mm-sm{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:10px}' +
                '.hkd-mofa .mm-t{padding:12px 14px;border-radius:12px;border:1px solid #e3eaf4;border-left:5px solid #0e3d73;background:#fbfcfe}.hkd-mofa .mm-t small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.6px;color:#6b7f9b;text-transform:uppercase}.hkd-mofa .mm-t b{display:block;font-size:24px;line-height:1.15;color:#0b2a5b}.hkd-mofa .mm-t em{display:block;font-size:11px;font-style:normal;color:#8a99b2}' +
                '.hkd-mofa .mm-t.g{border-left-color:#2e8b57}.hkd-mofa .mm-t.y{border-left-color:#d9b25f}.hkd-mofa .mm-t.r{border-left-color:#c0504d}.hkd-mofa .mm-t.r b{color:#a33a37}.hkd-mofa .mm-t.s{border-left-color:#6b7f9b}' +
                '.hkd-mofa .mm-bar{display:flex;height:12px;border-radius:8px;overflow:hidden;background:#edf1f8;margin:14px 0 8px}.hkd-mofa .mm-bar i{display:block;height:100%}' +
                '.hkd-mofa .mm-key{display:flex;gap:16px;flex-wrap:wrap;font-size:11.5px;color:#4a5d7a}.hkd-mofa .mm-key u{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}' +
                '@media(max-width:900px){.hkd-mofa .mm-big,.hkd-mofa .mm-sm{grid-template-columns:repeat(2,1fr)}}</style>';
                    host.html(css + '<div class="mm"><div class="mm-hd"><div><b>MOFA Movement</b><br><small>' + (d ? self.mofaDate(d.today) + ' &middot; Saudi time <span class="mm-clk"></span>' : '') + '</small></div><a href="#CMofaEntry">Open Register</a></div>' +
                        '<div class="mm-body"><div class="mm-big">' + t('Total Mutamers', 'total', '', v('grp') + ' groups') + t('Inside Kingdom', 'inside', 'g', 'entered, not yet exited') + t('Not Entered', 'notEntered', 'y', 'arriving later') + t('Exited', 'exited', 's', 'left the Kingdom') + '</div>' +
                        '<div class="mm-sm">' + t('Late Exit', 'late', 'r', 'stayed past last day') + t('Entered Today', 'enteredToday', 'g', 'arrived today') + t('Leaving Today', 'leaveToday', 'y', 'last day is today') + t('Leaving in 3 Days', 'leaving', 'y', 'last day within 3 days') + '</div>' + bar + '</div></div>');
                    if (d) {
                        clearInterval(self.mmClock);
                        var tick = function () {
                            var el = host.find('.mm-clk');
                            if (!el.length) { clearInterval(self.mmClock); return; }
                            var s = new Date(Date.now() + 3 * 3600 * 1000), h = s.getUTCHours();
                            el.text('\u00b7 ' + ((h % 12) || 12) + ':' + String(s.getUTCMinutes()).padStart(2, '0') + ':' + String(s.getUTCSeconds()).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'));
                        };
                        tick(); self.mmClock = setInterval(tick, 1000);
                    }
                };
                draw(null);
                Espo.Ajax.getRequest('MofaStats/Summary').then(draw).catch(function (x) { if (x) { x.errorIsHandled = true; } host.empty(); });
            }

            mofaDate(s) {
                var m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)/);
                var n = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                return m ? parseInt(m[3], 10) + ' ' + n[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
            }

            afterRender() {
                super.afterRender();
                this.mofaCard(); this.hkExtras();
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
                /* Sub Admin: own changes still held for the Super Admin */
                if (!this.getUser().isAdmin() && !this.getUser().isPortal() && this.getAcl().checkScope('CChangeRequest', 'read')) {
                    Espo.Ajax.getRequest('CChangeRequest', {maxSize: 1, select: 'id', where: [{type: 'equals', attribute: 'status', value: 'Pending'}]}).then(r => {
                        if (!r.total || !box.isConnected) { return; }

                        if (box.querySelector('.hkd-alert.green') && !box.querySelector('.lead')) { box.innerHTML = '<span class="lead">Needs attention</span>'; }

                        const html = '<span class="hkd-alert amber" data-go="#CChangeRequest"><span class="fas fa-hourglass-half"></span><b>' + r.total + '</b> Of your change(s) waiting for the Super Admin</span>';
                        const lead = box.querySelector('.lead');
                        lead ? lead.insertAdjacentHTML('afterend', html) : box.insertAdjacentHTML('afterbegin', html);
                    }).catch(x => { if (x) { x.errorIsHandled = true; } });
                }

                /* Super Admin: changes held for approval */
                if (this.getUser().isAdmin()) {
                    Espo.Ajax.getRequest('CChangeRequest', {maxSize: 1, select: 'id', where: [{type: 'equals', attribute: 'status', value: 'Pending'}]}).then(r => {
                        if (!r.total || !box.isConnected) { return; }

                        if (box.querySelector('.hkd-alert.green') && !box.querySelector('.lead')) { box.innerHTML = '<span class="lead">Needs attention</span>'; }

                        const html = '<span class="hkd-alert red" data-go="#CChangeRequest"><span class="fas fa-clipboard-check"></span><b>' + r.total + '</b> Change(s) waiting for your approval</span>';
                        const lead = box.querySelector('.lead');
                        lead ? lead.insertAdjacentHTML('afterend', html) : box.insertAdjacentHTML('afterbegin', html);
                    }).catch(x => { if (x) { x.errorIsHandled = true; } });
                }

                /* Makkah / Madinah check-ins and check-outs due today and tomorrow, opens the Check-In / Check-Out report */
                fetch('?entryPoint=stayCounts', {credentials: 'same-origin', cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(d => {
                    if (!d || !box.isConnected) { return; }

                    const rows = [];

                    [['Makkah', 'checkIn', 'check-in', 'fa-sign-in-alt', 'green', 'in'], ['Makkah', 'checkOut', 'check-out', 'fa-sign-out-alt', 'amber', 'out'],
                     ['Madinah', 'checkIn', 'check-in', 'fa-sign-in-alt', 'green', 'in'], ['Madinah', 'checkOut', 'check-out', 'fa-sign-out-alt', 'amber', 'out']].forEach(x => {
                        const c = (d[x[0]] || {})[x[1]] || {today: 0, tomorrow: 0};

                        if (!c.today && !c.tomorrow) { return; }

                        const link = day => '?entryPoint=stayReport&city=' + x[0] + '&type=' + x[5] + '&from=' + day + '&to=' + day;
                        const part = (n, pax, label, day) => '<span class="hkd-part" data-day="' + link(day) + '"><b>' + n + '</b> ' + label + ' <small>(' + pax + ' pax)</small></span>';
                        const bits = [];

                        if (c.today) { bits.push(part(c.today, c.paxToday || 0, x[0] + ' ' + x[2] + (c.today > 1 ? 's' : '') + ' today', d.dates.today)); }
                        if (c.tomorrow) { bits.push(part(c.tomorrow, c.paxTomorrow || 0, (c.today ? '' : x[0] + ' ' + x[2] + (c.tomorrow > 1 ? 's ' : ' ')) + 'tomorrow', d.dates.tomorrow)); }

                        rows.push('<span class="hkd-alert ' + x[4] + '" data-url="' + link(c.today ? d.dates.today : d.dates.tomorrow) + '"><span class="fas ' + x[3] + '"></span>' + bits.join(' &nbsp;&middot;&nbsp; ') + '</span>');
                    });

                    if (!rows.length) { return; }

                    if (box.querySelector('.hkd-alert.green') && !box.querySelector('.lead')) { box.innerHTML = '<span class="lead">Needs attention</span>'; }

                    const lead = box.querySelector('.lead'); if (lead) { lead.insertAdjacentHTML('afterend', rows.join('')); } else { box.insertAdjacentHTML('afterbegin', rows.join('')); }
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

                Promise.all([count('CRoom', [{type: 'in', attribute: 'roomStatus', value: ['Needs Cleaning', 'Cleaning']}]), count('CHousekeeping', [{type: 'equals', attribute: 'housekeepingStatus', value: 'Clean'}, {type: 'equals', attribute: 'cleaningDate', value: today}])]).then(r => {
                    const hk = [
                        [r[0], 'amber', 'fa-broom', 'room(s) waiting to be cleaned', '#CRoom/list/primaryFilter=cleaning'],
                        [r[1], 'green', 'fa-check-double', 'room(s) cleaned today', '#CHousekeeping']
                    ].filter(i => Number(i[0]) > 0);

                    if (!hk.length || !box.isConnected) { return; }

                    if (box.querySelector('.hkd-alert.green') && !box.querySelector('.lead')) { box.innerHTML = '<span class="lead">Needs attention</span>'; }

                    box.insertAdjacentHTML('beforeend', hk.map(i => '<span class="hkd-alert ' + i[1] + '" data-go="' + i[4] + '"><span class="fas ' + i[2] + '"></span><b>' + this.num(i[0]) + '</b> ' + cap(i[3]) + '</span>').join(''));
                });

                Promise.all([held('CPackageBooking'), held('CGroupBooking'), count('CPackageBooking', done), count('CGroupBooking', done), count('CPackage', dep), count('CAirGroup', dep)]).then(r => {
                    const soon = list => list.filter(x => x.holdExpiry && new Date(String(x.holdExpiry).replace(' ', 'T') + 'Z').getTime() - Date.now() < 3600e3).length;
                    const items = [
                        [soon(r[0]) + soon(r[1]), 'red', 'fa-hourglass-end', 'seat hold(s) expire within 1 hour', '#CPackageBooking/list/primaryFilter=onHold'],
                        [r[0].length, 'amber', 'fa-kaaba', 'Umrah package booking(s) on hold - awaiting payment', '#CPackageBooking/list/primaryFilter=onHold'],
                        [r[1].length, 'amber', 'fa-plane', 'group flight booking(s) on hold - awaiting payment', '#CGroupBooking/list/primaryFilter=onHold'],
                        [r[2], 'green', 'fa-check-circle', 'Umrah package booking(s) confirmed today', '#CPackageBooking'],
                        [r[3], 'green', 'fa-check-circle', 'group flight booking(s) confirmed today', '#CGroupBooking'],
                        [r[4], 'blue', 'fa-kaaba', 'Umrah package(s) departing in 7 days', '#CPackage'],
                        [r[5], 'violet', 'fa-plane-departure', 'group flight(s) departing in 7 days', '#CAirGroup']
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
                const part = event.target.closest ? event.target.closest('[data-day]') : null;
                const url = (part && event.currentTarget.contains(part) ? part.getAttribute('data-day') : null) || event.currentTarget.getAttribute('data-url');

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
                const size = Math.min(200, limit || 200);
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
                    const statsReq = Espo.Ajax.getRequest('HotelKurki/RoomStats').catch(() => null);
                    const [stats, current, week, recent] = await Promise.all([
                        statsReq,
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

                    /* the full room list is only downloaded when the live room counts are not available */
                    const rooms = (stats && typeof stats.total === 'number' && stats.total > 0) ? [] : await this.fetchAll('CRoom', 'roomNumber,roomStatus');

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

            /* keeps pressing "Run now" for the user until nothing is left (each run is short, so no server time-out) */
            async actionImportAll() {
                const all = this.el.querySelector('[data-act="importAll"]');
                const one = this.el.querySelector('[data-act="importNow"]');
                const box = this.el.querySelector('[data-import-msg]');

                if (this.importAllOn) {
                    this.importAllOn = false;
                    if (all) { all.textContent = 'Stopping ...'; }
                    return;
                }

                this.importAllOn = true;
                if (one) { one.disabled = true; }
                if (all) { all.innerHTML = '<span class="fas fa-stop"></span> Stop'; }

                let total = 0, runs = 0, idle = 0, errs = 0, last = '';

                while (this.importAllOn && document.body.contains(this.el) && runs < 400) {
                    runs++;

                    try {
                        const r = await Espo.Ajax.postRequest('HotelKurki/ImportNow', {}, { timeout: 180000 });
                        const n = parseInt(r.imported, 10) || 0;
                        const e = Array.isArray(r.errors) ? r.errors.length : (parseInt(r.errors, 10) || 0);
                        total += n;
                        errs = e;
                        last = r.message || '';
                        idle = n > 0 ? 0 : idle + 1;

                        if (/still running/i.test(last)) { idle = 0; await new Promise(x => setTimeout(x, 6000)); }
                        if (r.ok === false) { box.className = 'hkd-import-msg bad'; box.textContent = 'Stopped: ' + last; break; }
                    } catch (error) {
                        idle++;
                        last = 'A run failed (' + ((error && (error.statusText || error.message)) || 'unknown') + '), trying again ...';
                    }

                    box.className = 'hkd-import-msg ok';
                    box.textContent = 'Running ... ' + total + ' imported so far (run ' + runs + '). ' + last;

                    if (idle >= 2) { break; }
                }

                const stopped = !this.importAllOn;
                this.importAllOn = false;

                if (box && document.body.contains(this.el)) {
                    box.className = 'hkd-import-msg ' + (errs ? 'bad' : 'ok');
                    box.textContent = (stopped ? 'Stopped. ' : 'Finished. ') + total + ' imported in ' + runs + ' run(s).' + (errs ? ' ' + errs + ' voucher(s) still have a problem: see the message above after pressing Run now once.' : '');
                }

                if (all) { all.innerHTML = '<span class="fas fa-forward"></span> Run until finished'; }
                if (one) { one.disabled = false; }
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
                        [t.unconfirmed, 'teal', 'fa-bus', 'transport trip(s) not confirmed', '#CTransport/list/primaryFilter=unconfirmed'],
                        [b.pending, 'blue', 'fa-calendar-check', 'booking(s) waiting confirmation', '#CBooking/list/primaryFilter=pending'],
                        [v.travelSoon, 'violet', 'fa-plane-departure', 'voucher(s) travelling in 7 days', '#CHotelVoucher/list/primaryFilter=travelSoon'],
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
                    this.addImportedDepartures(travel, (o.travel || []).length);
                }
            }

            /* two tabs: vouchers imported from the portal (saved as bookings) and vouchers made in the CRM; guests leaving in the next 7 days */
            addImportedDepartures(tbody, existing) {
                const st = this._dpt = this._dpt || {tab: 'imp', imp: null, impN: 0, crm: '', crmN: 0};
                st.crm = existing ? tbody.innerHTML : '<tr><td colspan="5"><div class="hkd-empty">No CRM vouchers departing in the next 7 days.</div></td></tr>';
                st.crmN = existing;
                const tabs = this.el.querySelector('[data-dpt]');
                const draw = () => {
                    if (tabs) {
                        tabs.querySelectorAll('button').forEach(b => { const t = b.getAttribute('data-t'); b.classList.toggle('on', t === st.tab); b.querySelector('em').textContent = t === 'imp' ? (st.imp === null ? '\u2013' : st.impN) : st.crmN; });
                    }
                    tbody.innerHTML = st.tab === 'imp' ? (st.imp === null ? '<tr><td colspan="5"><div class="hkd-empty">Loading ...</div></td></tr>' : st.imp) : st.crm;
                };
                if (tabs && !tabs.__hk) { tabs.__hk = true; tabs.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { st.tab = b.getAttribute('data-t'); draw(); })); }
                const day = d => d.toLocaleDateString('en-CA', {timeZone: 'Asia/Karachi'});
                const from = day(new Date()), to = day(new Date(Date.now() + 7 * 864e5));
                draw();
                Espo.Ajax.getRequest('CBooking', {maxSize: 200, orderBy: 'checkOut', order: 'asc', select: 'voucherNo,bookingNumber,guestName,pax,checkOut,returnFlight,hotelName', where: [{type: 'between', attribute: 'checkOut', value: [from, to]}, {type: 'notEquals', attribute: 'bookingStatus', value: 'Cancelled'}, {type: 'notEquals', attribute: 'voucherNo', value: ''}, {type: 'notLike', attribute: 'voucherNo', value: 'TV-%'}, {type: 'notLike', attribute: 'voucherNo', value: 'HV-%'}]}).then(r => {
                    const list = r.list || [];
                    const show = list.slice(0, 12);
                    const fl = t => { const m = /Flight:\s*([^|]+)/.exec(t || ''), s2 = /Sector:\s*([^|]+)/.exec(t || ''); const f = m ? m[1].trim() : ''; return f && f !== 'N/A' ? f + (s2 && s2[1].trim() !== 'N/A' ? ' \u00b7 ' + s2[1].trim() : '') : '\u2013'; };
                    const rows = show.map(b => '<tr data-go="#CBooking/view/' + this.esc(b.id) + '"><td>' + this.short(b.checkOut) + '</td><td><a>' + this.esc(b.voucherNo || b.bookingNumber || '\u2013') + '</a></td><td>' + this.esc(b.guestName || '\u2013') + '</td><td>' + this.esc(b.pax || 0) + '</td><td>' + this.esc(fl(b.returnFlight)) + '</td></tr>').join('');
                    const more = list.length > show.length ? '<tr data-go="#CBooking"><td colspan="5" style="text-align:center"><a>+ ' + (list.length - show.length) + ' more &rsaquo; View all bookings</a></td></tr>' : '';
                    st.impN = list.length;
                    st.imp = list.length ? rows + more : '<tr><td colspan="5"><div class="hkd-empty">No imported vouchers departing in the next 7 days.</div></td></tr>';
                    draw();
                }).catch(() => { st.imp = '<tr><td colspan="5"><div class="hkd-empty">Could not load.</div></td></tr>'; draw(); });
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
