# Powerhouse Utilities — version 2 — real geography

A standalone static web app for West SILC Powerhouse. No Firebase, database, backend server, API key or npm install required. Internet access is required for the real postcode, address and map services.

## Run locally
Open `index.html` in a browser, or from this folder run `python3 -m http.server 8000` and open `http://localhost:8000`. A local HTTP server is recommended for consistent browser storage behaviour.

## Deploy on Render
1. Extract the ZIP and upload the **contents** of the `powerhouse-utilities` folder to a new GitHub repository (index.html, styles.css, app.js, geo.js, README.md).
2. In Render create a **Static Site**, connect the repository and select its branch.
3. Leave Build Command empty (or enter `echo Ready` if the form requires a command). Set Publish Directory to `.`.
4. Deploy. No environment variables or Firebase project needed.

GitHub Pages also works: Settings > Pages > Deploy from a branch > main > /(root).

## Staff area
Open **Staff area** at the bottom of any page. Default PIN: **3267**. This is a convenience barrier only, not secure authentication. The PIN is visible in the source and must not be used for sensitive data.
- Create, edit, resolve and delete fictional incidents.
- Activate ten practice scenarios.
- Review local reports and call practice logs, export as CSV, or clear reports after confirmation.
- Restore default incidents without deleting reports.

## Sample postcodes
LS28 water; LS13 electricity; LS12 gas works; LS18 water/electricity; LS5 water leak; LS16 no default incidents. Full UK postcode-shaped strings also work. Postcodes.io checks real postcode coordinates (full postcode or district). Leaflet displays OpenStreetMap tiles, with fictional incident overlays centred on the searched postcode, not precise outage boundaries. Photon provides best-effort open-map address search; use the optional street/public-place field to narrow results. A complete Royal Mail property list is not provided. Nine verified public Leeds library/community hub addresses are bundled, and manual assigned-address entry is always available. No live outage service is contacted. Reports, subscriptions and incidents are stored in browser localStorage, separately per device and site origin. Clearing site data deletes local records. No real personal details should be entered.

## Safety and authenticity
This is an independent, visibly labelled training edition, using original icons and provider-inspired designs. It is not a pixel-perfect copy, is not affiliated with the companies, and cannot place calls, send reports, book engineers, process payments or send alerts. The actual phone numbers are displayed for learning; the keypad is internal only. Real emergencies must be handled outside the simulator. Read-aloud depends on browser speech synthesis. Maps and listed public addresses are real where available; all incidents, marker locations and reports are simulated. Use assigned training locations, not personal home addresses or contact details. Public map and address queries are sent to third-party services, which may be unavailable or rate-limited. Do not use the free public endpoints for heavy traffic. The existing phUtilities.v1 storage key is unchanged.

Geography sources: https://postcodes.io/ ; https://www.openstreetmap.org/copyright ; https://github.com/komoot/photon ; https://libraries.leeds.gov.uk/libraries .

Design references: https://www.yorkshirewater.com/your-water/view-report-problems/ ; https://www.britishgas.co.uk/help-and-support/emergencies ; https://www.northernpowergrid.com/ ; https://www.northerngasnetworks.co.uk/ .


## Real logo update

This version includes the real company logos supplied by the user for internal educational simulation use.
