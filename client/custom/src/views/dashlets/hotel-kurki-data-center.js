define(
    'custom:views/dashlets/hotel-kurki-data-center',
    ['views/dashlets/abstract/base'],
    (BaseView) => {

        return class extends BaseView {

            templateContent = `
                <style>
                    .hotel-kurki-data-center { width: 100%; box-sizing: border-box; padding: 8px 4px 4px 4px; font-family: Arial, Helvetica, sans-serif; overflow: hidden; }
                    .hotel-kurki-data-center .hkdc-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; margin-bottom: 14px; border-radius: 12px; background: linear-gradient(135deg, #0b4f8a 0%, #176fae 50%, #0d5a96 100%); box-shadow: 0 3px 10px rgba(0, 60, 120, 0.16); }
                    .hotel-kurki-data-center .hkdc-title { color: #fff; font-size: 19px; font-weight: 700; line-height: 1.25; }
                    .hotel-kurki-data-center .hkdc-subtitle { color: rgba(255,255,255,0.88); font-size: 12px; margin-top: 4px; line-height: 1.4; }
                    .hotel-kurki-data-center .hkdc-actions { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; width: 100%; }
                    .hotel-kurki-data-center .hkdc-btn { width: 100%; min-height: 42px; border-radius: 9px; font-size: 12px; font-weight: 600; padding: 9px 10px; transition: transform .15s ease, box-shadow .15s ease; }
                    .hotel-kurki-data-center .hkdc-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(0,0,0,0.13); }
                    .hotel-kurki-data-center .hkdc-btn.btn-primary { background: #176fae; border-color: #176fae; color: #fff; }
                    .hotel-kurki-data-center .hkdc-btn.btn-primary:hover { background: #125d92; border-color: #125d92; }
                    .hotel-kurki-data-center .hkdc-btn.btn-default { background: #fff; border: 1px solid #d7e3ed; color: #176fae; }
                    .hotel-kurki-data-center .hkdc-btn.btn-default:hover { background: #f3f8fc; border-color: #b9d0e2; color: #0b4f8a; }
                    .hotel-kurki-data-center .hkdc-scan-container { margin-top: 12px; width: 100%; }
                    .hotel-kurki-data-center .hkdc-scan-btn { width: 100%; min-height: 46px; border: 0; border-radius: 9px; font-size: 13px; font-weight: 700; background: linear-gradient(135deg, #0b4f8a, #176fae); color: #fff; box-shadow: 0 3px 9px rgba(0,60,120,0.18); cursor: pointer; }
                    .hotel-kurki-data-center .hkdc-scan-btn:hover { transform: translateY(-1px); }
                    .hotel-kurki-data-center .hkdc-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; width: 100%; }
                    .hotel-kurki-data-center .hkdc-card { display: flex; flex-direction: column; background: #fff; border: 1px solid #dfe8ee; border-radius: 12px; padding: 16px; box-shadow: 0 2px 8px rgba(0,60,120,0.08); transition: transform .15s ease, box-shadow .15s ease; }
                    .hotel-kurki-data-center .hkdc-card:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(0,60,120,0.14); }
                    .hotel-kurki-data-center .hkdc-card-icon { width: 42px; height: 42px; border-radius: 10px; background: #e8f2fa; color: #176fae; display: flex; align-items: center; justify-content: center; font-size: 18px; margin-bottom: 10px; }
                    .hotel-kurki-data-center .hkdc-card-title { font-size: 15px; font-weight: 700; color: #17384e; }
                    .hotel-kurki-data-center .hkdc-card-text { font-size: 12px; color: #627785; line-height: 1.45; margin: 4px 0 14px; flex: 1; }
                    .hotel-kurki-data-center .hkdc-card-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
                    .hotel-kurki-data-center .hkdc-card-actions-single { grid-template-columns: 1fr; }
                    .hotel-kurki-data-center .hkdc-card-accent { background: linear-gradient(135deg, #0b4f8a 0%, #176fae 100%); border-color: #0b4f8a; }
                    .hotel-kurki-data-center .hkdc-card-accent .hkdc-card-icon { background: rgba(255,255,255,0.18); color: #fff; }
                    .hotel-kurki-data-center .hkdc-card-accent .hkdc-card-title { color: #fff; }
                    .hotel-kurki-data-center .hkdc-card-accent .hkdc-card-text { color: rgba(255,255,255,0.88); }
                    .hotel-kurki-data-center .hkdc-card-scan-btn { width: 100%; min-height: 42px; border: 0; border-radius: 9px; background: #fff; color: #0b4f8a; font-size: 13px; font-weight: 700; cursor: pointer; }
                    .hotel-kurki-data-center .hkdc-card-scan-btn:hover { background: #f3f8fc; }
                    @media (max-width: 850px) { .hotel-kurki-data-center .hkdc-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } .hotel-kurki-data-center .hkdc-card-accent { grid-column: span 2; } }
                    @media (max-width: 480px) { .hotel-kurki-data-center .hkdc-cards { grid-template-columns: 1fr; } .hotel-kurki-data-center .hkdc-card-accent { grid-column: span 1; } }
                    .hotel-kurki-data-center .hkdc-status { width: 100%; box-sizing: border-box; margin-top: 12px; padding: 8px 11px; border-radius: 7px; font-size: 11px; line-height: 1.4; min-height: 0; word-break: break-word; }
                    .hotel-kurki-data-center .hkdc-status-info { background: #f4f8fb; color: #557080; border: 1px solid #e1eaf0; }
                    .hotel-kurki-data-center .hkdc-status-success { background: #f1f9f4; color: #287044; border: 1px solid #d5eadb; }
                    .hotel-kurki-data-center .hkdc-status-error { background: #fff4f4; color: #a33a3a; border: 1px solid #efd5d5; }

                    .hk-voucher-modal { position: fixed; left: 0; top: 0; right: 0; bottom: 0; z-index: 999999; background: rgba(0,20,40,0.72); display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box; }
                    .hk-voucher-window { width: 100%; max-width: 1050px; max-height: 92vh; background: #fff; border-radius: 14px; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.32); display: flex; flex-direction: column; }
                    .hk-voucher-header { background: linear-gradient(135deg, #0b4f8a, #176fae); color: #fff; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; gap: 15px; }
                    .hk-voucher-header-title { font-size: 17px; font-weight: 700; }
                    .hk-voucher-close { border: 0; background: rgba(255,255,255,0.15); color: #fff; width: 34px; height: 34px; border-radius: 8px; font-size: 20px; cursor: pointer; }
                    .hk-voucher-body { overflow: auto; padding: 18px; }
                    .hk-qr-reader { width: 100%; max-width: 520px; margin: 0 auto; border-radius: 12px; overflow: hidden; background: #f4f7fa; min-height: 300px; }
                    .hk-qr-status { margin-top: 12px; padding: 10px 12px; border-radius: 8px; background: #f4f8fb; color: #456171; font-size: 12px; text-align: center; }
                    .hk-drop { max-width: 650px; margin: 16px auto 0; padding: 18px 16px; text-align: center; border: 2px dashed #b9cde4; border-radius: 14px; background: #f6f9fd; cursor: pointer; transition: background .15s ease, border-color .15s ease; }
                    .hk-drop:hover, .hk-drop.hk-drop-over { background: #eaf2fc; border-color: #d9b25f; }
                    .hk-drop-icon { font-size: 26px; color: #0e3d73; margin-bottom: 6px; display: block; }
                    .hk-drop-title { font-size: 14px; font-weight: 800; color: #0a2c55; }
                    .hk-drop-text { margin-top: 4px; font-size: 12px; color: #5f7391; line-height: 1.45; }
                    .hk-drop-btn { display: inline-block; margin-top: 10px; padding: 8px 20px; border: 0; border-radius: 999px; background: linear-gradient(135deg, #d9b25f, #f1d9a0); color: #041528; font-size: 12px; font-weight: 800; cursor: pointer; }
                    .hk-manual-area { max-width: 650px; margin: 16px auto 0; }
                    .hk-manual-label { display: block; font-size: 12px; font-weight: 600; color: #334b5c; margin-bottom: 6px; }
                    .hk-manual-row { display: flex; gap: 8px; }
                    .hk-manual-url { flex: 1; min-width: 0; height: 40px; border: 1px solid #ccd9e2; border-radius: 7px; padding: 8px 10px; box-sizing: border-box; }
                    .hk-manual-button { height: 40px; padding: 0 15px; border: 0; border-radius: 7px; background: #176fae; color: #fff; font-weight: 600; cursor: pointer; }
                    .hk-voucher-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 18px; }
                    .hk-voucher-card { border: 1px solid #dfe8ee; border-radius: 10px; padding: 11px; background: #f8fbfd; }
                    .hk-voucher-card-label { font-size: 10px; text-transform: uppercase; color: #718593; margin-bottom: 4px; }
                    .hk-voucher-card-value { font-size: 13px; font-weight: 700; color: #17384e; word-break: break-word; }
                    .hk-voucher-section { margin-top: 18px; }
                    .hk-voucher-section-title { font-size: 14px; font-weight: 700; color: #0b4f8a; margin-bottom: 8px; padding-bottom: 7px; border-bottom: 2px solid #e6eef4; }
                    .hk-voucher-save-area { margin: 18px 0; padding: 12px; background: #f4f8fb; border: 1px solid #dbe7ef; border-radius: 10px; }
                    .hk-voucher-save-button { width: 100%; min-height: 44px; border: 0; border-radius: 8px; background: linear-gradient(135deg, #0b4f8a, #176fae); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
                    .hk-voucher-save-button:disabled { opacity: .7; cursor: not-allowed; }
                    .hk-voucher-save-status { margin-top: 8px; text-align: center; font-size: 11px; color: #627785; line-height: 1.5; }
                    .hk-voucher-found { margin-top: 12px; padding: 9px 12px; border-radius: 8px; font-size: 12px; text-align: center; background: #f1f9f4; color: #287044; }
                    .hk-voucher-found.hk-warn { background: #fff4f4; color: #a33a3a; }
                    .hk-scan-again { display: block; margin: 12px auto 0; border: 1px solid #b9d0e2; background: #fff; color: #176fae; border-radius: 7px; padding: 8px 16px; font-weight: 600; cursor: pointer; }
                    .hk-bd-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
                    .hk-bd-field label, .hk-bd-rooms-head label { display: block; font-size: 11px; font-weight: 600; color: #334b5c; margin-bottom: 4px; }
                    .hk-bd-field input, .hk-bd-field select { width: 100%; height: 36px; border: 1px solid #ccd9e2; border-radius: 7px; padding: 4px 8px; box-sizing: border-box; background: #fff; }
                    .hk-bd-wide { grid-column: span 3; }
                    .hk-bd-row { display: flex; gap: 8px; }
                    .hk-bd-small { border: 1px solid #b9d0e2; background: #fff; color: #176fae; border-radius: 7px; padding: 0 12px; height: 36px; font-weight: 600; cursor: pointer; white-space: nowrap; }
                    .hk-bd-rooms { margin-top: 12px; }
                    .hk-bd-rooms-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
                    .hk-bd-rooms-head .hk-bd-small { height: 30px; }
                    .hk-bd-room-list { max-height: 190px; overflow: auto; border: 1px solid #dfe8ee; border-radius: 8px; padding: 6px; font-size: 12px; color: #354e5d; }
                    .hk-bd-room { display: block; padding: 5px 6px; border-radius: 6px; cursor: pointer; }
                    .hk-bd-room:hover { background: #f3f8fc; }
                    .hk-bd-summary { margin-top: 8px; font-size: 12px; color: #17384e; }
                    .hk-bd-msg { margin-top: 8px; font-size: 11px; color: #557080; }
                    .hk-bd-msg.hk-bd-bad { color: #a33a3a; }
                    @media (max-width: 850px) { .hk-bd-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .hk-bd-wide { grid-column: span 2; } }
                    @media (max-width: 480px) { .hk-bd-grid { grid-template-columns: 1fr; } .hk-bd-wide { grid-column: span 1; } }
                    .hk-voucher-table-wrap { width: 100%; overflow-x: auto; border: 1px solid #dfe8ee; border-radius: 8px; }
                    .hk-voucher-table { width: 100%; border-collapse: collapse; font-size: 11px; min-width: 600px; }
                    .hk-voucher-table th { background: #f1f6fa; color: #274a61; font-weight: 700; text-align: left; padding: 8px; border-bottom: 1px solid #dbe5ec; }
                    .hk-voucher-table td { padding: 8px; border-bottom: 1px solid #edf1f4; color: #354e5d; vertical-align: top; }
                    .hk-voucher-table tr:last-child td { border-bottom: 0; }
                    .hk-voucher-url { margin-top: 18px; padding: 10px; background: #f5f8fa; border-radius: 8px; font-size: 10px; color: #647784; word-break: break-all; }
                    .hk-voucher-raw { margin-top: 18px; }
                    .hk-voucher-raw pre { white-space: pre-wrap; word-break: break-word; background: #f7f9fb; border: 1px solid #e3eaf0; border-radius: 8px; padding: 12px; font-size: 11px; line-height: 1.5; color: #38505f; max-height: 300px; overflow: auto; }

                    @media (max-width: 850px) {
                        .hotel-kurki-data-center .hkdc-actions { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                        .hk-voucher-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                    }
                    @media (max-width: 480px) {
                        .hotel-kurki-data-center .hkdc-actions { grid-template-columns: 1fr; }
                        .hotel-kurki-data-center .hkdc-header { padding: 13px 15px; }
                        .hotel-kurki-data-center .hkdc-title { font-size: 17px; }
                        .hk-voucher-modal { padding: 8px; }
                        .hk-voucher-summary { grid-template-columns: 1fr; }
                        .hk-manual-row { flex-direction: column; }
                        .hk-manual-button { width: 100%; }
                    }
                    .hotel-kurki-data-center .dropdown { display: none !important; }
                    .hotel-kurki-data-center .btn-group { display: none !important; }

                    /* ===== Data Center: three dark-blue cards with gold buttons ===== */
                    .hotel-kurki-data-center { background: transparent !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; overflow: visible; }
                    .hotel-kurki-data-center .hkdc-bar { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; padding: 0 0 0 12px; border: 0; border-left: 4px solid #d9b25f; }
                    .hotel-kurki-data-center .hkdc-bar-title { font-size: 14px; font-weight: 800; color: #0a2c55; letter-spacing: 1.2px; text-transform: uppercase; }
                    .hotel-kurki-data-center .hkdc-bar-sub { font-size: 11px; color: #5f7391; }
                    .hotel-kurki-data-center .hkdc-cards { gap: 14px; }

                    .hotel-kurki-data-center .hkdc-card { position: relative; overflow: hidden; padding: 14px 16px; border: 1px solid rgba(217,178,95,0.35); border-top: 3px solid #d9b25f; border-radius: 14px; box-shadow: 0 8px 22px rgba(4,21,40,0.20); transition: transform .18s ease, box-shadow .18s ease; }
                    .hotel-kurki-data-center .hkdc-card:hover { transform: translateY(-3px); box-shadow: 0 14px 30px rgba(4,21,40,0.30); }
                    .hotel-kurki-data-center .hkdc-card::after { content: ""; position: absolute; right: -34px; bottom: -34px; width: 110px; height: 110px; border-radius: 50%; background: rgba(217,178,95,0.10); pointer-events: none; }
                    .hotel-kurki-data-center .hkdc-card:nth-child(1) { background: linear-gradient(135deg, #041528 0%, #0a2c55 100%); }
                    .hotel-kurki-data-center .hkdc-card:nth-child(2) { background: linear-gradient(135deg, #061d36 0%, #0e3d73 100%); }
                    .hotel-kurki-data-center .hkdc-card.hkdc-card-accent { background: linear-gradient(135deg, #02101f 0%, #0b2a52 55%, #14508f 100%); border-color: rgba(217,178,95,0.7); }

                    .hotel-kurki-data-center .hkdc-card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
                    .hotel-kurki-data-center .hkdc-card-icon { width: 40px; height: 40px; min-width: 40px; margin: 0; font-size: 17px; border-radius: 12px; background: rgba(217,178,95,0.16); color: #f1d9a0; border: 1px solid rgba(217,178,95,0.45); }
                    .hotel-kurki-data-center .hkdc-card-title { font-size: 14px; font-weight: 800; color: #ffffff; letter-spacing: 0.3px; line-height: 1.2; }
                    .hotel-kurki-data-center .hkdc-card-text { margin: 3px 0 0; font-size: 11px; color: rgba(255,255,255,0.72); line-height: 1.35; flex: none; }
                    .hotel-kurki-data-center .hkdc-card-actions { position: relative; z-index: 1; gap: 8px; }

                    .hotel-kurki-data-center .hkdc-btn { min-height: 34px; padding: 6px 10px; font-size: 12px; font-weight: 800; letter-spacing: 0.4px; border-radius: 10px; }
                    .hotel-kurki-data-center .hkdc-btn.btn-primary { background: linear-gradient(135deg, #d9b25f, #f1d9a0) !important; border: 0 !important; color: #041528 !important; box-shadow: 0 4px 12px rgba(217,178,95,0.35); }
                    .hotel-kurki-data-center .hkdc-btn.btn-default { background: transparent !important; border: 1px solid #d9b25f !important; color: #f1d9a0 !important; }
                    .hotel-kurki-data-center .hkdc-btn.btn-default:hover { background: rgba(217,178,95,0.16) !important; color: #ffffff !important; }
                    .hotel-kurki-data-center .hkdc-btn.btn-primary:hover { filter: brightness(1.06); transform: none; }

                    .hotel-kurki-data-center .hkdc-card-scan-btn { min-height: 34px; border-radius: 10px; background: linear-gradient(135deg, #d9b25f, #f1d9a0); color: #041528; font-size: 12px; font-weight: 800; letter-spacing: 0.4px; box-shadow: 0 4px 12px rgba(217,178,95,0.40); }
                    .hotel-kurki-data-center .hkdc-card-scan-btn:hover { filter: brightness(1.06); background: linear-gradient(135deg, #d9b25f, #f1d9a0); }

                    .hotel-kurki-data-center .hkdc-status { margin-top: 10px; }
                    .hotel-kurki-data-center .hkdc-status:empty { display: none; }
                    @media (max-width: 850px) { .hotel-kurki-data-center .hkdc-card-accent { grid-column: span 2; } }
                    @media (max-width: 480px) { .hotel-kurki-data-center .hkdc-card-accent { grid-column: span 1; } }
                    .hotel-kurki-data-center .hkdc-import { display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 8px 12px; border-radius: 12px; background: linear-gradient(135deg, #041528, #0a2c55); border: 1px solid rgba(217,178,95,0.35); color: #e6effb; font-size: 11.5px; }
                    .hotel-kurki-data-center .hkdc-import-dot { width: 9px; height: 9px; min-width: 9px; border-radius: 50%; background: #9aa8bd; box-shadow: 0 0 8px currentColor; }
                    .hotel-kurki-data-center .hkdc-import-text { flex: 1; line-height: 1.35; }
                    .hotel-kurki-data-center .hkdc-import-btn { padding: 5px 14px; border: 0; border-radius: 999px; background: linear-gradient(135deg, #d9b25f, #f1d9a0); color: #041528; font-size: 11px; font-weight: 800; cursor: pointer; white-space: nowrap; }
                    .hotel-kurki-data-center .hkdc-import-btn:disabled { opacity: .6; cursor: wait; }
                    /* ===== compact: the whole card fits without scrolling ===== */
                    .hotel-kurki-data-center .hkdc-bar { margin: 0 0 8px; }
                    .hotel-kurki-data-center .hkdc-cards { gap: 10px; }
                    .hotel-kurki-data-center .hkdc-card { padding: 9px 12px; }
                    .hotel-kurki-data-center .hkdc-card-head { gap: 10px; margin-bottom: 8px; }
                    .hotel-kurki-data-center .hkdc-card-icon { width: 32px; height: 32px; min-width: 32px; font-size: 14px; border-radius: 10px; }
                    .hotel-kurki-data-center .hkdc-card-text { margin-top: 1px; }
                    .hotel-kurki-data-center .hkdc-btn, .hotel-kurki-data-center .hkdc-card-scan-btn { min-height: 30px; padding-top: 4px; padding-bottom: 4px; }
                    .hotel-kurki-data-center .hkdc-import { margin-top: 8px; padding: 6px 12px; }
                    .hotel-kurki-data-center .hkdc-import-text { white-space: normal; }
                </style>

                <div class="hotel-kurki-data-center">

                    <div class="hkdc-bar">
                        <div class="hkdc-bar-title">Data Center</div>
                        <div class="hkdc-bar-sub">Import and export CSV files &middot; scan vouchers</div>
                    </div>

                    <div class="hkdc-cards">

                        <div class="hkdc-card">
                            <div class="hkdc-card-head">
                                <div class="hkdc-card-icon"><span class="fas fa-bed"></span></div>
                                <div>
                                    <div class="hkdc-card-title">Rooms</div>
                                    <div class="hkdc-card-text">Export all rooms or import changes.</div>
                                </div>
                            </div>
                            <div class="hkdc-card-actions">
                                <button type="button" class="btn btn-primary hkdc-btn" data-action="exportRooms">Export</button>
                                <button type="button" class="btn btn-default hkdc-btn" data-action="importRooms">Import</button>
                            </div>
                        </div>

                        <div class="hkdc-card">
                            <div class="hkdc-card-head">
                                <div class="hkdc-card-icon"><span class="fas fa-calendar-check"></span></div>
                                <div>
                                    <div class="hkdc-card-title">Bookings</div>
                                    <div class="hkdc-card-text">Export all bookings or import changes.</div>
                                </div>
                            </div>
                            <div class="hkdc-card-actions">
                                <button type="button" class="btn btn-primary hkdc-btn" data-action="exportBookings">Export</button>
                                <button type="button" class="btn btn-default hkdc-btn" data-action="importBookings">Import</button>
                            </div>
                        </div>

                        <div class="hkdc-card hkdc-card-accent">
                            <div class="hkdc-card-head">
                                <div class="hkdc-card-icon"><span class="fas fa-qrcode"></span></div>
                                <div>
                                    <div class="hkdc-card-title">Scan Voucher</div>
                                    <div class="hkdc-card-text">Scan the QR code, pick hotel and rooms, save.</div>
                                </div>
                            </div>
                            <div class="hkdc-card-actions hkdc-card-actions-single">
                                <button type="button" class="hkdc-card-scan-btn" data-action="scanVoucher">Scan Voucher</button>
                            </div>
                        </div>

                    </div>

                    <div class="hkdc-import" data-import>
                        <span class="hkdc-import-dot" data-import-dot></span>
                        <span class="hkdc-import-text" data-import-text>Auto import: checking ...</span>
                        <button type="button" class="hkdc-import-btn" data-action="importNow">Run now</button>
                    </div>

                    <div class="hkdc-status" data-status></div>

                    <input type="file" accept=".csv,text/csv" data-file-input style="display:none;">
                </div>
            `;

            setup() {
                super.setup();

                this.events = {
                    'click [data-action="exportRooms"]': 'actionExportRooms',
                    'click [data-action="importRooms"]': 'actionImportRooms',
                    'click [data-action="exportBookings"]': 'actionExportBookings',
                    'click [data-action="importBookings"]': 'actionImportBookings',
                    'click [data-action="scanVoucher"]': 'actionScanVoucher',
                    'click [data-action="importNow"]': 'actionImportNow'
                };

                this.importType = null;
                this.qrScanner = null;
                this.qrScannerRunning = false;
                this.qrModal = null;
                this.qrProcessing = false;
            }

            afterRender() {
                super.afterRender();

                const input = this.el.querySelector('[data-file-input]');

                if (input) {
                    input.addEventListener('change', event => this.handleFileSelected(event));
                }

                // make sure the dashboard layout script is running (it keeps the cards inside their boxes)
                if (window.Espo && Espo.loader && typeof Espo.loader.requirePromise === 'function') {
                    Espo.loader.requirePromise('custom:hotel-kurki-layout').catch(() => {});
                }

                this.loadImportStatus();

                if (this.importTimer) {
                    clearInterval(this.importTimer);
                }

                this.importTimer = setInterval(() => this.loadImportStatus(), 60000);
            }

            onRemove() {
                if (this.importTimer) {
                    clearInterval(this.importTimer);
                }

                this.closeQrModal();

                if (super.onRemove) {
                    super.onRemove();
                }
            }

            /* ============================================================
               AUTOMATIC VOUCHER IMPORT (status strip + "Run now")
               ============================================================ */

            async loadImportStatus() {
                const text = this.el ? this.el.querySelector('[data-import-text]') : null;

                if (!text) {
                    return;
                }

                try {
                    this.renderImportStatus(await Espo.Ajax.getRequest('HotelKurki/ImportStatus'));
                } catch (error) {
                    text.textContent = 'Auto import: status not available';
                }
            }

            renderImportStatus(s) {
                const text = this.el.querySelector('[data-import-text]');
                const dot = this.el.querySelector('[data-import-dot]');

                if (!text || !dot) {
                    return;
                }

                let message;
                let color = '#9aa8bd';

                if (!s.configured) {
                    message = 'Auto import: settings problem - ' + (s.configError || 'create data/hotel-kurki-portal.json');
                } else if (!s.enabled) {
                    message = 'Auto import: switched off';
                } else if (!s.lastRun) {
                    message = 'Auto import: waiting for the first run';
                    color = '#d9b25f';
                } else {
                    const minutes = Math.max(0, Math.round((Date.now() - new Date(s.lastRun).getTime()) / 60000));
                    const ago = minutes < 1 ? 'just now' : (minutes < 60 ? minutes + ' min ago' : Math.round(minutes / 60) + ' h ago');

                    message = 'Auto import ' + (s.lastOk ? 'running' : 'problem') + ' · checked ' + ago +
                        ' · imported today: ' + (s.importedToday || 0) + ' · ' + (s.lastMessage || '');
                    color = s.lastOk ? '#35d07f' : '#ff6b6b';
                }

                dot.style.background = color;
                text.textContent = message;

                const recent = (s.recent || []).slice(0, 3).map(r => r.voucher + ' → ' + r.booking);

                text.title = recent.length ? 'Last imports: ' + recent.join(', ') : '';
            }

            async actionImportNow() {
                const button = this.el.querySelector('[data-action="importNow"]');

                if (button) {
                    button.disabled = true;
                    button.textContent = 'Checking ...';
                }

                this.setStatus('Checking the portal for new vouchers ...', 'info');

                try {
                    const result = await Espo.Ajax.postRequest('HotelKurki/ImportNow', {}, { timeout: 180000 });

                    this.setStatus(
                        (result.ok ? '' : 'Problem: ') + (result.message || 'Done.'),
                        result.ok ? 'success' : 'error'
                    );
                } catch (error) {
                    this.setStatus('Import failed: ' + this.getErrorMessage(error), 'error');
                }

                if (button) {
                    button.disabled = false;
                    button.textContent = 'Run now';
                }

                this.loadImportStatus();
            }

            setStatus(message, type = 'info') {
                const element = this.el.querySelector('[data-status]');

                if (!element) {
                    return;
                }

                element.className = 'hkdc-status hkdc-status-' + type;
                element.textContent = message;
            }

            /* ============================================================
               QR SCANNER
               ============================================================ */

            loadQrLibrary() {
                if (typeof Html5Qrcode !== 'undefined') {
                    return Promise.resolve(true);
                }

                return new Promise(resolve => {
                    const script = document.createElement('script');

                    script.src = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
                    script.onload = () => resolve(typeof Html5Qrcode !== 'undefined');
                    script.onerror = () => resolve(false);

                    document.head.appendChild(script);
                });
            }

            async actionScanVoucher() {
                if (this.qrModal) {
                    return;
                }

                this.qrProcessing = false;

                const modal = document.createElement('div');

                modal.className = 'hk-voucher-modal';

                modal.innerHTML = `
                    <div class="hk-voucher-window">
                        <div class="hk-voucher-header">
                            <div class="hk-voucher-header-title">Hotel Kurki — Scan Voucher</div>
                            <button type="button" class="hk-voucher-close" data-qr-close>×</button>
                        </div>

                        <div class="hk-voucher-body">
                            <div class="hk-qr-reader" data-qr-reader></div>
                            <div class="hk-qr-status" data-qr-status>Starting camera...</div>

                            <div class="hk-drop" data-drop>
                                <span class="fas fa-file-upload hk-drop-icon"></span>
                                <div class="hk-drop-title">Scan a voucher saved on this computer</div>
                                <div class="hk-drop-text">Drop the voucher image or PDF here, or press Ctrl+V to paste a screenshot of it.</div>
                                <button type="button" class="hk-drop-btn" data-file-choose>Choose file</button>
                                <input type="file" data-file-pick accept="image/*,.pdf,application/pdf" style="display:none;">
                                <div data-file-reader style="display:none;"></div>
                            </div>

                            <div class="hk-manual-area">
                                <label class="hk-manual-label">Or paste the Voucher URL manually</label>
                                <div class="hk-manual-row">
                                    <input type="text" class="hk-manual-url" data-manual-url placeholder="Paste voucher URL here">
                                    <button type="button" class="hk-manual-button" data-manual-submit>Open Voucher</button>
                                </div>
                            </div>

                            <div data-voucher-result></div>
                        </div>
                    </div>
                `;

                document.body.appendChild(modal);

                this.qrModal = modal;

                modal.querySelector('[data-qr-close]').addEventListener('click', () => this.closeQrModal());

                const submitManual = () => {
                    const input = modal.querySelector('[data-manual-url]');
                    const url = input ? input.value.trim() : '';

                    if (!url) {
                        this.setQrStatus('Please enter the voucher URL.', 'error');

                        return;
                    }

                    this.processVoucherUrl(url);
                };

                modal.querySelector('[data-manual-submit]').addEventListener('click', submitManual);

                modal.querySelector('[data-manual-url]').addEventListener('keydown', event => {
                    if (event.key === 'Enter') {
                        submitManual();
                    }
                });

                const drop = modal.querySelector('[data-drop]');
                const picker = modal.querySelector('[data-file-pick]');

                drop.addEventListener('click', event => {
                    if (event.target !== picker) {
                        picker.click();
                    }
                });

                picker.addEventListener('change', () => {
                    const file = picker.files && picker.files[0];

                    picker.value = '';

                    this.scanFromFile(file);
                });

                ['dragenter', 'dragover'].forEach(type => drop.addEventListener(type, event => {
                    event.preventDefault();
                    drop.classList.add('hk-drop-over');
                }));

                ['dragleave', 'drop'].forEach(type => drop.addEventListener(type, event => {
                    event.preventDefault();
                    drop.classList.remove('hk-drop-over');
                }));

                drop.addEventListener('drop', event => {
                    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];

                    this.scanFromFile(file);
                });

                this.qrPasteHandler = event => {
                    const files = event.clipboardData && event.clipboardData.files;

                    if (this.qrModal && files && files.length) {
                        event.preventDefault();
                        this.scanFromFile(files[0]);
                    }
                };

                document.addEventListener('paste', this.qrPasteHandler);

                const loaded = await this.loadQrLibrary();

                if (!loaded) {
                    this.setQrStatus('QR scanner library could not be loaded. Paste the voucher URL below.', 'error');

                    return;
                }

                await this.initScanner();
            }

            async initScanner() {
                if (!this.qrModal) {
                    return;
                }

                try {
                    const reader = this.qrModal.querySelector('[data-qr-reader]');
                    const readerId = 'hk-qr-reader-' + Date.now();

                    reader.innerHTML = '';
                    reader.id = readerId;

                    this.qrScanner = new Html5Qrcode(readerId, {
                        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE, Html5QrcodeSupportedFormats.CODE_128, Html5QrcodeSupportedFormats.CODE_39, Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.DATA_MATRIX]
                    });

                    await this.startQrScanner();

                } catch (error) {
                    console.error('Hotel Kurki QR scanner error:', error);

                    const name = String((error && (error.name || '')) || '');
                    const text = String((error && (error.message || error)) || '');
                    let why;

                    if (!window.isSecureContext) {
                        why = 'The page is not secure. Open the CRM at http://localhost or with https, then the camera can start.';
                    } else if (/NotAllowed|Permission|denied/i.test(name + ' ' + text)) {
                        why = 'The camera is blocked for this site. Click the lock icon at the left of the address bar, set Camera to Allow, then reload (Ctrl+F5).';
                    } else if (/NotFound|No camera|Requested device not found/i.test(name + ' ' + text)) {
                        why = 'No camera was found on this computer.';
                    } else if (/NotReadable|TrackStart|in use|Could not start video/i.test(name + ' ' + text)) {
                        why = 'The camera is being used by another app (Teams, Zoom, Camera app or another tab). Close it and try again.';
                    } else {
                        why = 'The camera could not start (' + (name || text || 'unknown reason') + ').';
                    }

                    this.setQrStatus(why + ' You can still scan from a saved image or PDF, paste a screenshot (Ctrl+V), or paste the voucher URL below.', 'error');
                }
            }

            async startQrScanner() {
                const config = {
                    fps: 15,
                    qrbox: { width: 420, height: 300 },
                    aspectRatio: 1.777
                };

                const onScanSuccess = async decodedText => {
                    if (this.qrProcessing) {
                        return;
                    }

                    this.qrProcessing = true;

                    await this.processVoucherUrl(decodedText);
                };

                try {
                    await this.qrScanner.start({ facingMode: 'environment' }, config, onScanSuccess, () => {});

                    this.qrScannerRunning = true;
                    this.setQrStatus('Point the camera at the voucher QR code.', 'info');

                } catch (firstError) {
                    console.warn('Environment camera failed:', firstError);

                    const cameras = await Html5Qrcode.getCameras();

                    if (!cameras || !cameras.length) {
                        throw new Error('No camera was found.');
                    }

                    await this.qrScanner.start(cameras[0].id, config, onScanSuccess, () => {});

                    this.qrScannerRunning = true;
                    this.setQrStatus('Point the camera at the voucher QR code.', 'info');
                }
            }

            setQrStatus(message, type = 'info') {
                if (!this.qrModal) {
                    return;
                }

                const element = this.qrModal.querySelector('[data-qr-status]');

                if (!element) {
                    return;
                }

                element.textContent = message;

                const colors = {
                    error: ['#fff4f4', '#a33a3a'],
                    success: ['#f1f9f4', '#287044'],
                    info: ['#f4f8fb', '#456171']
                };

                const c = colors[type] || colors.info;

                element.style.background = c[0];
                element.style.color = c[1];
            }

            async stopQrScanner() {
                if (!this.qrScanner) {
                    return;
                }

                try {
                    if (this.qrScannerRunning) {
                        await this.qrScanner.stop();
                    }
                } catch (error) {
                    console.warn('QR scanner stop error:', error);
                }

                try {
                    await this.qrScanner.clear();
                } catch (error) {
                    console.warn('QR scanner clear error:', error);
                }

                this.qrScanner = null;
                this.qrScannerRunning = false;
            }

            async closeQrModal() {
                if (this.qrPasteHandler) {
                    document.removeEventListener('paste', this.qrPasteHandler);
                    this.qrPasteHandler = null;
                }

                await this.stopQrScanner();

                if (this.qrModal) {
                    this.qrModal.remove();
                }

                this.qrModal = null;
                this.qrProcessing = false;
            }

            /* ============================================================
               SCAN A VOUCHER FILE SAVED ON THIS COMPUTER (image or PDF)
               ============================================================ */

            async scanFromFile(file) {
                if (!file || !this.qrModal || this.qrProcessing) {
                    return;
                }

                this.setQrStatus('Reading "' + file.name + '" ...', 'info');

                try {
                    if (!(await this.loadQrLibrary())) {
                        throw new Error('The QR reader library could not be loaded.');
                    }

                    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');

                    let images = [file];

                    if (isPdf) {
                        this.setQrStatus('Opening the PDF ...', 'info');

                        try {
                            images = await this.pdfToImages(file);
                        } catch (pdfError) {
                            console.warn('Hotel Kurki PDF reader:', pdfError);

                            const reason = (pdfError && pdfError.message) ? pdfError.message : 'unknown error';

                            // the PDF reader is not available here: look for the voucher link inside the PDF on the server
                            this.setQrStatus('Looking for the voucher link inside the PDF ...', 'info');

                            if (await this.scanPdfOnServer(file)) {
                                return;
                            }

                            throw new Error('This PDF could not be read (' + reason + '). Take a screenshot of the voucher QR code and press Ctrl+V here, or save the voucher as an image (PNG or JPG).');
                        }
                    }

                    let text = null;

                    for (const image of images) {
                        text = await this.decodeQrFromImage(image);

                        if (text) {
                            break;
                        }
                    }

                    if (!text) {
                        this.setQrStatus('No QR code was found in this file. Use a clearer image, or paste the voucher URL below.', 'error');

                        return;
                    }

                    if (!/^https?:\/\//i.test(text)) {
                        this.setQrStatus('A QR code was found, but it is not a voucher link: ' + text.substring(0, 80), 'error');

                        return;
                    }

                    this.qrProcessing = true;

                    await this.processVoucherUrl(text);

                } catch (error) {
                    console.error('Hotel Kurki file scan error:', error);

                    this.setQrStatus('Could not read the file: ' + this.getErrorMessage(error), 'error');
                }
            }

            fileToBase64(file) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();

                    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
                    reader.onerror = () => reject(new Error('The file could not be read.'));

                    reader.readAsDataURL(file);
                });
            }

            /** Sends the PDF to the server, which looks for the voucher link inside it. Returns true when the voucher was loaded. */
            async scanPdfOnServer(file) {
                try {
                    if (file.size > 9 * 1024 * 1024) {
                        return false;
                    }

                    const response = await Espo.Ajax.postRequest('HotelKurki/VoucherScan', { pdf: await this.fileToBase64(file) });

                    if (!response || !response.success) {
                        return false;
                    }

                    this.qrProcessing = false;

                    await this.stopQrScanner();

                    this.setQrStatus('Voucher loaded successfully.', 'success');
                    this.renderVoucherResult(response);
                    this.setStatus('Voucher loaded successfully.', 'success');

                    return true;

                } catch (error) {
                    return false;
                }
            }

            async decodeQrFromImage(file) {
                const holder = this.qrModal.querySelector('[data-file-reader]');

                holder.id = 'hk-qr-file-' + Date.now();

                const reader = new Html5Qrcode(holder.id, {
                    formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE, Html5QrcodeSupportedFormats.CODE_128, Html5QrcodeSupportedFormats.CODE_39, Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.DATA_MATRIX]
                });

                const attempt = async blob => {
                    try {
                        const result = await reader.scanFile(blob, false);

                        return result || null;
                    } catch (error) {
                        return null;
                    }
                };

                try {
                    let text = await attempt(file);

                    if (text) {
                        return text;
                    }

                    // small QR on a big page: try other sizes and crops of the same picture
                    this.setQrStatus('Looking for the QR code ...', 'info');

                    const bitmap = await createImageBitmap(file);
                    const w = bitmap.width;
                    const h = bitmap.height;

                    const crops = [
                        [0, 0, w, h],
                        [w / 2, 0, w / 2, h / 2], [0, 0, w / 2, h / 2], [0, h / 2, w / 2, h / 2], [w / 2, h / 2, w / 2, h / 2],
                        [0, 0, w, h / 2], [0, h / 2, w, h / 2], [w / 2, 0, w / 2, h], [0, 0, w / 2, h]
                    ];

                    for (const crop of crops) {
                        for (const scale of [1, 2, 0.5]) {
                            let cw = Math.round(crop[2] * scale);
                            let ch = Math.round(crop[3] * scale);

                            const limit = 3000 / Math.max(cw, ch);

                            if (limit < 1) {
                                cw = Math.round(cw * limit);
                                ch = Math.round(ch * limit);
                            }

                            if (cw < 60 || ch < 60) {
                                continue;
                            }

                            const canvas = document.createElement('canvas');

                            canvas.width = cw;
                            canvas.height = ch;

                            const context = canvas.getContext('2d');

                            context.fillStyle = '#ffffff';
                            context.fillRect(0, 0, cw, ch);
                            context.drawImage(bitmap, crop[0], crop[1], crop[2], crop[3], 0, 0, cw, ch);

                            text = await attempt(await this.canvasToFile(canvas, 'part.png'));

                            if (text) {
                                return text;
                            }
                        }
                    }

                    return null;

                } finally {
                    try {
                        await reader.clear();
                    } catch (error) {
                        // ignore
                    }
                }
            }

            canvasToFile(canvas, name) {
                return new Promise((resolve, reject) => {
                    canvas.toBlob(blob => {
                        if (!blob) {
                            reject(new Error('Could not prepare the picture.'));

                            return;
                        }

                        resolve(new File([blob], name, { type: 'image/png' }));
                    }, 'image/png');
                });
            }

            /** PDF pages are drawn as pictures with pdf.js (local copy first, then the internet). */
            async loadPdfLibrary() {
                if (this.pdfjs) {
                    return true;
                }

                this.pdfLoadLog = [];

                /* 1) the copy that ships with the CRM (client/custom/src/pdf.min.js + pdf.worker.min.js) */
                try {
                    const library = new URL('client/custom/src/pdf.min.js', document.baseURI).href;
                    const worker = new URL('client/custom/src/pdf.worker.min.js', document.baseURI).href;

                    const module = await import(library);
                    const pdfjs = module.GlobalWorkerOptions ? module : (module.default || module);

                    pdfjs.GlobalWorkerOptions.workerSrc = worker;

                    this.pdfjs = pdfjs;

                    return true;
                } catch (error) {
                    this.pdfLoadLog.push('local copy: ' + (error && error.message ? error.message : error));
                }

                /* 2) the internet copy (older 3.x build) */
                const savedDefine = window.define;

                try {
                    window.define = undefined; // EspoCRM's AMD loader would hide the global pdfjsLib

                    const ok = await new Promise(resolve => {
                        const script = document.createElement('script');

                        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
                        script.onload = () => resolve(!!window.pdfjsLib);
                        script.onerror = () => resolve(false);

                        document.head.appendChild(script);
                    });

                    window.define = savedDefine;

                    if (ok) {
                        const response = await fetch('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js');

                        window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
                            new Blob([await response.text()], { type: 'text/javascript' })
                        );

                        this.pdfjs = window.pdfjsLib;

                        return true;
                    }

                    this.pdfLoadLog.push('internet copy: not reachable');
                } catch (error) {
                    this.pdfLoadLog.push('internet copy: ' + (error && error.message ? error.message : error));
                } finally {
                    window.define = savedDefine;
                }

                return false;
            }

            async pdfToImages(file) {
                if (!(await this.loadPdfLibrary())) {
                    throw new Error('The PDF reader could not be loaded' + (this.pdfLoadLog && this.pdfLoadLog.length ? ' - ' + this.pdfLoadLog.join('; ') : '') + '.');
                }

                const pdf = await this.pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
                const images = [];

                for (let number = 1; number <= Math.min(pdf.numPages, 4); number++) {
                    const page = await pdf.getPage(number);
                    const viewport = page.getViewport({ scale: 2.5 });
                    const canvas = document.createElement('canvas');

                    canvas.width = Math.ceil(viewport.width);
                    canvas.height = Math.ceil(viewport.height);

                    await page.render({ canvas: canvas, canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;

                    images.push(await this.canvasToFile(canvas, 'page-' + number + '.png'));
                }

                return images;
            }

            async scanAnother() {
                if (!this.qrModal) {
                    return;
                }

                const container = this.qrModal.querySelector('[data-voucher-result]');

                if (container) {
                    container.innerHTML = '';
                }

                this.qrProcessing = false;

                this.setQrStatus('Starting camera...', 'info');

                await this.stopQrScanner();
                await this.initScanner();
            }

            /* ============================================================
               READ VOUCHER
               ============================================================ */

            async processVoucherUrl(url) {
                url = String(url || '').trim();

                if (!url) {
                    this.setQrStatus('Voucher URL is empty.', 'error');
                    this.qrProcessing = false;

                    return;
                }

                try {
                    await this.stopQrScanner();

                    this.setQrStatus('Connecting to Hotel Kurki voucher reader...', 'info');

                    const response = await Espo.Ajax.postRequest('HotelKurki/VoucherScan', { url: url });

                    if (!response || !response.success) {
                        throw new Error((response && response.message) || 'Voucher could not be read.');
                    }

                    this.qrProcessing = false;

                    this.setQrStatus('Voucher loaded successfully.', 'success');
                    this.renderVoucherResult(response);
                    this.setStatus('Voucher loaded successfully.', 'success');

                } catch (error) {
                    console.error('Hotel Kurki voucher error:', error);

                    this.qrProcessing = false;

                    this.setQrStatus('Voucher reading failed: ' + this.getErrorMessage(error), 'error');
                    this.setStatus('Voucher reading failed.', 'error');
                }
            }

            /* ============================================================
               RENDER VOUCHER  (summary + tables come ready from the server)
               ============================================================ */

            renderVoucherResult(response) {
                if (!this.qrModal) {
                    return;
                }

                const container = this.qrModal.querySelector('[data-voucher-result]');

                if (!container) {
                    return;
                }

                const e = value => this.escapeHtml(value);
                const s = response.summary || {};

                let html = '';

                /* ---------- summary cards ---------- */

                const core = [
                    ['Voucher No', s.voucherNo],
                    ['Company', s.company],
                    ['Customer', s.customer],
                    ['Family Head', s.familyHead],
                    ['Package', s.package],
                    ['PAX', s.paxRaw || s.pax || ''],
                    ['Voucher Date', s.voucherDate],
                    ['Status', s.status]
                ];

                const optional = [
                    ['Contact', s.contactNumber],
                    ['Agent', s.agent],
                    ['Email', s.email],
                    ['Remarks', s.remarks],
                    ['Beds', s.beds]
                ];

                Object.keys(s.fields || {}).forEach(key => optional.push([key, s.fields[key]]));

                const cards = core.concat(optional.filter(card => card[1]));

                html += '<div class="hk-voucher-section"><div class="hk-voucher-section-title">Voucher Information</div><div class="hk-voucher-summary">';

                cards.forEach(card => {
                    html += '<div class="hk-voucher-card">' +
                        '<div class="hk-voucher-card-label">' + e(card[0]) + '</div>' +
                        '<div class="hk-voucher-card-value">' + e(card[1] || '-') + '</div></div>';
                });

                html += '</div></div>';

                /* ---------- what was detected ---------- */

                const counts = response.counts || {};
                const names = {
                    mutamers: 'Mutamers', accommodation: 'Accommodation rows', transport: 'Transport / Services',
                    flight: 'Flight rows', kv: 'Detail rows', other: 'Other rows'
                };

                const found = Object.keys(counts).map(key => (names[key] || key) + ': ' + counts[key]);

                if (!counts.mutamers) {
                    html += '<div class="hk-voucher-found hk-warn">No passenger (Mutamer) table was detected on this voucher. ' +
                        'Check the "Voucher Text" at the bottom before saving.</div>';
                } else {
                    html += '<div class="hk-voucher-found">Detected → ' + e(found.join('  |  ')) + '</div>';
                }

                /* ---------- save ---------- */

                html += this.bookingDetailsHtml() + '<div class="hk-voucher-save-area">' +
                    '<button type="button" class="hk-voucher-save-button" data-save-voucher>Save to Hotel Kurki</button>' +
                    '<div class="hk-voucher-save-status" data-save-status></div></div>';

                /* ---------- ALL tables ---------- */

                (response.tables || []).forEach(table => {
                    if (!table || !Array.isArray(table.rows) || !table.rows.length) {
                        return;
                    }

                    const headers = Array.isArray(table.headers) ? table.headers : [];

                    html += '<div class="hk-voucher-section"><div class="hk-voucher-section-title">' + e(table.title || 'Voucher Information') + '</div>' +
                        '<div class="hk-voucher-table-wrap"><table class="hk-voucher-table"><thead><tr>';

                    headers.forEach(header => {
                        html += '<th>' + e(header) + '</th>';
                    });

                    html += '</tr></thead><tbody>';

                    table.rows.forEach(row => {
                        html += '<tr>';

                        (Array.isArray(row) ? row : []).forEach(cell => {
                            html += '<td>' + e(cell) + '</td>';
                        });

                        html += '</tr>';
                    });

                    html += '</tbody></table></div></div>';
                });

                html += '<div class="hk-voucher-url"><strong>Voucher URL:</strong> ' + e(response.url || '') + '</div>';

                if (response.text) {
                    html += '<div class="hk-voucher-section hk-voucher-raw"><div class="hk-voucher-section-title">Voucher Text</div>' +
                        '<pre>' + e(response.text) + '</pre></div>';
                }

                html += '<button type="button" class="hk-scan-again" data-scan-again>Scan Another Voucher</button>';

                container.innerHTML = html;

                this.initBookingDetails(container, response);

                const saveButton = container.querySelector('[data-save-voucher]');

                if (saveButton) {
                    saveButton.addEventListener('click', () => this.actionSaveVoucher(response.url, saveButton));
                }

                const again = container.querySelector('[data-scan-again]');

                if (again) {
                    again.addEventListener('click', () => this.scanAnother());
                }
            }

            /* ============================================================
               BOOKING DETAILS  (hotel, confirmation #, dates/times, rooms)
               ============================================================ */

            bookingDetailsHtml() {
                return '<div class="hk-voucher-section" data-booking-details>' +
                    '<div class="hk-voucher-section-title">Booking Details</div>' +
                    '<div class="hk-bd-grid">' +
                    '<div class="hk-bd-field hk-bd-wide"><label>Hotel</label><div class="hk-bd-row">' +
                    '<select data-bd-hotel></select><button type="button" class="hk-bd-small" data-bd-add-hotel>+ Add hotel</button></div></div>' +
                    '<div class="hk-bd-field"><label>Confirmation #</label><input type="text" data-bd-confirm maxlength="100"></div>' +
                    '<div class="hk-bd-field"><label>Check-in date</label><input type="date" data-bd-in></div>' +
                    '<div class="hk-bd-field"><label>Check-in time</label><input type="time" data-bd-in-time></div>' +
                    '<div class="hk-bd-field"><label>Check-out date</label><input type="date" data-bd-out></div>' +
                    '<div class="hk-bd-field"><label>Check-out time</label><input type="time" data-bd-out-time></div>' +
                    '<div class="hk-bd-field"><label>Nights (auto)</label><input type="text" data-bd-nights readonly></div>' +
                    '<div class="hk-bd-field"><label>Beds (auto)</label><input type="number" min="0" data-bd-beds></div>' +
                    '</div>' +
                    '<div class="hk-bd-rooms"><div class="hk-bd-rooms-head"><label>Rooms (select one or more)</label>' +
                    '<button type="button" class="hk-bd-small" data-bd-auto>Auto-select for PAX</button></div>' +
                    '<div class="hk-bd-room-list" data-bd-rooms>Select a hotel to see its rooms.</div>' +
                    '<div class="hk-bd-summary" data-bd-summary></div></div>' +
                    '<div class="hk-bd-msg" data-bd-msg></div></div>';
            }

            canonName(value) {
                return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
            }

            calcNights(from, to) {
                const a = Date.parse(from + 'T00:00:00Z');
                const b = Date.parse(to + 'T00:00:00Z');

                if (isNaN(a) || isNaN(b)) {
                    return '';
                }

                const n = Math.round((b - a) / 86400000);

                return n >= 0 ? n : '';
            }

            /** Voucher hotel rows that belong to the chosen CRM hotel (matched by name). */
            stayForHotel(stays, hotelName) {
                const wanted = this.canonName(hotelName);

                if (!wanted) {
                    return null;
                }

                const matches = (stays || []).filter(stay => {
                    const c = this.canonName(stay.hotelName);

                    return c && (c === wanted || c.includes(wanted) || wanted.includes(c));
                });

                if (!matches.length) {
                    return null;
                }

                matches.sort((a, b) => String(a.checkIn || '').localeCompare(String(b.checkIn || '')));

                const confirm = [];

                matches.forEach(stay => {
                    const v = String(stay.confirmNo || '').trim();

                    if (v && !confirm.includes(v)) {
                        confirm.push(v);
                    }
                });

                const outs = matches.map(stay => stay.checkOut).filter(Boolean).sort();

                return {
                    checkIn: matches[0].checkIn || '',
                    checkOut: outs.length ? outs[outs.length - 1] : '',
                    confirmNo: confirm.join(', '),
                    checkInTime: matches[0].checkInTime || '',
                    checkOutTime: matches[matches.length - 1].checkOutTime || ''
                };
            }

            async initBookingDetails(container, response) {
                const root = container.querySelector('[data-booking-details]');

                if (!root) {
                    return;
                }

                const q = selector => root.querySelector(selector);
                const e = value => this.escapeHtml(value);
                const stays = response.accommodations || [];
                const pax = Number((response.summary || {}).pax) || Number((response.counts || {}).mutamers) || 0;
                const state = { hotels: [], rooms: [], token: 0, bedsTouched: false };
                const bedsNeeded = Number((response.summary || {}).beds) || pax;

                const msg = (text, bad) => {
                    const el = q('[data-bd-msg]');

                    el.textContent = text || '';
                    el.className = 'hk-bd-msg' + (bad ? ' hk-bd-bad' : '');
                };

                const overall = () => {
                    const ins = stays.map(s => s.checkIn).filter(Boolean).sort();
                    const outs = stays.map(s => s.checkOut).filter(Boolean).sort();

                    return { checkIn: ins[0] || '', checkOut: outs[outs.length - 1] || '' };
                };

                const hotelSelect = q('[data-bd-hotel]');

                const fillHotels = selectedId => {
                    let html = '<option value="">— Select hotel —</option>';

                    state.hotels.forEach(h => {
                        html += '<option value="' + e(h.id) + '"' + (h.id === selectedId ? ' selected' : '') + '>' + e(h.name || h.id) + '</option>';
                    });

                    hotelSelect.innerHTML = html;
                };

                const selectedRooms = () => {
                    const ids = Array.from(root.querySelectorAll('[data-room]:checked')).map(i => i.value);

                    return state.rooms.filter(r => ids.includes(r.id));
                };

                const renderSummary = () => {
                    const chosen = selectedRooms();
                    const cap = chosen.reduce((sum, r) => sum + (Number(r.bedCapacity) || 0), 0);
                    const rate = chosen.reduce((sum, r) => sum + (Number(r.roomRate) || 0), 0);
                    const nights = Number(q('[data-bd-nights]').value) || 0;
                    const cur = (chosen[0] && chosen[0].roomRateCurrency) || '';

                    let text = chosen.length
                        ? 'Selected: ' + chosen.map(r => r.roomNumber).join(', ') + ' · ' + cap + ' beds' + (pax ? ' for ' + pax + ' PAX' : '')
                        : 'No room selected.';

                    if (chosen.length && rate > 0 && nights > 0) {
                        text += ' · Rate/night ' + rate.toFixed(2) + ' ' + cur + ' × ' + nights + ' nights = ' + (rate * nights).toFixed(2) + ' ' + cur;
                    }

                    if (chosen.length && pax && cap < pax) {
                        text += ' · Warning: beds are fewer than PAX';
                    }

                    q('[data-bd-summary]').textContent = text;

                    if (!state.bedsTouched) {
                        q('[data-bd-beds]').value = chosen.length && cap > 0 ? Math.min(bedsNeeded, cap) : bedsNeeded;
                    }
                };

                const recalcNights = () => {
                    q('[data-bd-nights]').value = this.calcNights(q('[data-bd-in]').value, q('[data-bd-out]').value);
                    renderSummary();
                };

                /* rooms already booked for the chosen dates (free again after check-out) */
                const busy = {};

                const loadBusy = async () => {
                    Object.keys(busy).forEach(key => delete busy[key]);

                    const hotelId = hotelSelect.value;
                    const from = q('[data-bd-in]').value;
                    const to = q('[data-bd-out]').value;

                    if (!hotelId || !from || !to) {
                        return;
                    }

                    try {
                        const bookings = await this.fetchAll('CBooking', [
                            { type: 'equals', attribute: 'hotelId', value: hotelId },
                            { type: 'in', attribute: 'bookingStatus', value: ['Pending', 'Confirmed', 'Checked In'] },
                            { type: 'lessThan', attribute: 'checkIn', value: to },
                            { type: 'greaterThan', attribute: 'checkOut', value: from }
                        ]);

                        bookings.forEach(b => {
                            const label = (b.bookingNumber || 'booking') + ' until ' + (b.checkOut || '');

                            if (b.roomId) {
                                busy[b.roomId] = label;
                            }

                            String(b.roomNumbers || '').split(',').map(x => x.trim()).filter(Boolean).forEach(number => {
                                const room = state.rooms.find(r => String(r.roomNumber).trim() === number);

                                if (room) {
                                    busy[room.id] = label;
                                }
                            });
                        });
                    } catch (error) {
                        // the server still refuses a double booking when saving
                    }
                };

                const renderRooms = () => {
                    const list = q('[data-bd-rooms]');

                    if (!state.rooms.length) {
                        return;
                    }

                    const checked = new Set(Array.from(root.querySelectorAll('[data-room]:checked')).map(i => i.value));

                    let html = '';

                    state.rooms.forEach(r => {
                        const taken = busy[r.id];

                        html += '<label class="hk-bd-room"' + (taken ? ' style="opacity:.6"' : '') + '><input type="checkbox" data-room value="' + e(r.id) + '"' +
                            (taken ? ' disabled' : (checked.has(r.id) ? ' checked' : '')) + '> <strong>' + e(r.roomNumber) + '</strong> · ' +
                            e(r.roomType || '') + ' · ' + e(r.roomStatus || '') + ' · ' + e(r.bedCapacity || '?') + ' beds' +
                            (taken ? ' · <span style="color:#a33a3a">Booked (' + e(taken) + ')</span>' : '') + '</label>';
                    });

                    list.innerHTML = html;

                    list.querySelectorAll('[data-room]').forEach(input => input.addEventListener('change', renderSummary));

                    renderSummary();
                };

                const loadRooms = async hotelId => {
                    const token = ++state.token;
                    const list = q('[data-bd-rooms]');

                    state.rooms = [];

                    if (!hotelId) {
                        list.textContent = 'Select a hotel to see its rooms.';
                        renderSummary();

                        return;
                    }

                    list.textContent = 'Loading rooms...';

                    try {
                        const rooms = await this.fetchAll('CRoom', [{ type: 'equals', attribute: 'hotelId', value: hotelId }], 'roomNumber');

                        if (token !== state.token) {
                            return;
                        }

                        rooms.sort((a, b) => String(a.roomNumber || '').localeCompare(String(b.roomNumber || ''), undefined, { numeric: true }));

                        state.rooms = rooms;

                        if (!rooms.length) {
                            list.textContent = 'This hotel has no rooms yet. Add rooms to it in the Rooms list.';
                            renderSummary();

                            return;
                        }

                        await loadBusy();
                        renderRooms();

                    } catch (error) {
                        list.textContent = 'Could not load rooms: ' + this.getErrorMessage(error);
                    }
                };

                const applyHotel = async () => {
                    const hotel = state.hotels.find(h => h.id === hotelSelect.value);
                    const stay = hotel ? this.stayForHotel(stays, hotel.name) : null;
                    const base = stay || overall();

                    q('[data-bd-confirm]').value = response.nextConfirmation || '';
                    q('[data-bd-in]').value = base.checkIn || '';
                    q('[data-bd-out]').value = base.checkOut || '';
                    q('[data-bd-in-time]').value = '14:00';
                    q('[data-bd-out-time]').value = '12:00';

                    recalcNights();

                    if (hotel && !stay && stays.length) {
                        msg('This hotel is not listed on the voucher, so the overall voucher dates are used.');
                    } else {
                        msg('');
                    }

                    await loadRooms(hotelSelect.value);
                };

                hotelSelect.addEventListener('change', applyHotel);
                q('[data-bd-beds]').addEventListener('input', () => { state.bedsTouched = true; });
                const datesChanged = async () => {
                    recalcNights();
                    await loadBusy();
                    renderRooms();
                };

                q('[data-bd-in]').addEventListener('change', datesChanged);
                q('[data-bd-out]').addEventListener('change', datesChanged);

                q('[data-bd-auto]').addEventListener('click', () => {
                    const need = pax || 1;
                    const cap = r => Number(r.bedCapacity) || 0;
                    const available = state.rooms.filter(r => !busy[r.id] && !['Maintenance', 'Out of Order', 'Cleaning'].includes(r.roomStatus));

                    const single = available.filter(r => cap(r) >= need).sort((a, b) => cap(a) - cap(b))[0];
                    let picked = [];

                    if (single) {
                        picked = [single];
                    } else {
                        let total = 0;

                        available.slice().sort((a, b) => cap(b) - cap(a)).forEach(r => {
                            if (total < need) {
                                picked.push(r);
                                total += cap(r);
                            }
                        });
                    }

                    root.querySelectorAll('[data-room]').forEach(input => {
                        input.checked = picked.some(r => r.id === input.value);
                    });

                    renderSummary();

                    msg(picked.length ? '' : 'No available rooms to select.', !picked.length);
                });

                q('[data-bd-add-hotel]').addEventListener('click', async () => {
                    const unmatched = stays
                        .map(s => s.hotelName)
                        .filter(n => n && !state.hotels.some(h => this.canonName(h.name) === this.canonName(n)));

                    const name = (window.prompt('New hotel name:', unmatched[0] || '') || '').trim();

                    if (!name) {
                        return;
                    }

                    try {
                        let hotel = state.hotels.find(h => this.canonName(h.name) === this.canonName(name));

                        if (!hotel) {
                            hotel = await Espo.Ajax.postRequest('CHotel', { name: name });
                            state.hotels.push(hotel);
                        }

                        fillHotels(hotel.id);

                        await applyHotel();

                    } catch (error) {
                        msg('Could not add hotel: ' + this.getErrorMessage(error), true);
                    }
                });

                try {
                    state.hotels = await this.fetchAll('CHotel');
                } catch (error) {
                    msg('Could not load hotels: ' + this.getErrorMessage(error), true);
                }

                state.hotels.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

                const preselected = state.hotels.find(h => this.stayForHotel(stays, h.name));

                fillHotels(preselected ? preselected.id : '');

                await applyHotel();
            }

            /** Unique 6-digit confirmation number. */
            async generateConfirmation() {
                const make = () => String(Math.floor(100000 + Math.random() * 900000));

                for (let i = 0; i < 10; i++) {
                    const number = make();

                    try {
                        if (!(await this.findOne('CBooking', 'confirmationNumber', number))) {
                            return number;
                        }
                    } catch (error) {
                        return number;
                    }
                }

                return make();
            }

            collectChoice(container) {
                const root = container ? container.querySelector('[data-booking-details]') : null;

                if (!root) {
                    return {};
                }

                const val = selector => (root.querySelector(selector) || {}).value || '';

                return {
                    hotelId: val('[data-bd-hotel]'),
                    confirmationNumber: val('[data-bd-confirm]').trim(),
                    checkIn: val('[data-bd-in]'),
                    checkOut: val('[data-bd-out]'),
                    checkInTime: val('[data-bd-in-time]'),
                    checkOutTime: val('[data-bd-out-time]'),
                    bedsAssign: val('[data-bd-beds]'),
                    roomIds: Array.from(root.querySelectorAll('[data-room]:checked')).map(i => i.value)
                };
            }

            /* ============================================================
               SAVE VOUCHER
               ============================================================ */

            async actionSaveVoucher(url, button, update = false) {
                if (!url) {
                    return;
                }

                const choice = this.collectChoice(button.closest('[data-voucher-result]'));

                if (choice.checkIn && choice.checkOut && choice.checkOut < choice.checkIn) {
                    window.alert('Check-out date is before check-in date.');

                    return;
                }

                if (!window.confirm(update ? 'Update this booking with the flights and transport from the voucher?' : 'Save this voucher to Hotel Kurki?' + (choice.hotelId ? '' : '\n\nNo hotel is selected.'))) {
                    return;
                }

                const container = button.closest('[data-voucher-result]');
                const status = container ? container.querySelector('[data-save-status]') : null;

                if (status) {
                    status.textContent = 'Saving voucher...';
                    status.style.color = '#557080';
                }

                button.disabled = true;
                button.textContent = 'Saving...';

                try {
                    const response = await Espo.Ajax.postRequest('HotelKurki/VoucherSave', Object.assign({ url: url }, choice, update ? { update: true } : {}));

                    if (!response || !response.success) {
                        throw new Error((response && response.message) || 'Voucher could not be saved.');
                    }

                    if (response.alreadyExists && response.updated) {
                        button.textContent = 'Updated';
                        button.style.background = '#287044';

                        if (status) {
                            status.innerHTML = 'Booking <strong>' + this.escapeHtml(response.bookingNumber || '') +
                                '</strong> updated with the flights, transport and notes from this voucher.';
                            status.style.color = '#287044';
                        }

                        this.setStatus('Booking updated from the voucher.', 'success');

                        return;
                    }

                    if (response.alreadyExists) {
                        button.textContent = 'Already Saved';
                        button.style.background = '#557080';

                        if (status) {
                            status.innerHTML = 'This voucher is already saved in Hotel Kurki as <strong>' +
                                this.escapeHtml(response.bookingNumber || 'an existing booking') + '</strong>.';
                            status.style.color = '#557080';
                        }

                        if (status) {
                            const updateButton = document.createElement('button');

                            updateButton.type = 'button';
                            updateButton.className = 'hk-bd-small';
                            updateButton.style.marginTop = '8px';
                            updateButton.textContent = 'Update flights & transport from this voucher';

                            updateButton.addEventListener('click', () => {
                                button.disabled = false;
                                this.actionSaveVoucher(url, button, true);
                            });

                            status.appendChild(document.createElement('br'));
                            status.appendChild(updateButton);
                        }

                        this.setStatus('Voucher already exists in Hotel Kurki.', 'info');

                        return;
                    }

                    button.textContent = 'Saved Successfully';
                    button.style.background = '#287044';

                    const c = response.counts || {};

                    if (status) {
                        status.innerHTML = 'Saved as Booking <strong>' + this.escapeHtml(response.bookingNumber || '') + '</strong>.<br>' +
                            'Guests created: ' + (response.guestsCreated || 0) +
                            ', existing guests updated: ' + (response.guestsUpdated || 0) + '<br>' +
                            'Saved: ' + (c.guests || 0) + ' guests, ' + (c.accommodation || 0) + ' hotel rows, ' +
                            (c.transport || 0) + ' services, ' + (c.flights || 0) + ' flights' +
                            (response.roomNumbers && response.roomNumbers.length ? '<br>Rooms: ' + this.escapeHtml(response.roomNumbers.join(', ')) : '');
                        status.style.color = '#287044';
                    }

                    this.setStatus(
                        'Voucher ' + (response.voucherNo || '') + ' saved successfully as ' + (response.bookingNumber || '') + '.',
                        'success'
                    );

                } catch (error) {
                    console.error('Hotel Kurki voucher save error:', error);

                    button.disabled = false;
                    button.textContent = 'Save to Hotel Kurki';

                    if (status) {
                        status.textContent = 'Save failed: ' + this.getErrorMessage(error);
                        status.style.color = '#a33a3a';
                    }

                    this.setStatus('Voucher save failed: ' + this.getErrorMessage(error), 'error');
                }
            }

            /* ============================================================
               CSV IMPORT
               ============================================================ */

            actionImportRooms() {
                this.importType = 'rooms';
                this.openFileDialog();
            }

            actionImportBookings() {
                this.importType = 'bookings';
                this.openFileDialog();
            }

            openFileDialog() {
                const input = this.el.querySelector('[data-file-input]');

                if (!input) {
                    return;
                }

                input.value = '';
                input.click();
            }

            async handleFileSelected(event) {
                const file = event.target.files[0];

                if (!file) {
                    return;
                }

                try {
                    this.setStatus('Reading CSV file...', 'info');

                    const text = await file.text();

                    if (!text.trim()) {
                        this.setStatus('The CSV file is empty.', 'error');

                        return;
                    }

                    const rows = this.parseCSV(text);

                    if (!rows.length) {
                        this.setStatus('No data found in CSV file.', 'error');

                        return;
                    }

                    if (this.importType === 'rooms') {
                        await this.importRooms(rows);
                    } else if (this.importType === 'bookings') {
                        await this.importBookings(rows);
                    }

                } catch (error) {
                    console.error('Hotel Kurki CSV import error:', error);

                    this.setStatus('Import failed: ' + this.getErrorMessage(error), 'error');
                }
            }

            parseCSV(text) {
                text = text.replace(/^\uFEFF/, '');

                const rows = [];

                let row = [];
                let value = '';
                let insideQuotes = false;

                const pushRow = () => {
                    row.push(value);
                    value = '';

                    if (row.some(cell => String(cell).trim() !== '')) {
                        rows.push(row);
                    }

                    row = [];
                };

                for (let i = 0; i < text.length; i++) {
                    const character = text[i];

                    if (character === '"') {
                        if (insideQuotes && text[i + 1] === '"') {
                            value += '"';
                            i++;
                        } else {
                            insideQuotes = !insideQuotes;
                        }

                    } else if (character === ',' && !insideQuotes) {
                        row.push(value);
                        value = '';

                    } else if ((character === '\n' || character === '\r') && !insideQuotes) {
                        if (character === '\r' && text[i + 1] === '\n') {
                            i++;
                        }

                        pushRow();

                    } else {
                        value += character;
                    }
                }

                if (value !== '' || row.length) {
                    pushRow();
                }

                return rows;
            }

            normalizeHeader(value) {
                return String(value || '')
                    .trim()
                    .toLowerCase()
                    .replace(/^\uFEFF/, '')
                    .replace(/\s+/g, ' ')
                    .replace(/[_-]+/g, ' ');
            }

            buildHeaderIndex(headerRow) {
                const index = {};

                headerRow.forEach((header, i) => {
                    index[this.normalizeHeader(header)] = i;
                });

                return index;
            }

            normalizeCurrency(value) {
                if (value === null || value === undefined) {
                    return '0.00';
                }

                let text = String(value).trim();

                if (!text) {
                    return '0.00';
                }

                text = text
                    .replace(/^["']+|["']+$/g, '')
                    .replace(/\u00A0/g, ' ')
                    .replace(/,/g, '')
                    .replace(/PKR/gi, '')
                    .replace(/SAR/gi, '')
                    .replace(/USD/gi, '')
                    .replace(/Rs\.?/gi, '')
                    .replace(/﷼/g, '')
                    .replace(/\$/g, '')
                    .replace(/[^\d.-]/g, '')
                    .trim();

                if (!text) {
                    return '0.00';
                }

                const number = Number(text);

                return Number.isFinite(number) ? number.toFixed(2) : '0.00';
            }

            isValidDate(year, month, day) {
                const date = new Date(year, month - 1, day);

                return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
            }

            convertBookingDate(value) {
                if (value === null || value === undefined) {
                    return '';
                }

                const text = String(value).trim().replace(/^["']+|["']+$/g, '');

                if (!text) {
                    return '';
                }

                const format = (year, month, day) => this.isValidDate(year, month, day)
                    ? year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0')
                    : '';

                let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

                if (match) {
                    return format(Number(match[1]), Number(match[2]), Number(match[3]));
                }

                match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

                if (match) {
                    return format(Number(match[3]), Number(match[1]), Number(match[2]));
                }

                return '';
            }

            normalizeBookingStatus(value) {
                const text = String(value || '').trim().toLowerCase();

                const statuses = {
                    'pending': 'Pending',
                    'confirmed': 'Confirmed',
                    'checked in': 'Checked In',
                    'checkedin': 'Checked In',
                    'checked out': 'Checked Out',
                    'checkedout': 'Checked Out',
                    'cancelled': 'Cancelled',
                    'canceled': 'Cancelled',
                    'no show': 'No Show',
                    'noshow': 'No Show'
                };

                return statuses[text] || '';
            }

            /* ============================================================
               FIND RECORDS
               ============================================================ */

            async findOne(entityType, attribute, value) {
                const response = await Espo.Ajax.getRequest(entityType, {
                    where: [{ type: 'equals', attribute: attribute, value: value }],
                    maxSize: 1
                });

                return response && response.list && response.list.length ? response.list[0] : null;
            }

            findGuestByName(name) {
                return this.findOne('CGuest', 'name', name);
            }

            findRoomByNumber(roomNumber) {
                return this.findOne('CRoom', 'roomNumber', roomNumber);
            }

            findBookingByNumber(bookingNumber) {
                return bookingNumber ? this.findOne('CBooking', 'bookingNumber', bookingNumber) : Promise.resolve(null);
            }

            async getBookingCurrency() {
                try {
                    const response = await Espo.Ajax.getRequest('CBooking', { maxSize: 1 });

                    if (response && response.list && response.list.length) {
                        const booking = response.list[0];

                        // NOTE: the old code had "return" and the value on different lines,
                        // which JavaScript turns into "return;" (always undefined).
                        return booking.amountPaidCurrency ||
                            booking.roomRateCurrency ||
                            booking.totalAmountCurrency ||
                            'SAR';
                    }
                } catch (error) {
                    console.warn('Could not detect booking currency:', error);
                }

                return 'SAR';
            }

            /* ============================================================
               IMPORT ROOMS
               ============================================================ */

            async importRooms(rows) {
                const index = this.buildHeaderIndex(rows[0]);

                for (const header of ['room no', 'room type', 'room status', 'room rate']) {
                    if (index[header] === undefined) {
                        throw new Error('Missing required Rooms column: ' + header);
                    }
                }

                let created = 0;
                let updated = 0;
                let failed = 0;

                const errors = [];

                for (let i = 1; i < rows.length; i++) {
                    const row = rows[i];

                    if (!row || !row.length) {
                        continue;
                    }

                    try {
                        const roomNumber = String(row[index['room no']] || '').trim();

                        if (!roomNumber) {
                            continue;
                        }

                        const data = {
                            roomNumber: roomNumber,
                            roomType: String(row[index['room type']] || '').trim(),
                            roomStatus: String(row[index['room status']] || '').trim(),
                            roomRate: this.normalizeCurrency(row[index['room rate']])
                        };

                        const existing = await this.findRoomByNumber(roomNumber);

                        if (existing) {
                            await Espo.Ajax.putRequest('CRoom/' + existing.id, data);
                            updated++;
                        } else {
                            await Espo.Ajax.postRequest('CRoom', data);
                            created++;
                        }

                    } catch (error) {
                        failed++;
                        errors.push('Room row ' + (i + 1) + ': ' + this.getErrorMessage(error));
                    }
                }

                let message = 'Rooms import completed. Created: ' + created + ', Updated: ' + updated + ', Failed: ' + failed;

                if (errors.length) {
                    message += ' | ' + errors.join(' | ');
                }

                this.setStatus(message, failed ? 'error' : 'success');
            }

            /* ============================================================
               IMPORT BOOKINGS
               ============================================================ */

            async importBookings(rows) {
                const index = this.buildHeaderIndex(rows[0]);

                for (const header of ['guest', 'room no', 'check in', 'check out', 'amount paid', 'booking status']) {
                    if (index[header] === undefined) {
                        throw new Error('Missing required Bookings column: ' + header);
                    }
                }

                const currency = await this.getBookingCurrency();

                let created = 0;
                let updated = 0;
                let failed = 0;

                const errors = [];

                for (let i = 1; i < rows.length; i++) {
                    const row = rows[i];

                    if (!row || !row.length) {
                        continue;
                    }

                    try {
                        const bookingNumber = index['booking number'] !== undefined
                            ? String(row[index['booking number']] || '').trim()
                            : '';

                        const guestName = String(row[index['guest']] || '').trim();

                        if (!guestName) {
                            throw new Error('Guest name is blank');
                        }

                        const guest = await this.findGuestByName(guestName);

                        if (!guest) {
                            throw new Error('Guest not found: ' + guestName);
                        }

                        const roomNumber = String(row[index['room no']] || '').trim();
                        const room = await this.findRoomByNumber(roomNumber);

                        if (!room) {
                            throw new Error('Room not found: ' + roomNumber);
                        }

                        const bookingStatus = this.normalizeBookingStatus(row[index['booking status']]);

                        if (!bookingStatus) {
                            throw new Error('Invalid Booking Status');
                        }

                        const data = {
                            guestId: guest.id,
                            roomId: room.id,
                            checkIn: this.convertBookingDate(row[index['check in']]),
                            checkOut: this.convertBookingDate(row[index['check out']]),
                            amountPaid: this.normalizeCurrency(row[index['amount paid']]),
                            amountPaidCurrency: currency,
                            bookingStatus: bookingStatus
                        };

                        if (bookingNumber) {
                            const existing = await this.findBookingByNumber(bookingNumber);

                            if (existing) {
                                await Espo.Ajax.putRequest('CBooking/' + existing.id, data);
                                updated++;

                                continue;
                            }

                            data.bookingNumber = bookingNumber;
                        }

                        await Espo.Ajax.postRequest('CBooking', data);
                        created++;

                    } catch (error) {
                        failed++;
                        errors.push('Booking ' + (i + 1) + ': ' + this.getErrorMessage(error));
                    }
                }

                let message = 'Bookings import completed. Created: ' + created + ', Updated: ' + updated + ', Failed: ' + failed;

                if (errors.length) {
                    message += ' | ' + errors.join(' | ');
                }

                this.setStatus(message, failed ? 'error' : 'success');
            }

            /* ============================================================
               EXPORT  (loads every page, not only the first 200)
               ============================================================ */

            async fetchAll(entityType, where = null, orderBy = 'createdAt') {
                const size = 200;
                const all = [];

                let offset = 0;

                while (true) {
                    const params = { maxSize: size, offset: offset, orderBy: orderBy, order: 'asc' };

                    if (where) {
                        params.where = where;
                    }

                    const response = await Espo.Ajax.getRequest(entityType, params);

                    const list = (response && response.list) || [];

                    all.push(...list);

                    offset += size;

                    if (list.length < size || (response.total !== undefined && all.length >= response.total)) {
                        break;
                    }
                }

                return all;
            }

            async actionExportRooms() {
                try {
                    this.setStatus('Loading rooms...', 'info');

                    const rooms = await this.fetchAll('CRoom');

                    const rows = [['Room No', 'Room Type', 'Room Status', 'Room Rate']];

                    rooms.forEach(room => {
                        rows.push([room.roomNumber || '', room.roomType || '', room.roomStatus || '', room.roomRate || '']);
                    });

                    this.downloadCSV('hotel-kurki-rooms.csv', rows);

                    this.setStatus('Rooms exported successfully (' + rooms.length + ').', 'success');

                } catch (error) {
                    console.error(error);

                    this.setStatus('Room export failed: ' + this.getErrorMessage(error), 'error');
                }
            }

            async actionExportBookings() {
                try {
                    this.setStatus('Loading bookings...', 'info');

                    const bookings = await this.fetchAll('CBooking');

                    const rows = [[
                        'Booking Number', 'Guest', 'Room No', 'Check In', 'Check Out', 'Nights',
                        'Room Rate', 'Total Amount', 'Amount Paid', 'Balance', 'Booking Status'
                    ]];

                    for (const booking of bookings) {
                        let guestName = booking.guestName || '';
                        let roomNumber = booking.roomName || '';

                        if (!guestName && booking.guestId) {
                            try {
                                const guest = await Espo.Ajax.getRequest('CGuest/' + booking.guestId);
                                guestName = guest.name || '';
                            } catch (error) {
                                console.warn('Could not load guest:', error);
                            }
                        }

                        if (!roomNumber && booking.roomId) {
                            try {
                                const room = await Espo.Ajax.getRequest('CRoom/' + booking.roomId);
                                roomNumber = room.roomNumber || '';
                            } catch (error) {
                                console.warn('Could not load room:', error);
                            }
                        }

                        rows.push([
                            booking.bookingNumber || '',
                            guestName,
                            roomNumber,
                            booking.checkIn || '',
                            booking.checkOut || '',
                            booking.nights || '',
                            booking.roomRate || '',
                            booking.totalAmount || '',
                            booking.amountPaid || '',
                            booking.balance || '',
                            booking.bookingStatus || ''
                        ]);
                    }

                    this.downloadCSV('hotel-kurki-bookings.csv', rows);

                    this.setStatus('Bookings exported successfully (' + bookings.length + ').', 'success');

                } catch (error) {
                    console.error(error);

                    this.setStatus('Booking export failed: ' + this.getErrorMessage(error), 'error');
                }
            }

            downloadCSV(filename, rows) {
                const csv = rows
                    .map(row => row.map(value => this.escapeCSV(value)).join(','))
                    .join('\r\n');

                // BOM so Excel opens Arabic / Urdu names correctly
                const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');

                link.href = url;
                link.download = filename;

                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                URL.revokeObjectURL(url);
            }

            escapeCSV(value) {
                if (value === null || value === undefined) {
                    return '';
                }

                const text = String(value);

                if (text.includes(',') || text.includes('"') || text.includes('\n') || text.includes('\r')) {
                    return '"' + text.replace(/"/g, '""') + '"';
                }

                return text;
            }

            escapeHtml(value) {
                return String(value === null || value === undefined ? '' : value)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#039;');
            }

            getErrorMessage(error) {
                if (!error) {
                    return 'Unknown error';
                }

                if (typeof error === 'string') {
                    return error;
                }

                if (typeof error.getResponseHeader === 'function') {
                    const reason = error.getResponseHeader('X-Status-Reason');

                    if (reason) {
                        return reason;
                    }
                }

                if (error.responseJSON) {
                    if (error.responseJSON.message) {
                        return error.responseJSON.message;
                    }

                    if (error.responseJSON.error) {
                        return error.responseJSON.error;
                    }
                }

                if (error.message) {
                    return error.message;
                }

                if (error.statusText) {
                    return error.statusText;
                }

                try {
                    return JSON.stringify(error);
                } catch (e) {
                    return 'Unknown server error';
                }
            }
        };
    }
);