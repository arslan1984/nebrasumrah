/* ASK NEBRAS: floating assistant button + centred chat panel (answers and reports from the CRM data) */
(function () {
    var S = null, hist = [], busy = false, open = false, mode = 'help', tabs = [], tries = 0;

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
    function md(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(\?entryPoint=[A-Za-z]+(?:&amp;[A-Za-z]+=[A-Za-z0-9_-]+)*)/g, '<a href="$1" target="_blank" style="color:#0b2a5b;font-weight:800;text-decoration:underline">OPEN THE FULL REPORT</a>').replace(/\n/g, '<br>'); }
    /* ---- free how-to guide: only topics for menu items this user can see are offered (it follows the navbar and the user's rights) ---- */
    var G = [
        // [need (any of these appears in a visible menu link; [] = always), title, keywords, steps[]]
        [[], 'Move around the CRM (menu)', 'menu navbar navigate where find open page left side sections', ['The menu on the left lists every page you are allowed to use. Click a title to open its pages.', 'Pages you cannot see are not part of your role, so ask the admin if you need one.', 'The HOME page shows your dashboard cards.']],
        [[], 'Type dates and names the right way', 'date format day month year capital letters caps names text typing enter dd-mm-yyyy', ['Type dates as DAY-MONTH-YEAR, for example 28-10-2026. They show as 28 October 2026.', 'Text you type is turned into CAPITAL LETTERS automatically.', 'A field with a red mark is wrong or missing; the mark shows exactly where.']],
        [[], 'Search, sort and filter any list', 'search filter sort ascending descending column newest list table find order', ['Use the search box at the top of a list to find a record.', 'Click a column title to sort A to Z or Z to A. Newly created records show at the top.', 'Use the filter option on the column header to narrow the list.']],
        [[], 'Create, edit or delete a record', 'create add new edit change delete remove save record form', ['Click the Create / Add button at the top of the list, fill the form and click SAVE.', 'To change a record click its row, then EDIT, change it and SAVE.', 'To delete tick the row(s) in the list and use the Remove / Delete Selected action, then confirm.']],
        [['#WalkIn'], 'Make a walk-in booking (hotel direct check-in)', 'walk-in walkin walk in direct customer check in hv voucher hotel booking new guest', ['Open Bookings > Walk-in Booking and press your hotel at the top (a login tied to one hotel sees only that hotel).', 'Set the check-in and check-out dates, room type and meal. The page tells you at once whether a room is free.', 'Add the guests: scan each passport or type the name and passport number, then add phone, visa number and entry date.', 'Check the price, enter the cash or card amount received in SAR and press SAVE AND CHECK IN. You get an HV voucher number and the room.']],
        [['#WalkIn'], 'Scan a passport for a walk-in', 'scan passport ocr camera webcam upload photo mrz details auto fill', ['In Walk-in Booking press SCAN WITH CAMERA (PC webcam or phone camera) or UPLOAD PASSPORT PHOTO.', 'Show the bottom two lines of the passport (the lines with < signs) flat and in good light.', 'The name, passport number, nationality, date of birth, gender and expiry are filled in. Always check them before saving. A warning means a number may be misread.']],
        [['#WalkIn'], 'The hotel is full - move the walk-in guest', 'hotel full no space move other hotel alternate similar walk-in no room', ['When no room is free the page says HOTEL FULL and shows a button to move to the other hotel of your slot.', 'For a SIMILAR slot you can choose any other hotel of the same city.', 'The voucher records the reason: NO SPACE (HOTEL FULL).']],
        [['#WalkIn'], 'Walk-in price, discount and payment', 'walk-in price rate card special price discount approval payment cash card sar receipt pending', ['The price comes from the rate card. A special price or a discount needs the admin to approve it.', 'Until it is approved the voucher and receipt show PRICE PENDING APPROVAL.', 'Enter cash and/or card received in SAR. The receipt is on the voucher and in the accounts; press PRINT VOUCHER AND RECEIPT.']],
        [['#WalkIn'], 'Admin: give each login its hotel', 'admin assign login hotel slot walk-in staff makkah madinah alternate', ['Open Walk-in Booking as admin. The Logins and hotels card lists every login: choose the hotel slot for each one.', 'Under Hotels of each slot choose the main hotel and the alternate used when the main one is full.', 'Walk-in price requests wait in Control > Approvals.'], 'admin'],
        [[], 'Move or lock the dashboard cards', 'dashboard layout edit layout move resize cards lock unlock home', ['The dashboard is locked so cards cannot move by accident.', 'Press Ctrl + Alt + L to start editing the layout: drag cards to move or resize them.', 'Click "Editing layout - click to lock" when you are done.'], 'admin'],
        [[], 'Ask Nebras (this assistant)', 'ask nebras assistant ai robot questions report how it works free', ['HOW TO answers are free and built in: they only show pages you are allowed to use.', 'ASK uses AI on live CRM data (seats, bookings, transport) and only reads what your account may see.', 'Questions about how to use the CRM are answered free from the guide when possible, so AI is used only for data questions.']],
        [[], 'Admin: assistant settings and reports', 'admin assistant settings key provider model limit report download csv excel print ai cost tokens', ['Click the gear icon in the assistant header to set the AI service, key, model, daily limit per user and ON / OFF.', 'The REPORT tab builds a table you can download (CSV for Excel) or print.', 'Each user only gets answers from data their own account may read.'], 'admin'],

        [['CAirGroup', 'GroupImport'], 'Add a group (flight group)', 'add group new group flight group create pnr airline seats sector manage groups', ['Open Ticket Groups > Add Group.', 'Fill airline, PNR, sector, dates and total seats, then SAVE.', 'The group is listed under All Groups and starts as Unopened until seats are opened for sale.']],
        [['CAirGroup'], 'Open seats for sale (and what Unopened means)', 'open seats opened unopened sell open 5 out of 40 total seats status sold how to open', ['Ticket Groups > All Groups (or Unopened), find the group.', 'Use OPEN SEATS and enter how many of the total seats you want to sell now. The rest stay Unopened.', 'Opened = some seats are on sale. Unopened = none open. Sold = all seats are taken.', 'Seats reserved for Umrah are not counted as open for Manage Groups.']],
        [['CAirGroup/live', 'CAirGroup'], 'See live groups and seats left', 'live groups seats left pending booked available count groups leaving', ['Open Ticket Groups > Live Groups for current groups and their seats.', 'Columns show total, open for sale, reserved for Umrah, booked and pending seats.', 'Opened, Unopened and Previous/Sold give filtered lists.']],
        [['GroupImport'], 'Import groups from a sheet', 'import groups upload excel sheet csv supplier groups bulk', ['Open Ticket Groups > Import Groups.', 'Choose the supplier sheet. The import reads the original column titles and works out what each holds.', 'Check the preview and confirm the import.']],
        [['CHoldRule'], 'Hold rules (Manage Groups settings)', 'hold rule settings release hold time auto release groups settings', ['Open Ticket Groups > Settings.', 'Add or change the hold rules and SAVE.']],
        [['CGroupBooking'], 'Group bookings', 'group booking book seats agent group booking list', ['Open Ticket Groups > Group Bookings for the bookings made on groups.', 'Click a row to see or change it. Use Create to add a new booking.']],
        [['#CPackage ', 'CPackage/create', 'primaryFilter'], 'Add and open a package', 'add package create package opened unopened sold manage packages', ['Open Umrah Packages > Add Package, fill the details and SAVE.', 'The filters Opened, Unopened and Previous/Sold split the list. All Packages shows everything.', 'To delete packages tick them in All Packages and use Delete Selected.']],
        [['CPackage/umrah', 'CPackage/live'], 'Umrah Packages Sheet: reserve seats from Ticket Groups', 'umrah packages sheet reserve seats flight groups umrah package reserve pending manage groups open seats row', ['Open Umrah Packages > Umrah Packages Sheet.', 'In the flight group cards enter how many seats to reserve for Umrah and click RESERVE. The group appears as a row in the Flight Groups table.', 'The remaining seats stay pending for Ticket Groups.', 'No Umrah package is made until you set Open Seats on that row. Then SAVE the sheet.']],
        [['CPackageBooking'], 'Package bookings', 'package booking bookings umrah package booked list', ['Open Umrah Packages > Package Bookings for all bookings on packages.', 'Click a row to see it. Use Create for a new one.']],

        [['CHotelVoucher'], 'Create a travel voucher', 'create travel voucher new voucher hotel voucher tv number agent guests', ['Open Travel Vouchers > Travel Vouchers and click Create.', 'Choose the agent, hotel, dates and add the guests, then SAVE.', 'Open the voucher and use its print / slip option to give it to the guest.']],
        [['hotelVoucherReport'], 'Voucher Report', 'voucher report print list export', ['Open Travel Vouchers > Voucher Report, choose the dates and filters, and view or print the report.']],
        [['CHotelVoucher'], 'Voucher: "Hotel to book by hand"', 'book hotel by hand manual red card alert hotel to book by hand no rooms confirmation number voucher hotel not in kurki masarat', ['A voucher is marked BOOK THE HOTEL BY HAND when its hotel is not one of the hotels set up with rooms in Hotel Kurki. No room or confirmation number is given automatically.', 'Click the red "hotel(s) to book by hand" alert on Home, or open Travel Vouchers, use the filter Book hotel by hand, and open the voucher.', 'Book the room with the hotel yourself (phone, email or their own system).', 'On the hotel line of the voucher type the confirmation number the hotel gave and SAVE.', 'The voucher is already saved and can be posted. Only the hotel booking is manual.']],
        [['CHotelVoucher'], 'Voucher statuses and filters (Draft, Pending, Approved)', 'voucher status draft pending approved cancelled approval waiting approve filter unpaid travel soon created today', ['A voucher is Draft while it is being made, Pending when it waits for approval, Approved when the admin accepts it and Cancelled when it is stopped.', 'Open Travel Vouchers and use the filters: Draft, Pending, Approved, Cancelled, Book hotel by hand, Unpaid, Travel soon and Created today.', 'The Home alerts and cards open the same filters, so click a number to see exactly those vouchers.']],
        [['CHotelVoucher'], 'Vouchers not fully paid and balances', 'unpaid partially paid balance outstanding pkr sar collect money voucher payment due', ['Open Travel Vouchers and use the filter Unpaid to see vouchers that are unpaid or part paid.', 'Each voucher shows its balance. PKR and SAR are always kept separate and never added together.', 'Record money received in Payments. The balance and the Agent Ledger update by themselves.']],
        [['#CBooking '], 'Bookings: TV, walk-in (HV) and why a booking shows a voucher number', 'tv bookings hv walk-in bookings booking name voucher number ub bh booking number family head why shows voucher name', ['TV Bookings are hotel bookings made from travel vouchers. Walk-in (HV) Bookings are guests who booked directly at the hotel.', 'A booking made from a voucher is named with the voucher number (for example UB-107203). The CRM booking number is the BH number, and the family head is shown inside the booking.', 'TV Bookings Report and Walk-in (HV) Bookings Report under Bookings print each kind by dates.']],
        [['kurki'], 'Sharing rooms on the Kurki Board', 'sharing room share beds male sharing female sharing family gender whole room no sharing mixed label kind bed same gender cannot be used old room no longer exists', ['Each used room shows a label: MALE SHARING, FEMALE SHARING, FAMILY, GENDER SHARING or WHOLE ROOM. MIXED in red means different kinds are in one room, so check it.', 'Male Sharing and Female Sharing groups share the beds of a room, one bed per person, and only the same kind can share it. Family, Gender Sharing and No Sharing take the whole room.', 'Tap a room that cannot be used and a box tells you why: full, too few free beds, another kind inside, or blocked.', 'A waiting booking that says OLD ROOM NO LONGER EXISTS lost its room when the hotel rooms were replaced. Tap GIVE ROOM and choose a new room. Do the CHECKED IN guests first.']],
        [['stayReport', 'bookingReport', 'transportReport', 'flightReport', 'arrivalReport', 'hotelVoucherReport', 'hotelAccounts'], 'Where to find each report', 'reports report print export list where find voucher report booking report stay report check in report transport flight arrival accounts reports', ['Voucher Report: Travel Vouchers menu. Booking Report, TV and Walk-in reports: Bookings menu. Check-In / Check-Out Report: Hotels & Rooms.', 'Transport Report and Transport Movement: Transport menu. Flight Report and Arrival Intimation: Flights menu.', 'Accounts Reports: Accounts menu. Open a report, choose the dates and filters, then view or print.']],
        [['accountsEntry'], 'Office expenses and manual journal entries', 'office expense expenses manual journal entry debit credit dr cr correct mistake reverse accounts entry books', ['Open Accounts > Office Expenses & Journal.', 'Office expense: choose the expense account, the amount and where it was paid from, then SAVE. It debits the expense and credits cash or bank.', 'Manual journal: add lines with Debit and Credit. The two sides must be equal before it saves.', 'To correct a mistake post a reversing entry. Entries are never deleted, so the history stays clear.']],
        [['hotelAccounts', 'CJournal', 'CAgentLedger'], 'How a voucher reaches the agent ledger and the books', 'voucher agent ledger books accounting post gl profit how it works edit voucher difference payment balance', ['When a voucher is approved it posts to the books by itself: the agent owes the selling amount, and the sale and the cost are recorded.', 'If you change an approved voucher, only the difference is posted. Nothing is deleted.', 'Money received in Payments reduces the agent balance, and the Agent Ledger shows each agent balance in PKR and SAR separately.', 'To change something by hand use Office Expenses & Journal.']],
        [['numbering'], 'Numbering (next voucher and booking numbers)', 'numbering number series next number voucher number booking number restart reset tv hv bh', ['Open Control > Numbering to see the next number of each series (vouchers, bookings and so on).', 'RESTART starts a series again. Use it only after test data was cleared, because a number already used is never reused.'], 'admin'],
        [[], 'Home alerts and cards (red, amber, teal)', 'home alerts needs attention red amber teal cards hotel to book by hand voucher waiting approval transport not confirmed dashboard numbers', ['The alert strip on Home shows what needs attention today, for example hotels to book by hand, vouchers waiting approval and transport trips not confirmed.', 'Click an alert to open the list behind it. Click a row to open that record.', 'You only see cards that match your menu and role.']],
        [['CMofaEntry'], 'MOFA: import, groups, merge and assign', 'mofa import groups merge assign mutamers fix names register mutamer', ['MOFA Import: upload the MOFA sheet. The import reads its original column titles.', 'MOFA Groups: see the groups made from the import. Merge Groups joins groups together.', 'Assign Mutamers: put mutamers into their groups.', 'Fix Mutamer Names: correct spelling. MOFA Register lists every entry.']],
        [['#CBooking '], 'Hotel bookings', 'bookings hotel booking add create list status confirmed checked in', ['Open Bookings > Bookings to see hotel bookings.', 'Click a row to open or edit it. Use Create to add a booking.', 'Check-in and Check-out are listed under the same menu.']],
        [['checkInOut'], 'Check a guest in or out (office)', 'check in check out guest arrival departure office stay report', ['Open Bookings > Check-in (or Check-out).', 'Find the booking and confirm the check-in or check-out.', 'The Check-In / Check-Out Report under Hotels & Rooms lists them by day.']],
        [['bookingReport'], 'Booking Report', 'booking report print export bookings list dates', ['Open Bookings > Booking Report, choose dates and filters, then view or print.']],
        [['#CHotel ', '#CRoom '], 'Hotels and rooms', 'hotels rooms add hotel add room floors beds room type list', ['Open Hotels & Rooms > Hotels to add or edit a hotel.', 'Rooms lists every room with its floor, beds and status.']],
        [['kurki'], 'KSA Kurki Board', 'kurki board rooms give room move room switch hotel waiting colours green red', ['Open Hotels & Rooms > KSA Kurki Board and choose the hotel and day.', 'Green rooms are free, orange part used, red full, purple to clean, grey blocked.', 'Under bookings waiting tap GIVE ROOM, tap the room(s) and SAVE ROOMS.', 'Use MOVE / CHANGE ROOMS or SWITCH HOTEL on a stay to move guests.']],
        [['AvailabilityBoard'], 'Hotel Availability', 'hotel availability board free rooms vacancy dates', ['Open Hotels & Rooms > Hotel Availability to see free rooms by hotel and date.']],
        [['CGuest'], 'Guests', 'guests guest list find guest passport name', ['Open Hotels & Rooms > Guests to find or edit a guest.', 'Use the search box with the guest name.']],
        [['cleaning', 'CHousekeeping'], 'Cleaning', 'cleaning housekeeping clean rooms to clean cleaned page', ['Cleaning Page shows the rooms that need cleaning; mark each room cleaned when done.', 'Cleaning (list) holds the cleaning records.']],
        [['CRoomMove'], 'Room moves', 'room moves history changed hotel upgrade ksa moved rooms log', ['Open Hotels & Rooms > Room Moves to see every room move and hotel change, with who did it and why.']],
        [['CTravelAgent', 'CIata', 'CSupplier'], 'Agents, IATA codes and suppliers', 'agents travel agents iata supplier suppliers partners add agent', ['Agents & Partners holds Travel Agents, IATA Codes and Suppliers.', 'Click Create on the list to add one, or click a row to edit it.']],
        [['TransportBoard', 'CTransportTrip', 'CTransportRequest'], 'Transport board, trips and requests', 'transport board trips requests make trip vehicle driver route waiting groups', ['Transport Board shows groups waiting for a vehicle and the trips of the day.', 'Choose a vehicle and driver, route and time to make a trip.', 'Transport Requests and Transport Trips list them all.']],
        [['CVehicle', 'CDriver', 'CTransportVendor'], 'Vehicles, drivers and vendors', 'vehicles drivers vendors bus add driver add vehicle seats transport vendor', ['Vehicles, Drivers and Transport Vendors are under Transport. Click Create to add one, or a row to edit it.', 'Each vehicle needs its seat count so trips can be filled correctly.']],
        [['CTransportRoute', 'CTransportType', '#CTransport '], 'Routes and transport types', 'routes transport types transports route price type', ['Transport Routes and Transport Types are the lists staff pick from when making a trip. Add or edit them here.']],
        [['transportReport', 'transportMovement'], 'Transport reports and live movement', 'transport report movement live where is bus trips cost', ['Transport Report lists trips and costs for a period.', 'Transport Movement shows trips on the road right now.']],
        [['CFlight', 'CSector'], 'Airlines and sectors', 'airlines sectors flight airline sector add', ['Flights > Airlines and Sectors are the lists used by groups and packages. Add or edit them here.']],
        [['flightReport', 'arrivalReport'], 'Flight Report and Arrival Intimation', 'flight report arrival intimation arrivals flights print', ['Flight Report lists flights for a period.', 'Arrival Intimation prepares the arrival notice for the hotels.']],
        [['CRateCard', 'CServiceRate', 'CTransportRate'], 'Price lists', 'rate card service rates transport rates prices price list', ['Price Lists holds Rate Cards, Service Rates and Transport Rates.', 'Open one, click Create to add a price, or a row to change it.']],
        [['CPayment', 'CAgentLedger', 'CCharge'], 'Payments, ledger and charges', 'payments agent ledger charges receive payment balance outstanding', ['Payments: record money received. Charges: record what is charged.', 'Agent Ledger shows each agent\'s balance.']],
        [['CSupplierPayment', 'CJournal', 'CAccount', 'hotelAccounts'], 'Supplier payments, journal and accounts', 'supplier payments journal accounts reports accounting', ['Supplier Payments records payments to suppliers. Journal holds journal entries. Accounts is the chart of accounts.', 'Accounts Reports gives the accounting reports.']],
        [['MyTeam'], 'My Team', 'my team staff team members', ['Open Control > My Team to see your team and their work.']],
        [['StaffLogin'], 'Staff phone-app logins', 'staff login pwa phone app user password pages tabs create staff access ksa', ['Open Control > Staff and add a staff login.', 'Choose which app pages that person can use (IN / OUT, KURKI, CLEANING, TRANSPORT, VOUCHERS).', 'Give them the user name and password; they sign in on the phone app.']],
        [['CChangeRequest'], 'Approvals', 'approvals change request approve reject pending', ['Open Control > Approvals to see change requests waiting for you.', 'Open one and Approve or Reject it.']],
        [['CChangeLog'], 'Change Log', 'change log history who changed audit', ['Open Control > Change Log to see who changed what and when.']],
        [['#Import'], 'Import data from a sheet', 'import excel csv upload sheet data bulk', ['Open Control > Import, choose the record type and the file.', 'Check the column matching and run the import.']],
        [['entryPoint=packageReport'], 'Package Selling Report (seats sold per package)', 'package selling report packages sold available pax seats sold percent travel date umrah report pdf', ['Open Umrah Packages > Package Selling Report. It opens in a new tab.', 'Choose the dates (the packages that DEPART in those dates) or press LAST 7 DAYS, NEXT 7 DAYS, THIS MONTH, then Show.', 'Each row shows the package code, title, total pax, available, sold, travel date, From, To and Sold %. Sold means On Hold plus Confirmed.', 'Press PRINT, or DOWNLOAD PDF for the PDF copy.']],
        [['entryPoint=packageReport'], 'Daily Package Selling Report (bookings each day)', 'daily package selling report bookings made each day customer sector package summary pdf umrah report', ['Open Umrah Packages > Daily Package Selling Report. It opens in a new tab.', 'Choose the dates the bookings were MADE, or use TODAY or LAST 7 DAYS, then Show.', 'Every day lists its bookings (booking no, time, customer, package, travel date, pax, status) and three summaries: by sector, by package and by customer.', 'Times are in Pakistan time. Press PRINT or DOWNLOAD PDF.']],
        [['CPackage/live', 'CPackage/umrah'], 'Umrah Packages (Live): why a month or package is missing', 'live packages missing january december month not showing packages cards list seats', ['The Live screen shows every OPEN package, grouped by flight: one card per flight with all its hotel options.', 'All seats on a card are shared. When one hotel is booked, the seats left drop on every hotel row of that flight.', 'Use the date box, Sector, Airline and hotel filters to narrow the cards. Tick Show past to see past flights.', 'If a package is missing, ask the admin to check the Umrah Packages page: the packages may be unopened or past.']],
        [['CPackage/umrah'], 'Umrah Packages page: live API sync, source and the month table', 'api sync live api source sheet sync now auto automatic every minute next sync last sync month table packages seats sold seats left supplier', ['The live API is the supplier list of Umrah packages. When SOURCE says LIVE API, the CRM reads it by itself every minute and creates, updates or closes packages.', 'The bar shows AUTO SYNC IS ON, the last sync time (Pakistan time), a countdown to the next sync and what the last sync did.', 'SYNC NOW reads the API right away. SOURCE switches between the live API and the old sheet: with LIVE API the sheet prices are not used.', 'The month table counts each flight once: Packages is the number of flight cards, Total seats is their seats, Sold is what is booked and Seats left is the rest.'], 'admin'],
        [['CRateCard', 'CPackage/umrah'], 'Revise a rate card price or period', 'rate revision revise rate card price period change save time rates update live packages approval', ['Rates, hotel prices and fares can be changed only by the Super Admin; other staff send the change for approval.', 'After a price change is saved, the Umrah packages recalculate by themselves.', 'The alert bar can announce the change to agents and sub admins (see the alerts topic).']],
        [['AlertBar'], 'Alerts: send a notice to agents, sub admins and the website', 'alerts alert bar announce notice message agents sub admin website popup pop up scrolling bar show until speed waiting live paused ended marketing', ['Open Marketing > Alerts (admin only).', 'Type the message, choose who sees it (admin, sub admins, agents, website bar, website pop-up), the speed, and the date and time it ends (DD-MM-YYYY HH:MM, or use the calendar).', 'Press ADD ALERT. To change one, press its edit button, change it and press UPDATE ALERT.', 'Status shows LIVE, WAITING (not started), PAUSED or ENDED and updates by itself.', 'After a rate or period update a pop-up offers to announce it, so the change is not forgotten.'], 'admin'],
        [['AlertBar'], 'What agents and the website visitors see from an alert', 'alert bar agents see scrolling bar pop up website visitors close once hide', ['Agents and sub admins see a moving bar at the top of their CRM; they can close it and it stays closed until the alert changes.', 'The website shows the bar under the top edge (the site menu stays visible) and a one-time pop-up that waits until the site own pop-ups are closed.', 'Admin sees the same bar so it can be checked.'], 'admin'],
        [['entryPoint=groupReport', 'entryPoint='], 'Reports open in a new tab', 'report new tab opens window print theme', ['Every report in the menu opens in its own tab, so the page you were on stays open.', 'They all use the same colours and layout: dates at the top, totals in cards, the table below, Print and Download buttons.', 'Close the tab to come back.']],
        [['Admin'], 'Administration', 'administration admin settings users roles rebuild clear cache teams', ['Administration holds users, roles, settings, Rebuild and Clear Cache.', 'Give each agent a role so they only see the menu pages they need.'], 'admin'],
        [['Preferences'], 'My preferences and password', 'preferences password change language profile', ['Open your name menu > Preferences to change your password or settings.']]
    ];
    var GSTOP = ' what the how do does did can could should would will i me my we you your is are was am to a an of for in it on at and or get gets when why who which this that with from not no yes please want need help tell show make ';
    function gvisible() {
        var h = [], a = document.querySelectorAll('#navbar a[href]');
        Array.prototype.forEach.call(a, function (x) { h.push(x.getAttribute('href') || ''); });
        return h.join(' ');
    }
    function dashTitles() {
        var out = [];
        Array.prototype.forEach.call(document.querySelectorAll('.dashlet'), function (d) {
            var h = d.querySelector('.panel-title, .panel-heading'); if (!h) { return; }
            var lines = (h.innerText || '').split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^(refresh|options|✕ ?remove|remove)$/i.test(x); });
            var t = lines[lines.length - 1]; if (t && out.indexOf(t) < 0) { out.push(t); }
        });
        if (out.length) { try { sessionStorage.setItem('hkDash', JSON.stringify(out)); } catch (e) {} return out; }
        try { return JSON.parse(sessionStorage.getItem('hkDash') || '[]'); } catch (e) { return []; }
    }
    setInterval(dashTitles, 4000);
    var REG = [], DYN = {};
    function rid(t) { var i = REG.indexOf(t); if (i < 0) { REG.push(t); i = REG.length - 1; } return i; }
    function gtopics() {
        var v = gvisible(), isAdmin = !!(S && S.admin);
        var base = G.filter(function (t) { if (t[4] === 'admin' && !isAdmin) { return false; } return !t[0].length || t[0].some(function (n) { return v.indexOf(n) > -1; }); });
        /* the cards on THIS user's own dashboard */
        dashTitles().forEach(function (title) {
            if (!DYN[title]) { DYN[title] = [[], 'My dashboard card: ' + title, 'dashboard card home ' + String(title).toLowerCase() + ' view all refresh numbers', ['"' + title + '" is one of the cards on your Home dashboard. It shows live figures for your work.', 'Click a row or VIEW ALL on the card to open the full list.', 'The refresh icon on the card loads the latest figures.', 'You only see the cards that were given to your role.']]; }
            base.push(DYN[title]);
        });
        return base;
    }
    function gscore(t, q) {
        var w = String(q).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (x) { return x.length > 1 && GSTOP.indexOf(' ' + x + ' ') < 0; });
        if (!w.length) { return 0; }
        var title = t[1].toLowerCase(), hay = (title + ' ' + t[2]).toLowerCase(), s = 0;
        w.forEach(function (x) { if (title.indexOf(x) > -1) { s += 3; } else if (hay.indexOf(x) > -1) { s += 2; } else if (x.length > 3 && hay.indexOf(x.slice(0, -1)) > -1) { s += 1; } });
        return s;
    }
    function gsearch(q) { return gtopics().map(function (t) { return [gscore(t, q), t]; }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }); }
    /* the how-to guide (only what this person's menu allows) is sent with each AI question so the AI can explain screens too */
    function guideText() {
        try { return gtopics().map(function (x) { return x[1] + ': ' + x[3].join(' | '); }).join('\n').slice(0, 14000); } catch (e) { return ''; }
    }
    function gansHtml(t) { return '<b>' + esc(t[1]) + '</b><ol style="margin:6px 0 0;padding-left:18px">' + t[3].map(function (s) { return '<li style="margin:0 0 4px">' + esc(s) + '</li>'; }).join('') + '</ol>'; }
    /* the data questions offered in ASK depend on what the user can open */
    function dataHints(report) {
        var v = gvisible(), has = function (n) { return v.indexOf(n) > -1; }, h = [];
        if (report) {
            if (has('CAirGroup')) { h.push('Seats report for all groups leaving in the next 30 days', 'Pending seats by airline', 'Groups with 0 seats open for sale'); }
            if (has('entryPoint=packageReport')) { h.push('Package selling report for the next 7 days', 'Daily package selling report for the last 7 days'); }
            if (has('CPackage')) { h.push('Reserved for Umrah by sector'); }
            if (has('CBooking')) { h.push('Bookings by hotel for this month'); }
            if (has('CTransportTrip') || has('TransportBoard')) { h.push('Transport trips this week with cost'); }
            if (has('CPayment') || has('CAgentLedger')) { h.push('Agent balances outstanding'); }
        } else {
            if (has('CAirGroup')) { h.push('Which groups leave this week?', 'How many seats are pending on LHE-JED?', 'Which groups have seats reserved for Umrah?'); }
            if (has('CBooking')) { h.push('How many bookings check in today?'); }
            if (has('CTransportTrip') || has('TransportBoard')) { h.push('Which transport trips are on the road now?'); }
            if (has('CPackage')) { h.push('How many packages are opened?'); }
            if (has('CPayment') || has('CAgentLedger')) { h.push('Which agents have an outstanding balance?'); }
        }
        return h.slice(0, 8);
    }

    function csv(t) {
        var q = function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; };
        return '﻿' + [t.columns].concat(t.rows).map(function (r) { return r.map(q).join(','); }).join('\r\n');
    }
    function tableHtml(t, i) {
        var h = '<div class="ak-t"><div class="ak-th"><b>' + esc(t.title) + '</b>' + (S.admin ? '<span><a data-dl="' + i + '">DOWNLOAD EXCEL (CSV)</a><a data-pr="' + i + '">PRINT / PDF</a></span>' : '') + '</div><div class="ak-ts"><table><tr>' + t.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>';
        t.rows.forEach(function (r) { h += '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; });
        return h + '</table></div></div>';
    }

    function css() {
        if (document.getElementById('ak-css')) { return; }
        var s = document.createElement('style'); s.id = 'ak-css';
        s.textContent = '#ak-fab{position:fixed;right:14px;bottom:22px;z-index:1040;width:50px;height:62px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;cursor:pointer;display:block;overflow:visible;transform-origin:50% 100%;transition:transform .2s}#ak-fab:hover{transform:scale(1.07)}#ak-fab svg{width:50px;height:62px;display:block;overflow:visible;filter:drop-shadow(0 6px 9px rgba(11,42,91,.45));animation:ak-bob 3s ease-in-out infinite}#ak-fab .wv{transform-box:fill-box;transform-origin:50% 90%;animation:ak-wave 1.6s ease-in-out infinite}@keyframes ak-wave{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(14deg)}}#ak-fab:after{content:attr(data-tip);position:absolute;right:52px;top:45%;transform:translateY(-50%);white-space:nowrap;background:#0b2a5b;color:#f3d98b;font-weight:800;font-size:12px;letter-spacing:.06em;padding:6px 12px;border-radius:20px;opacity:0;pointer-events:none;transition:opacity .2s}#ak-fab:hover:after{opacity:1}@keyframes ak-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}@keyframes ak-blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}#ak-fab .ey{transform-origin:center;transform-box:fill-box;animation:ak-blink 4s infinite}@media(max-width:768px){#ak-fab{right:6px;bottom:64px;width:42px;height:52px}#ak-fab svg{width:42px;height:52px}}' +
            '#ak-ov,#ak-box,#ak-log,.ak-ts,.ak-set{overscroll-behavior:contain}html.ak-lock,html.ak-lock body{overflow:hidden!important}#ak-ov{position:fixed;right:22px;bottom:100px;z-index:1050;animation:ak-pop .28s cubic-bezier(.2,.9,.3,1.2);transform-origin:bottom right}#ak-ov.big{inset:0;right:0;bottom:0;background:rgba(7,26,59,.6);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(3px);transform-origin:center}@keyframes ak-pop{from{opacity:0;transform:translateY(18px) scale(.92)}to{opacity:1;transform:none}}' +
            '#ak-box{width:410px;height:min(590px,calc(100vh - 130px));border-radius:22px;display:flex;flex-direction:column;overflow:hidden;color:#0b2a5b;background:#fff;box-shadow:0 0 0 2px #d9a02f,0 0 34px rgba(217,160,47,.45),0 24px 60px rgba(7,26,59,.55)}#ak-ov.big #ak-box{width:min(940px,94vw);height:min(740px,90vh)}@media(max-width:768px){#ak-ov{right:8px;left:8px;bottom:84px}#ak-box{width:auto}}' +
            '.ak-h{position:relative;background:linear-gradient(135deg,#071a3b,#16438c 60%,#2a63c2);color:#f3d98b;padding:14px 14px 14px 16px;display:flex;align-items:center;gap:11px}.ak-h:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,#d9a02f,#f3d98b,#d9a02f)}' +
            '.ak-av{overflow:hidden;width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#dbe7ff);border:2px solid #d9a02f;display:flex;align-items:center;justify-content:center;flex:none}.ak-av svg{width:34px;height:34px;margin-top:3px}.ak-ttl{flex:1;line-height:1.15}.ak-ttl b{display:block;font-size:17px;letter-spacing:.08em}.ak-ttl small{color:#cfe0f7;font-size:11px;letter-spacing:.04em}.ak-ttl small:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#3ddc84;margin-right:6px;box-shadow:0 0 8px #3ddc84}' +
            '.ak-h a{color:#fff;cursor:pointer;font-weight:800;background:rgba(255,255,255,.15);border-radius:20px;padding:5px 11px;font-size:11px;letter-spacing:.05em;transition:background .2s}.ak-h a:hover{background:rgba(255,255,255,.3)}.ak-h a.ic{width:30px;height:30px;padding:0;display:flex;align-items:center;justify-content:center;font-size:15px;border-radius:50%}' +
            '.ak-tabs{display:flex;gap:6px;padding:10px 14px 0;background:#f4f8ff}.ak-tabs a{cursor:pointer;padding:6px 16px;border-radius:20px;font-weight:800;font-size:11px;letter-spacing:.06em;background:#e3ebfa;color:#0b2a5b;transition:all .2s}.ak-tabs a.on{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;box-shadow:0 4px 12px rgba(11,42,91,.3)}' +
            '#ak-log{flex:1;overflow:auto;padding:12px 14px;background:radial-gradient(circle at 100% 0,#e8f0ff,#f4f8ff 55%);font-size:13.5px;line-height:1.5}.ak-r{display:flex;gap:8px;margin:0 0 11px;align-items:flex-end;animation:ak-in .25s ease}.ak-r.u{justify-content:flex-end}@keyframes ak-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
            '.ak-r .ak-av{width:28px;height:28px;border-width:1.5px}.ak-r .ak-av svg{width:23px;height:23px;margin-top:2px}.ak-m{max-width:86%;padding:9px 13px;border-radius:16px;box-shadow:0 2px 8px rgba(11,42,91,.08)}.ak-u{background:linear-gradient(135deg,#0b2a5b,#1d57b3);color:#fff;border-bottom-right-radius:4px}.ak-a{background:#fff;border:1px solid #dbe4f3;border-bottom-left-radius:4px;min-width:0}' +
            '.ak-hint{color:#4a6285;font-size:12.5px;text-align:center;padding:6px 4px}.ak-hint .big{font-size:34px}.ak-hint b{display:block;font-size:15px;margin:2px 0 4px;color:#0b2a5b;letter-spacing:.04em}.ak-hint span{display:inline-block;margin:5px 4px 0;padding:6px 12px;border-radius:20px;background:#fff;border:1.5px solid #d9b25f;cursor:pointer;color:#0b2a5b;font-weight:700;font-size:11.5px;transition:all .2s}.ak-hint span:hover{background:#fff3cd;transform:translateY(-2px);box-shadow:0 5px 12px rgba(217,160,47,.35)}' +
            '.ak-dots{display:inline-flex;gap:4px;padding:4px 2px}.ak-dots i{width:7px;height:7px;border-radius:50%;background:#d9a02f;animation:ak-dot 1s infinite}.ak-dots i:nth-child(2){animation-delay:.15s}.ak-dots i:nth-child(3){animation-delay:.3s}@keyframes ak-dot{0%,80%,100%{transform:scale(.6);opacity:.5}40%{transform:scale(1.15);opacity:1}}' +
            '.ak-in{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e1e8f5;background:#fff}.ak-in input{flex:1;min-width:0;border:2px solid #d6e0f2;border-radius:24px;padding:9px 16px;font-size:13px;text-transform:uppercase;outline:0;transition:border .2s,box-shadow .2s}.ak-in input:focus{border-color:#d9a02f;box-shadow:0 0 0 4px rgba(217,160,47,.2)}.ak-in button{border:0;border-radius:24px;padding:0 18px;font-weight:800;font-size:12px;background:linear-gradient(135deg,#d9a02f,#f3d98b);color:#0b2a5b;cursor:pointer;letter-spacing:.06em;box-shadow:0 4px 12px rgba(217,160,47,.4)}.ak-in button:disabled{opacity:.5}' +
            '.ak-t{margin:8px 0 2px;border:1px solid #dbe4f3;border-radius:12px;overflow:hidden;background:#fff}.ak-th{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-size:12px;flex-wrap:wrap}.ak-th span a{margin-left:10px;color:#fff;cursor:pointer;text-decoration:underline;font-size:10px;font-weight:700}.ak-ts{max-height:300px;overflow:auto}.ak-t table{width:100%;border-collapse:collapse;font-size:11.5px}.ak-t th{position:sticky;top:0;background:#e8eefb;color:#0b2a5b;padding:6px 7px;text-align:left;white-space:nowrap}.ak-t td{padding:5px 7px;border-top:1px solid #edf1f8;text-transform:uppercase;white-space:nowrap}.ak-t tr:last-child td{font-weight:800;background:#fffaf0}' +
            '.ak-set{padding:16px 20px;overflow:auto;flex:1;background:#f4f8ff}.ak-set label{display:block;font-weight:800;font-size:11px;letter-spacing:.05em;margin:12px 0 4px}.ak-set input,.ak-set select{width:100%;padding:9px 11px;border:2px solid #cfd9e8;border-radius:10px;font-size:13px}.ak-set .row{display:flex;gap:10px}.ak-set .row>div{flex:1}.ak-btn{border:0;border-radius:20px;padding:9px 20px;font-weight:800;font-size:12px;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer;margin:14px 8px 0 0;letter-spacing:.05em}.ak-btn.g{background:#fff;color:#0b2a5b;border:2px solid #0b2a5b}.ak-note{color:#5f7391;font-size:12px;margin-top:8px}.ak-ok{color:#14753f;font-weight:700;font-size:12px}.ak-bad{color:#b42323;font-weight:700;font-size:12px}';
        s.textContent += '.ak-hs{padding:10px 14px 4px;background:#f4f8ff}.ak-hs input{width:100%;padding:9px 14px;border:2px solid #d6e0f2;border-radius:24px;font-size:13px;outline:0;text-transform:uppercase}.ak-hs input:focus{border-color:#d9a02f}.ak-hs small{display:block;margin:6px 4px 0;font-size:10px;font-weight:800;letter-spacing:.06em;color:#6b82a6}' +
            '.ak-hl{flex:1;overflow:auto;overscroll-behavior:contain;padding:8px 14px 14px;background:#f4f8ff}.ak-tp{display:block;cursor:pointer;margin:0 0 7px;padding:10px 12px;background:#fff;border:1px solid #dbe4f3;border-left:4px solid #0b2a5b;border-radius:10px;color:#0b2a5b;font-weight:700;font-size:12.5px}.ak-tp:hover{background:#fff8e6;border-left-color:#d9a02f}' +
            '.ak-ans{background:#fff;border:1px solid #dbe4f3;border-top:4px solid #d9a02f;border-radius:10px;padding:12px 14px;color:#1c2b40;font-size:12.5px;line-height:1.5}.ak-ans b{color:#0b2a5b;font-size:13.5px}.ak-bk{display:inline-block;cursor:pointer;margin:0 0 8px;padding:6px 12px;border:2px solid #0b2a5b;border-radius:20px;color:#0b2a5b;font-weight:800;font-size:11px}' +
            '.ak-bs{font-size:10.5px;font-weight:800;letter-spacing:.07em;color:#6b82a6;margin:4px 2px 7px}.ak-no{color:#6b82a6;font-size:12px;padding:12px 4px}.ak-free{margin-top:8px;font-size:10px;font-weight:800;letter-spacing:.06em;color:#14753f}';
        document.head.appendChild(s);
    }

    function fab() {
        css();
        if (document.getElementById('ak-fab')) { return; }
        var b = document.createElement('button'); b.id = 'ak-fab'; b.title = 'Ask Nebras'; b.setAttribute('aria-label', 'Ask Nebras'); b.setAttribute('data-tip', 'ASK NEBRAS');
        b.innerHTML = '<svg viewBox="0 0 80 100" fill="none"><g transform="rotate(-150 68 64)"><g class="wv"><rect x="62" y="52" width="12" height="30" rx="6" fill="#fff" stroke="#c7d5ec" stroke-width="1.3"/><circle cx="68" cy="52" r="6.5" fill="#d9a02f"/></g></g><rect x="5" y="62" width="12" height="32" rx="6" fill="#fff" stroke="#c7d5ec" stroke-width="1.3" transform="rotate(10 11 64)"/><rect x="15" y="54" width="50" height="52" rx="22" fill="#fff" stroke="#c7d5ec" stroke-width="1.5"/><path d="M17 80c6 5 40 5 46 0v8c-6 5-40 5-46 0z" fill="#dbe5f5"/><circle cx="40" cy="74" r="8.5" fill="#0b2a5b" stroke="#d9a02f" stroke-width="2.2"/><circle cx="40" cy="74" r="3.2" fill="#f3d98b"/><rect x="33" y="48" width="14" height="8" rx="3" fill="#c7d5ec"/><circle cx="8.5" cy="27" r="5.5" fill="#d9a02f"/><circle cx="71.5" cy="27" r="5.5" fill="#d9a02f"/><rect x="11" y="3" width="58" height="48" rx="22" fill="#fff" stroke="#c7d5ec" stroke-width="1.6"/><path d="M14 38c3 9 10 12 26 12s23-3 26-12c-3 6-10 8-26 8s-23-2-26-8z" fill="#dbe5f5"/><ellipse cx="27" cy="7.5" rx="11" ry="2.8" fill="#fff"/><rect x="18" y="10" width="44" height="33" rx="15" fill="#0b1f44" stroke="#1d57b3" stroke-width="1.4"/><ellipse class="ey" cx="31" cy="25" rx="4.1" ry="5.5" fill="#9fe0ff"/><ellipse class="ey" cx="49" cy="25" rx="4.1" ry="5.5" fill="#9fe0ff"/><circle cx="32.4" cy="23" r="1.5" fill="#fff"/><circle cx="50.4" cy="23" r="1.5" fill="#fff"/><path d="M34 34.5c3.6 2.8 8.4 2.8 12 0" stroke="#f3d98b" stroke-width="2.3" stroke-linecap="round"/></svg>';
        b.onclick = function () { (function go(n) { if (S) { show(); } else if (n < 20) { setTimeout(function () { go(n + 1); }, 250); } })(0); }; document.body.appendChild(b);
    }

    function show() {
        if (open) { return; }
        open = true;
        var o = document.createElement('div'); o.id = 'ak-ov';
        o.innerHTML = '<div id="ak-box"></div>';
        o.addEventListener('mousedown', function (ev) { if (ev.target === o && o.classList.contains('big')) { hide(); } });
        document.body.appendChild(o);
        /* scrolling over the chat must never move the page behind it */
        var guard = function (ev) {
            var el = ev.target, dy = ev.deltaY || 0;
            while (el && el !== o) {
                if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
                    if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) || ev.type === 'touchmove') { return; }
                }
                el = el.parentNode;
            }
            ev.preventDefault();
        };
        o.addEventListener('wheel', guard, {passive: false});
        o.addEventListener('touchmove', function (ev) { if (ev.target === o) { ev.preventDefault(); } }, {passive: false});
        view('chat');
    }
    function hide() { var o = document.getElementById('ak-ov'); if (o) { o.remove(); } open = false; document.documentElement.classList.remove('ak-lock'); }

    var ROBOT = '<svg viewBox="0 0 64 64" fill="none"><rect x="13" y="45" width="38" height="26" rx="13" fill="#fff"/><path d="M15 56c4 3 30 3 34 0v-3c-4 3-30 3-34 0z" fill="#c7d5ec"/><circle cx="32" cy="57" r="6" fill="#0b2a5b" stroke="#d9a02f" stroke-width="2"/><circle cx="32" cy="57" r="2.2" fill="#f3d98b"/><circle cx="7.5" cy="27" r="4.5" fill="#d9a02f"/><circle cx="56.5" cy="27" r="4.5" fill="#d9a02f"/><rect x="9" y="9" width="46" height="37" rx="18" fill="#fff" stroke="#c7d5ec" stroke-width="1.5"/><path d="M12 36c2 7 8 9 20 9s18-2 20-9c-2 4-8 6-20 6s-18-2-20-6z" fill="#dbe5f5"/><ellipse cx="22" cy="13.5" rx="9" ry="2.6" fill="#fff" opacity=".9"/><rect x="15" y="15" width="34" height="25" rx="12" fill="#0b1f44"/><rect x="15" y="15" width="34" height="25" rx="12" stroke="#1d57b3" stroke-width="1.2"/><ellipse class="ey" cx="25" cy="26.5" rx="3.3" ry="4.4" fill="#9fe0ff"/><ellipse class="ey" cx="39" cy="26.5" rx="3.3" ry="4.4" fill="#9fe0ff"/><circle cx="26.2" cy="25" r="1.2" fill="#fff"/><circle cx="40.2" cy="25" r="1.2" fill="#fff"/><path d="M27.5 33.5c2.6 2 6.4 2 9 0" stroke="#f3d98b" stroke-width="2" stroke-linecap="round"/></svg>';
    function head(title, extra) { return '<div class="ak-h"><span class="ak-av">' + ROBOT + '</span><span class="ak-ttl"><b>' + title + '</b><small>YOUR CRM ASSISTANT</small></span>' + (extra || '') + '<a class="ic" id="ak-ex" title="Bigger / smaller">&#10530;</a><a class="ic" id="ak-x" title="Close">&#10005;</a></div>'; }

    function view(v) {
        var b = document.getElementById('ak-box'); if (!b) { return; }
        if (v === 'set') { return settingsView(b); }
        if (v === 'err') { return errView(b); }
        if (mode === 'report' && !(S.admin && S.configured)) { mode = 'help'; }
        if (mode === 'ask' && !S.configured) { mode = 'help'; }
        var tabsH = '<div class="ak-tabs"><a data-m="help" class="' + (mode === 'help' ? 'on' : '') + '">HOW TO</a>' + (S.configured ? '<a data-m="ask" class="' + (mode === 'ask' ? 'on' : '') + '">ASK</a>' : '') + (S.admin && S.configured ? '<a data-m="report" class="' + (mode === 'report' ? 'on' : '') + '">REPORT</a>' : '') + '</div>';
        if (mode === 'help') { return helpView(b, tabsH); }
        var hints = dataHints(mode === 'report');
        b.innerHTML = head('ASK NEBRAS', S.admin ? '<a class="ic" id="ak-g" title="Settings">&#9881;</a>' : '') + tabsH +
            '<div id="ak-log"></div><div class="ak-in"><input id="ak-q" autocomplete="off" placeholder="' + (mode === 'report' ? 'WHAT REPORT DO YOU NEED?' : 'ASK ABOUT YOUR GROUPS, SEATS, BOOKINGS...') + '"><button id="ak-s">SEND</button></div>';
        var log = document.getElementById('ak-log');
        if (!hist.length || !hist.some(function (m) { return m.mode === mode; })) {
            log.innerHTML = '<div class="ak-hint"><div class="ak-av" style="width:62px;height:62px;margin:6px auto 4px">' + ROBOT.replace('<svg ','<svg style="width:42px;height:42px" ') + '</div><b>HI, HOW CAN I HELP?</b>' + (mode === 'report' ? 'Describe the report you want and I will build a table you can download.' : 'Ask about your live data. Questions about how to use the CRM are answered free.') + '<br>' + hints.map(function (h) { return '<span>' + esc(h) + '</span>'; }).join('') + '</div>';
        }
        hist.forEach(function (m) { if (m.mode === mode) { addMsg(m); } });
        wireCommon(b);
        Array.prototype.forEach.call(b.querySelectorAll('.ak-hint span'), function (s) { s.onclick = function () { document.getElementById('ak-q').value = s.textContent; send(); }; });
        document.getElementById('ak-s').onclick = send;
        var q = document.getElementById('ak-q'); q.onkeydown = function (ev) { if (ev.key === 'Enter') { send(); } }; q.focus();
    }
    function wireCommon(b) {
        document.getElementById('ak-x').onclick = hide; document.getElementById('ak-ex').onclick = function () { var ov = document.getElementById('ak-ov'); ov.classList.toggle('big'); document.documentElement.classList.toggle('ak-lock', ov.classList.contains('big')); };
        var g = document.getElementById('ak-g'); if (g) { g.onclick = function () { view('set'); }; }
        Array.prototype.forEach.call(b.querySelectorAll('.ak-tabs a'), function (a) { a.onclick = function () { mode = a.getAttribute('data-m'); view('chat'); }; });
    }
    function helpView(b, tabsH) {
        b.innerHTML = head('NEBRAS HELP', S.admin ? '<a class="ic" id="ak-g" title="Settings">&#9881;</a>' : '') + tabsH +
            '<div class="ak-hs"><input id="ak-hq" type="search" autocomplete="off" placeholder="WHAT DO YOU NEED HELP WITH?"><small>FREE - ONLY SHOWS WHAT YOUR MENU ALLOWS</small></div><div id="ak-hl" class="ak-hl"></div>';
        wireCommon(b);
        var list = document.getElementById('ak-hl'), q = document.getElementById('ak-hq'), all = gtopics();
        function rows(arr) { return arr.map(function (t) { return '<a class="ak-tp" data-i="' + rid(t) + '">' + esc(t[1]) + '</a>'; }).join(''); }
        function wire() { Array.prototype.forEach.call(list.querySelectorAll('[data-i]'), function (x) { x.onclick = function () { answer(REG[+x.getAttribute('data-i')]); }; }); }
        function answer(t) { list.innerHTML = '<a class="ak-bk" id="ak-bk2">&#8249; ALL TOPICS</a><div class="ak-ans">' + gansHtml(t) + '</div>'; document.getElementById('ak-bk2').onclick = function () { q.value = ''; topics(); }; list.scrollTop = 0; }
        function topics() { list.innerHTML = '<div class="ak-bs">ALL TOPICS (' + all.length + ')</div>' + rows(all); wire(); list.scrollTop = 0; }
        q.oninput = function () {
            var v = q.value.trim(); if (!v) { topics(); return; }
            var r = gsearch(v).map(function (x) { return x[1]; });
            list.innerHTML = r.length ? '<div class="ak-bs">BEST MATCHES</div>' + rows(r.slice(0, 8)) : '<div class="ak-no">NOTHING FOUND FOR YOUR MENU. TRY OTHER WORDS' + (S.configured ? ', OR USE THE ASK TAB FOR LIVE DATA.' : '.') + '</div><div class="ak-bs">ALL TOPICS</div>' + rows(all);
            wire();
        };
        topics(); q.focus();
    }

    function addMsg(m) {
        var log = document.getElementById('ak-log'); if (!log) { return; }
        var h = m.role === 'user' ? '<div class="ak-r u"><div class="ak-m ak-u">' + esc(m.text) + '</div></div>' : '<div class="ak-r"><span class="ak-av">' + ROBOT + '</span><div class="ak-m ak-a">' + (m.html || md(m.text || '')) + (m.tables || []).map(function (t) { tabs.push(t); return tableHtml(t, tabs.length - 1); }).join('') + '</div></div>';
        log.insertAdjacentHTML('beforeend', h); log.scrollTop = log.scrollHeight;
    }

    function send() {
        var q = document.getElementById('ak-q'), t = q.value.trim();
        if (!t || busy) { return; }
        q.value = ''; var hint = document.querySelector('.ak-hint'); if (hint) { hint.remove(); }
        var m = {role: 'user', text: t, mode: mode}; hist.push(m); addMsg(m);
        /* how-to questions are answered free from the guide; AI is kept for live data */
        if (mode === 'ask' && /\b(how|where|what is|steps?|guide|help|kaise|can i|cannot|can't|not able)\b/i.test(t)) {
            var gm = gsearch(t);
            if (gm.length && gm[0][0] >= 5) { var ga = {role: 'assistant', text: '', html: gansHtml(gm[0][1]) + '<div class="ak-free">FREE ANSWER FROM THE GUIDE</div>', mode: mode}; hist.push(ga); addMsg(ga); return; }
        }
        busy = true; var s = document.getElementById('ak-s'); s.disabled = true; s.textContent = '...';
        var wait = document.createElement('div'); wait.className = 'ak-r'; wait.id = 'ak-w'; wait.innerHTML = '<span class="ak-av">' + ROBOT + '</span><div class="ak-m ak-a"><span class="ak-dots"><i></i><i></i><i></i></span></div>'; document.getElementById('ak-log').appendChild(wait);
        var msgs = hist.filter(function (x) { return x.mode === mode; }).map(function (x) { return {role: x.role, text: x.text}; });
        Espo.Ajax.postRequest('AiAssistant/action/ask', {messages: msgs, report: mode === 'report', guide: mode === 'report' ? '' : guideText()}).then(function (r) {
            done(); var a = {role: 'assistant', text: r.answer || (r.tables && r.tables.length ? '' : 'No answer.'), tables: r.tables || [], mode: mode}; hist.push(a); addMsg(a); S.used = (S.used || 0) + 1;
        }, function (x) {
            done(); var m = ''; try { m = x.getResponseHeader('X-Status-Reason'); } catch (e) {} if (x) { x.errorIsHandled = true; }
            addMsg({role: 'assistant', text: m || 'Something went wrong. Please try again.'});
        });
    }
    function done() { busy = false; var w = document.getElementById('ak-w'); if (w) { w.remove(); } var s = document.getElementById('ak-s'); if (s) { s.disabled = false; s.textContent = 'SEND'; } }

    function settingsView(b) {
        b.innerHTML = head('ASSISTANT SETTINGS', '<a id="ak-bk">&#8249; BACK</a>') +
            '<div class="ak-set"><div class="row"><div><label>AI SERVICE</label><select id="ak-p"><option value="anthropic">CLAUDE (PAID, BEST)</option><option value="gemini">GOOGLE GEMINI (FREE TIER)</option></select></div><div><label>MODEL</label><input id="ak-md"></div></div>' +
            '<label>API KEY</label><input id="ak-k" type="password" autocomplete="new-password" placeholder="' + (S.keyMasked ? 'SAVED: ' + esc(S.keyMasked) + ' (LEAVE EMPTY TO KEEP)' : 'PASTE THE KEY HERE') + '" style="text-transform:none">' +
            '<div class="row"><div><label>QUESTIONS PER USER PER DAY</label><input id="ak-l" type="number" min="1" max="1000"></div><div><label>STATUS</label><select id="ak-e"><option value="1">ON</option><option value="0">OFF</option></select></div></div>' +
            '<button class="ak-btn" id="ak-sv">SAVE</button><button class="ak-btn g" id="ak-ts">TEST THE KEY</button><span id="ak-r"></span>' +
            '<div class="ak-note">The key is stored on your server only and is never shown again. Today: ' + (S.today ? S.today.n + ' questions, ' + S.today.in + ' tokens in, ' + S.today.out + ' tokens out.' : '0 questions.') + ' The assistant only reads data the user is allowed to see, and passport, phone and e-mail details are never sent.</div></div>';
        document.getElementById('ak-p').value = S.provider || 'anthropic'; document.getElementById('ak-md').value = S.model || ''; document.getElementById('ak-l').value = S.dailyLimit || 60; document.getElementById('ak-e').value = S.enabled ? '1' : '0';
        document.getElementById('ak-x').onclick = hide; document.getElementById('ak-ex').onclick = function () { var ov = document.getElementById('ak-ov'); ov.classList.toggle('big'); document.documentElement.classList.toggle('ak-lock', ov.classList.contains('big')); }; document.getElementById('ak-bk').onclick = function () { view('chat'); };
        document.getElementById('ak-p').onchange = function () { document.getElementById('ak-md').value = this.value === 'gemini' ? 'gemini-3.5-flash-lite' : 'claude-haiku-5-5'; };
        var r = document.getElementById('ak-r');
        function body() { return {provider: document.getElementById('ak-p').value, model: document.getElementById('ak-md').value, apiKey: document.getElementById('ak-k').value, dailyLimit: +document.getElementById('ak-l').value || 60, enabled: document.getElementById('ak-e').value === '1'}; }
        function save() { return Espo.Ajax.postRequest('AiAssistant/action/settings', body()).then(function (s) { S = s; document.getElementById('ak-k').value = ''; r.className = 'ak-ok'; r.textContent = 'SAVED'; return s; }); }
        function err(x) { var m = ''; try { m = x.getResponseHeader('X-Status-Reason'); } catch (e) {} if (x) { x.errorIsHandled = true; } r.className = 'ak-bad'; r.textContent = m || 'FAILED'; }
        document.getElementById('ak-sv').onclick = function () { save().then(null, err); };
        document.getElementById('ak-ts').onclick = function () { r.className = ''; r.textContent = 'TESTING...'; save().then(function () { return Espo.Ajax.postRequest('AiAssistant/action/test', {}); }).then(function (t) { r.className = 'ak-ok'; r.textContent = 'WORKS: ' + String(t.reply || '').slice(0, 40); }, err); };
    }

    /* ---- ERROR HELP: when a red "Attention" pop-up appears the assistant opens by itself and explains it for this person's role.
       Answers are built in (free, no AI cost). Only what the person's own menu allows is suggested. ---- */
    function myRole() {
        if (S && S.admin) { return 'admin'; }
        var v = gvisible();
        if (/\/portal(\/|$)/.test(location.pathname)) { return 'agent'; }
        /* Pakistan staff make vouchers; KSA staff only use the room boards - check vouchers first, because both see the Kurki board */
        if (/CPayment|CAgentLedger|CAirGroup|CHotelVoucher|CTransportTrip|TransportBoard/.test(v)) { return 'pk'; }
        if (/kurki|checkInOut|cleaning|CRoomMove/.test(v)) { return 'ksa'; }
        return 'agent';
    }
    var ROLE_NAME = {agent: 'AGENT', pk: 'PAKISTAN STAFF', ksa: 'KSA STAFF', admin: 'ADMIN'};
    var ERR = [
        [/already booked|already (taken|assigned)|room .* is booked/i, 'The room you chose is already taken for those dates.', {
            agent: ['Go back to the voucher and choose another room type or different dates.', 'If you need that exact room, send the voucher or booking number to Nebras and ask them to check it.'],
            pk: ['Open the voucher and use Auto-assign room: it picks a free room by itself.', 'If the guest must stay in that room, open the booking named in the message and check if it can be moved or cancelled.'],
            ksa: ['Open the KSA Kurki Board, choose the hotel and day, and pick a green (free) room of the same type.', 'If no room is free, tell Pakistan staff so the arrival can be moved.'],
            admin: ['Open the booking named in the message and check its dates and sharing type. The check only allows same-gender sharing rooms that still have beds.', 'If it is an old or cancelled booking, cancel it and try again.', 'A portal-imported voucher retries by itself on the next import.']}],
        [/sharing type/i, 'A sharing type was asked for here, but it is now chosen when the hotel voucher is made.', {
            agent: ['Press the button again. If the same message shows, send the booking number to Nebras.'],
            pk: ['Press the button again. If it still shows, tell the admin: the booking check may not have been updated.'],
            ksa: ['This is a booking-form message, not a room problem. Tell Pakistan staff.'],
            admin: ['The package booking check in custom Hooks/CPackageBooking/Prepare.php no longer asks for the sharing type. If this still shows, clear the cache and run Rebuild.']}],
        [/passport expiry|passport has expired|expired passport/i, 'The passport expiry date is missing, or the passport has expired.', {
            agent: ['Check the expiry date on the passport. If it is still valid, scan it again or type the date as day-month-year, for example 23-01-2028.', 'An expired passport cannot be booked. Ask the passenger for a new passport.'],
            pk: ['Open that passenger and check the Passport expiry field (marked in red). Re-scan if the scan misread it.', 'If it really is expired, ask the agent for a valid passport.'],
            ksa: ['Check the passport copy. If the date is wrong, tell Pakistan staff to correct it.'],
            admin: ['Rule: expiry must be a real date and not earlier than today, checked in the form and in the booking hook. Nothing was saved, so there is nothing to clean up.']}],
        [/letters only|surname|given name/i, 'Names must be letters only, exactly as printed on the passport.', {
            agent: ['Remove numbers and symbols from the name or surname. Type them exactly as on the passport.', 'Use the Scan passport button if you are not sure.'],
            pk: ['Open the passenger and correct the name (marked in red). Use the passport photo as the guide.'],
            ksa: ['Names are fixed by Pakistan staff. Send them the correct spelling.'],
            admin: ['The check allows letters, spaces, apostrophe and hyphen only. For old records use Fix Mutamer Names.']}],
        [/passport number must be|passport number/i, 'The passport number must be 6 to 9 letters or digits.', {
            agent: ['Check the number on the passport page. Do not type spaces or symbols.'],
            pk: ['Check the number against the passport photo. Re-scan if it was misread.'],
            ksa: ['Send Pakistan staff the correct passport number.'],
            admin: ['Format check: 6 to 9 characters A to Z and 0 to 9, spaces removed.']}],
        [/name and passport are required|enter a name|passport are required/i, 'A passenger needs both a name and a passport number.', {
            agent: ['Fill the name and passport number for every passenger, or remove the empty passenger row.'],
            pk: ['Fill both fields or remove the empty row, then try again.'],
            ksa: ['Ask Pakistan staff to complete the passenger details.'],
            admin: ['The booking hook rejects any passenger row without name and passport.']}],
        [/no price is set/i, 'There is no price for this passenger type and room.', {
            agent: ['Choose another room type for that passenger.', 'If every room shows this, tell Nebras: the package price is not set yet.'],
            pk: ['Choose another room, or open the package lot and add the missing price.'],
            ksa: ['This is a pricing message. Tell Pakistan staff.'],
            admin: ['Open the package (Manage Packages) and its seat lot, and fill the missing Adult, Child or Infant price for that room type.']}],
        [/not open for (this package|booking)|sold out/i, 'This package is not open for booking.', {
            agent: ['If you hold seats on this package, open your hold and use Book passengers from this hold.', 'Otherwise choose another package, or ask Nebras when it opens.'],
            pk: ['Open the package and check its status: it must be Opened for new bookings.'],
            ksa: ['This is a package status message for Pakistan staff.'],
            admin: ['The package status is not Opened (Unopened, Closed or Sold). Open it from Manage Packages. A Sold package has every seat held or booked.']}], /* HKNV320 */
        [/only \d+ .*seat|seats? (left|available)|not enough seats|seats are/i, 'There are fewer seats available than you asked for.', {
            agent: ['Reduce the number of passengers to the seats shown, or choose another package.', 'Held seats may free up. Ask Nebras if you need more.'],
            pk: ['Check seats left on the package. Reduce the passengers, or open more seats from Manage Groups.'],
            ksa: ['This is a seat message for Pakistan staff.'],
            admin: ['Seats left = opened seats minus confirmed and active held bookings. Open more seats from the group, or release expired holds.']}],
        [/select an agent|choose an agent/i, 'No agent is chosen.', {
            agent: ['Choose your company in Travel Agent. If it is not listed, tell Nebras.'],
            pk: ['Choose the Travel Agent at the top of the form, then try again.'],
            ksa: ['Ask Pakistan staff to choose the agent.'],
            admin: ['If the agent is missing from the list, add it under Agents and Partners.']}],
        [/at least one passenger/i, 'The booking has no passengers.', {
            agent: ['Press Add Passenger or Scan passport and fill the details.'],
            pk: ['Add at least one passenger, then try again.'],
            ksa: ['This is a booking-form message for Pakistan staff.'],
            admin: ['The booking hook needs one or more passenger rows.']}],
        [/enter adult price|enter no\. of seats/i, 'A required number is empty.', {
            agent: ['This is a staff setting. Tell Nebras.'],
            pk: ['Fill the empty field (adult price or number of seats) and save again.'],
            ksa: ['This is a Pakistan staff screen.'],
            admin: ['Fill Adult price and the number of seats in Open Seats, then save.']}],
        [/no longer exists|old room/i, 'The booking points at a room that was replaced.', {
            agent: ['Nothing to do on your side. Nebras will give the room.'],
            pk: ['Tell KSA staff to give a new room to this booking.'],
            ksa: ['Open the KSA Kurki Board, tap GIVE ROOM on the waiting booking, choose a new room and SAVE ROOMS. Do the checked-in guests first.'],
            admin: ['The hotel rooms were replaced. Each waiting booking needs a new room from the Kurki Board.']}],
        [/not allowed|permission|forbidden|access denied|403/i, 'Your login is not allowed to do this.', {
            agent: ['This action is not part of your account. Ask Nebras if you need it.'],
            pk: ['Ask the admin to give your role this permission.'],
            ksa: ['Ask the admin to give your role this permission.'],
            admin: ['Check the user role under Administration > Roles. For portal users check the portal role too.']}],
        [/could not (save|complete|reserve|change)|something went wrong|server error|500/i, 'The system could not finish this action.', {
            agent: ['Check the form for a red field, then try once more.', 'If it fails again, send Nebras a screenshot with the time.'],
            pk: ['Check the form for a red field and try again. If it fails again, tell the admin with the time and a screenshot.'],
            ksa: ['Try once more. If it fails again, tell Pakistan staff with a screenshot.'],
            admin: ['Look at data/logs/espo-*.log for the time of the error. Then clear the cache and run Rebuild if it was after an update.']}]
    ];
    var ERR_DEFAULT = {
        agent: ['Check the form for a red field and correct it.', 'If you cannot fix it, send Nebras a screenshot with the time.'],
        pk: ['Check the form for a red field and correct it.', 'If it keeps happening, tell the admin with a screenshot.'],
        ksa: ['Try again. If it keeps happening, tell Pakistan staff with a screenshot.'],
        admin: ['Check the server log for the time of the error, then clear the cache and run Rebuild if it followed an update.']
    };
    var errNow = null, errLast = {t: 0, m: ''};
    function errFind(msg) {
        var role = myRole(), i, hit = null;
        for (i = 0; i < ERR.length; i++) { if (ERR[i][0].test(msg)) { hit = ERR[i]; break; } }
        return {role: role, known: !!hit, what: hit ? hit[1] : 'The system stopped this action.', steps: hit ? (hit[2][role] || hit[2].pk) : ERR_DEFAULT[role]};
    }
    function errView(b) {
        var e = errNow || errFind(''), msg = (errNow && errNow.msg) || '';
        b.innerHTML = head('NEBRAS HELP', '<a id="ak-all">ALL TOPICS</a>') +
            '<div id="ak-log"><div class="ak-r"><span class="ak-av">' + ROBOT + '</span><div class="ak-m ak-a" style="max-width:92%">' +
            '<div style="font-size:10px;font-weight:800;letter-spacing:.06em;color:#a62036;margin-bottom:4px">I SAW AN ERROR (' + ROLE_NAME[e.role] + ')</div>' +
            (msg ? '<div style="background:#fdeef0;border-left:3px solid #a62036;padding:6px 9px;margin:0 0 8px;font-size:12px;color:#7a1020">' + esc(msg) + '</div>' : '') +
            '<b>' + esc(e.what) + '</b><ol style="margin:6px 0 0;padding-left:18px">' + e.steps.map(function (s) { return '<li style="margin:0 0 4px">' + esc(s) + '</li>'; }).join('') + '</ol>' +
            '<div class="ak-free">FREE ANSWER, BUILT IN</div></div></div></div>' +
            '<div class="ak-in" style="gap:8px"><button id="ak-ok" style="flex:1">GOT IT</button>' + (S && S.configured ? '<button id="ak-ai" style="flex:1;background:#fff;border:2px solid #0b2a5b;color:#0b2a5b;box-shadow:none">EXPLAIN WITH AI</button>' : '') + '</div>';
        wireCommon(b);
        document.getElementById('ak-ok').onclick = hide;
        document.getElementById('ak-all').onclick = function () { mode = 'help'; view('chat'); };
        var ai = document.getElementById('ak-ai');
        if (ai) { ai.onclick = function () { mode = 'ask'; view('chat'); var q = document.getElementById('ak-q'); if (q) { q.value = 'I got this error: ' + msg + ' - what does it mean and how do I fix it?'; send(); } }; }
    }
    function onErr(msg) {
        msg = String(msg || '').replace(/\s+/g, ' ').trim();
        if (!S || !msg || (errLast.m === msg && Date.now() - errLast.t < 4000)) { return; }
        errLast = {t: Date.now(), m: msg};
        errNow = errFind(msg); errNow.msg = msg;
        css();
        if (!open) { show(); }
        view('err');
    }
    (function watchErrors() {
        var seen = null;
        function check() {
            var n = document.getElementById('notification');
            if (!n || !/alert-danger/.test(n.className)) { seen = null; return; }
            var t = (n.innerText || '').replace(/[×x]\s*$/i, '').trim();
            if (t && t !== seen) { seen = t; onErr(t); }
        }
        new MutationObserver(check).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    })();

    document.addEventListener('click', function (ev) {
        var a = ev.target.closest ? ev.target.closest('[data-dl],[data-pr]') : null; if (!a) { return; }
        var i = a.getAttribute('data-dl') != null ? +a.getAttribute('data-dl') : +a.getAttribute('data-pr'), t = tabs[i]; if (!t) { return; }
        if (a.getAttribute('data-dl') != null) {
            var u = URL.createObjectURL(new Blob([csv(t)], {type: 'text/csv;charset=utf-8'})), l = document.createElement('a');
            l.href = u; l.download = (t.title || 'REPORT').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '_') + '.csv'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
        } else {
            var w = window.open('', '_blank'); if (!w) { return; }
            w.document.write('<html><head><title>' + esc(t.title) + '</title><style>body{font-family:Segoe UI,Arial;color:#0b2a5b;padding:24px}h2{margin:0 0 12px}table{border-collapse:collapse;width:100%;font-size:12px}th{background:#0b2a5b;color:#f3d98b;padding:6px 8px;text-align:left}td{border-bottom:1px solid #dbe4f3;padding:5px 8px;text-transform:uppercase}</style></head><body><h2>' + esc(t.title) + '</h2><table><tr>' + t.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>' + t.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>');
            w.document.close(); w.focus(); setTimeout(function () { w.print(); }, 400);
        }
    });

    /* show the robot together with the dashboard: remember last time's answer and place it as soon as the menu bar exists,
       then confirm with the server (and remove it again if this user is not allowed) */
    var KEY = 'hkAskShow', cached = false;
    try { cached = localStorage.getItem(KEY) === '1'; } catch (e) {}
    function remember(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }
    {
        (function early(n) {
            if (S) { return; }
            if (document.body && document.querySelector('#navbar, .navbar')) { fab(); return; }
            if (n < 150) { setTimeout(function () { early(n + 1); }, 40); }
        })(0);
    }

    /* the dashboard "..." menu (add / move / remove dashlets) is for administrators only: hidden until the server says this user is an administrator */
    (function () { if (document.getElementById('hk-dbhide')) { return; } var s = document.createElement('style'); s.id = 'hk-dbhide'; s.textContent = '.dashboard-buttons{display:none!important}'; document.head.appendChild(s); })();

    (function boot() {
        if (window.Espo && Espo.Ajax && !S) {
            Espo.Ajax.getRequest('AiAssistant/action/settings').then(function (r) {
                S = r;
                if (r.admin) { var hd = document.getElementById('hk-dbhide'); if (hd) { hd.remove(); } }
                fab();
            }, function (x) { if (x) { x.errorIsHandled = true; } if ((window.__hkBootTries = (window.__hkBootTries || 0) + 1) < 3) { setTimeout(boot, 8000); } });
        } else if (!S) { setTimeout(boot, 1500); }
    })();
})();
