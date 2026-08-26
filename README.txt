TMS6124 WEB AUTHORING - PAIR PROJECT (20%)
XML DOM CRUD-Based Pickleball Tournament Management System
============================================================

PROJECT NAME
------------
Sporty Pickleball Tournament Manager

TEAM DETAILS - COMPLETE BEFORE SUBMISSION
-----------------------------------------
Team Name      : ______________________________
Student 1 Name : ______________________________
Matric No.     : ______________________________
Student 2 Name : ______________________________
Matric No.     : ______________________________

LIVE URL - ADD AFTER GITHUB PAGES PUBLISHING
--------------------------------------------
https://<your-github-username>.github.io/<repository-name>/

PROJECT SUMMARY
---------------
This project is a responsive web prototype for the Sarawak Inter-Club Pickleball Championship 2026.
The main data source is xml/pickleball.xml. JavaScript loads the XML using fetch(), parses it with DOMParser,
and performs player CREATE, READ, UPDATE and DELETE operations directly on the in-memory XML DOM tree.
The interface is refreshed from the current XML DOM after each CRUD operation.

The modified XML DOM can then be serialized using XMLSerializer and downloaded as pickleball_updated.xml.
The project also includes browser autosave, XML import/reload, and an additional Excel export function.

KEY FEATURES
------------
1. XML data model with:
   - Tournament information
   - 24 player records
   - 5 clubs
   - 5 official competition categories
   - 12 match/schedule records

2. XML DOM workflow:
   - fetch() loads xml/pickleball.xml
   - DOMParser converts XML text into an XML DOM
   - CREATE adds a new <Player> XML node
   - READ displays/searches/filters XML player data
   - UPDATE changes an existing <Player> XML node
   - DELETE removes a <Player> XML node after confirmation
   - XMLSerializer converts the modified DOM back to XML text

3. Persistence / save features:
   - Download/Export Updated XML -> pickleball_updated.xml
   - Automatic browser localStorage copy after CRUD
   - Import a previously exported XML file
   - Reset to the original pickleball.xml

4. Extra Excel feature:
   - Export current XML DOM data to Pickleball_Tournament_Data.xlsx
   - Workbook sheets: Tournament Info, Players, Matches
   - Uses SheetJS in the browser

5. Interface:
   - Dashboard/Home
   - Player Management
   - Match Schedule
   - Public Results
   - Data Tools
   - Two distinct CSS themes: Court Light and Sunrise Rally
   - Responsive layout for desktop/tablet/mobile
   - Semantic HTML5 and accessibility-friendly controls


PAIR / LECTURER STUDY GUIDES
----------------------------
PAGE_AND_FEATURE_GUIDE.txt   Explains what every page/view is for, how to demo it and where to change it.
LECTURER_CODE_GUIDE.txt      Function-by-function code explanation, common lecturer questions and change locations.

All main source files (index.html, css files, js/app.js and XML files) also contain inline comments and
"where to change" notes so both partners can explain the implementation quickly.

HOW TO RUN LOCALLY
------------------
IMPORTANT: Do not double-click index.html using file:// because fetch() needs a web server.

OPTION A - XAMPP
1. Copy the entire Project_SportyPickleball folder into your XAMPP htdocs folder.
2. Start Apache in XAMPP.
3. Open:
   http://localhost/Project_SportyPickleball/

OPTION B - VS CODE LIVE SERVER
1. Open this folder in Visual Studio Code.
2. Install/use the Live Server extension.
3. Right-click index.html -> Open with Live Server.

OPTION C - PYTHON SIMPLE SERVER
1. Open a terminal inside this folder.
2. Run:
   python -m http.server 8000
3. Open:
   http://localhost:8000/

HOW TO TEST CRUD
----------------
CREATE
1. Open Players.
2. Click + Add Player.
3. Complete the form and click Save Player.
4. The new record is added as an XML node and immediately appears in the table.

READ
1. Open Players.
2. Use Search, Category, Status and Club filters.
3. The table reads current player data from the XML DOM.
4. The Confirmed Players by Competition Category section shows only Confirmed players for the selected category.

UPDATE
1. Click Edit beside a player.
2. Change a field such as Status or Club.
3. Click Save Player.
4. The matching XML node is modified and the interface refreshes.

DELETE
1. Click Delete beside a player.
2. Confirm the warning message.
3. The XML node is removed and the interface refreshes.

HOW TO TEST SERIALIZATION AND PERSISTENCE
-----------------------------------------
1. Perform at least one CREATE or UPDATE operation.
2. Open Data Tools.
3. Click Refresh Preview to show XMLSerializer output.
4. Click Download pickleball_updated.xml.
5. Open the downloaded XML and verify the latest change exists.
6. Refresh the website. Browser autosave should restore the current modified XML.
7. You may also click Import Saved XML and select pickleball_updated.xml.

HOW TO TEST EXCEL EXPORT
------------------------
1. Ensure the computer has internet access because SheetJS is loaded from jsDelivr CDN.
2. Open Players or Data Tools.
3. Click Export to Excel / Download Excel (.xlsx).
4. The file Pickleball_Tournament_Data.xlsx will be downloaded.
5. Open it in Microsoft Excel or LibreOffice Calc.
6. Verify the Tournament Info, Players and Matches worksheets.

GITHUB PAGES PUBLISHING
-----------------------
1. Create a new GitHub repository.
2. Upload all files and folders from this project folder to the repository root.
3. Commit the files.
4. In GitHub, open Settings -> Pages.
5. Under Build and deployment, choose Deploy from a branch.
6. Select the main branch and / (root), then Save.
7. Wait for GitHub Pages to publish the site.
8. Open the provided live URL and test all pages/functions.
9. Add the final live URL to this README and the project report.

NOTE ABOUT GITHUB PAGES AND XML PERSISTENCE
-------------------------------------------
GitHub Pages is static hosting, so browser JavaScript cannot directly rewrite the XML file inside the GitHub repository.
This project therefore follows the assignment-approved persistence method:

XML DOM -> XMLSerializer -> Download/Export Updated XML

Browser localStorage is included as an extra convenience, but the downloadable updated XML remains the main evidence for Task 3.

FOLDER EXPLANATION
------------------
index.html                     Main semantic HTML5 interface
css/style.css                  Main Court Light responsive theme
css/theme2.css                 Second Sunrise Rally theme
js/app.js                      XML loading, DOM CRUD, rendering, serialization, save/import and Excel export
xml/pickleball.xml             Original structured XML dataset
xml/pickleball_updated.xml     Sample updated XML file included for submission structure
images/pickleball-mark.svg     Optimized SVG logo used by the website
images/                        Optimized visual assets

evidence/crud/                Put CREATE/READ/UPDATE/DELETE screenshots here
evidence/serialization-save/  Put XMLSerializer/export/reload screenshots here
evidence/responsive-themes/   Put desktop/mobile/two-theme screenshots here
evidence/validation-accessibility/ Put W3C HTML/CSS/accessibility screenshots here
evidence/optimisation/        Image optimisation evidence files
evidence/publishing/          Put GitHub Pages publishing/live-site screenshots here

project-report.pdf             Brief project report with implementation summary and evidence checklist
README.txt                     This file

FINAL EVIDENCE TO CAPTURE BEFORE SUBMISSION
-------------------------------------------
See evidence/SCREENSHOT_GUIDE.txt for the exact screenshot checklist.

VALIDATION TOOLS
----------------
HTML    : https://validator.w3.org/
CSS     : https://jigsaw.w3.org/css-validator/
Access. : https://wave.webaim.org/ or another approved accessibility checker

PARTNER CONTRIBUTION STATEMENT - EDIT BEFORE SUBMISSION
-------------------------------------------------------
Student 1 contribution:
________________________________________________________________________________
________________________________________________________________________________

Student 2 contribution:
________________________________________________________________________________
________________________________________________________________________________

Both partners reviewed the complete implementation and are able to explain the XML hierarchy, DOM parsing,
CRUD operations, serialization, persistence method, responsive interface and publishing process.

EXTERNAL LIBRARY
----------------
SheetJS xlsx 0.18.5 is loaded from jsDelivr CDN only for the optional Excel export function.
The required XML CRUD and serialization features do not depend on SheetJS.
