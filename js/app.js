/*
======================================================================
TMS6124 WEB AUTHORING PAIR PROJECT - MAIN JAVASCRIPT FILE
File: js/app.js
======================================================================

WHAT THIS FILE DOES
-------------------
This is the main logic/controller for the website. It connects the HTML
interface to the XML data. The project deliberately keeps XML DOM as the
PRIMARY source of player and match data, as required by the assignment.

REQUIRED XML DOM WORKFLOW IMPLEMENTED HERE
------------------------------------------
1. fetch()                  -> load xml/pickleball.xml from the web server
2. DOMParser                -> convert XML text into an XML DOM tree
3. XML DOM CRUD             -> CREATE / READ / UPDATE / DELETE <Player> nodes
4. XMLSerializer            -> convert the changed XML DOM back to XML text
5. Save / persist           -> download pickleball_updated.xml
6. Extra convenience        -> browser localStorage autosave + XML re-import
7. Extra reporting feature  -> export current XML DOM to an Excel workbook

LECTURER QUICK SEARCH - USE CTRL+F FOR THESE FUNCTION NAMES
-----------------------------------------------------------
XML loading/parsing     : loadOriginalXml(), parseXmlText(), initializeXmlData()
READ/display            : renderPlayers(), renderDashboard(), renderSchedule()
CREATE                  : createPlayerNode()
UPDATE                  : updatePlayerNode()
DELETE                  : deletePlayerNode()
Serialize XML           : serializeCurrentXml()
Download updated XML    : exportUpdatedXml()
Import saved XML        : importXmlFile()
Export Excel            : exportToExcel()
Switch page/view        : showView()
Switch CSS theme        : applyTheme()
Button/event wiring     : attachEvents()
Application startup     : startApplication()

COMMON CHANGES - WHERE TO EDIT
------------------------------
* Change original XML path:
    Edit XML_URL below.
* Change browser autosave key:
    Edit LOCAL_STORAGE_KEY below.
* Change theme storage key:
    Edit THEME_STORAGE_KEY below.
* Change player XML fields:
    Update createPlayerNode(), updatePlayerNode(), renderPlayers(),
    exportToExcel(), AND the form in index.html.
* Change Excel filename/sheet names:
    Edit exportToExcel().
* Change XML download filename:
    Edit exportUpdatedXml().
* Change page navigation behavior:
    Edit showView() and the navigation buttons in index.html.

IMPORTANT DESIGN RULE
---------------------
Do NOT replace xmlDoc with a JavaScript array as the main dataset. The assignment
requires CRUD operations to manipulate XML DOM nodes directly. JavaScript arrays
are only used temporarily when convenient for calculations or display.
======================================================================
*/

"use strict";


const XML_URL = "xml/pickleball.xml";
const LOCAL_STORAGE_KEY = "tms6124_pickleball_xml";
const THEME_STORAGE_KEY = "tms6124_pickleball_theme";

let xmlDoc = null;
let currentDataSource = "Original XML";
let messageTimer = null;

// ------------------------------------------------------------
// SMALL HELPER FUNCTIONS
// ------------------------------------------------------------

/** Returns trimmed text from a child XML element. */

/**
 * LECTURER NOTE: READ HELPER
 * PURPOSE: Reads the text inside a named child element, for example <Name> inside <Player>.
 * WHY IT MATTERS: Used throughout rendering, filtering and export so XML remains the source.
 * WHERE TO CHANGE: If XML tag names change, update the tag names passed into this helper at the calling functions.
 */
function childText(parent, tagName) {
  const node = parent.querySelector(tagName);
  return node ? node.textContent.trim() : "";
}

/** Creates an XML element with text content. */

/**
 * LECTURER NOTE: XML NODE HELPER
 * PURPOSE: Creates a new XML element and puts text inside it.
 * WHY IT MATTERS: CREATE uses it to build <Name>, <Club>, <Category>, <Status> and <RegistrationFee>.
 * WHERE TO CHANGE: If a new Player field is added, call this helper from createPlayerNode().
 */
function createTextElement(tagName, value) {
  const element = xmlDoc.createElement(tagName);
  element.textContent = value;
  return element;
}

/** Escapes text before putting it into HTML strings. */

/**
 * LECTURER NOTE: SECURITY / DISPLAY HELPER
 * PURPOSE: Escapes special characters before XML data is inserted into HTML strings.
 * WHY IT MATTERS: Prevents names containing <, >, &, quotes, etc. from breaking generated HTML.
 * WHERE TO CHANGE: Normally do not remove this. Use it for any new XML value placed into innerHTML.
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Shows an accessible feedback message to the user. */

/**
 * LECTURER NOTE: USER FEEDBACK HELPER
 * PURPOSE: Shows success, information or error messages in the aria-live status box.
 * WHY IT MATTERS: Called after CRUD, import, export and reset operations.
 * WHERE TO CHANGE: Change the 5000 timeout here if messages should stay longer or shorter.
 */
function showMessage(text, type = "info") {
  const box = document.getElementById("statusMessage");
  box.textContent = text;
  box.className = `status-message show ${type}`;

  window.clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => {
    box.className = "status-message";
    box.textContent = "";
  }, 5000);
}

/** Converts the current XML DOM back into XML text. */

/**
 * LECTURER NOTE: TASK 3 - SERIALIZATION
 * PURPOSE: Uses XMLSerializer to convert the CURRENT in-memory XML DOM into XML text.
 * WHY IT MATTERS: This is the required step before saving/exporting modified XML.
 * WHERE TO CHANGE: If you need special XML formatting or declaration handling, change it here.
 */
function serializeCurrentXml() {
  if (!xmlDoc) return "";
  const serializer = new XMLSerializer();
  let xmlText = serializer.serializeToString(xmlDoc);

  // Add a readable XML declaration if it is missing.
  if (!xmlText.startsWith("<?xml")) {
    xmlText = `<?xml version="1.0" encoding="UTF-8"?>\n${xmlText}`;
  }
  return xmlText;
}

/** Saves the latest serialized XML into this browser only. */

/**
 * LECTURER NOTE: EXTRA PERSISTENCE CONVENIENCE
 * PURPOSE: Stores serialized XML in localStorage so refresh on the same browser can restore work.
 * WHY IT MATTERS: This is EXTRA; downloadable XML remains the clear Task 3 persistence evidence.
 * WHERE TO CHANGE: Remove/disable this function if browser autosave is not wanted.
 */
function autosaveBrowserCopy() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, serializeCurrentXml());
    currentDataSource = "Browser-saved XML DOM";
  } catch (error) {
    console.warn("Browser autosave was unavailable:", error);
  }
}

/** Downloads plain text as a file in the browser. */

/**
 * LECTURER NOTE: DOWNLOAD HELPER
 * PURPOSE: Creates a temporary Blob URL and programmatically clicks a download link.
 * WHY IT MATTERS: Used by the updated XML export.
 * WHERE TO CHANGE: Change filename at the caller, not here, unless changing generic download behavior.
 */
function downloadTextFile(filename, text, mimeType) {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Returns all player XML nodes. The XML DOM remains the main source. */

/**
 * LECTURER NOTE: READ HELPER
 * PURPOSE: Returns <Player> nodes directly from xmlDoc.
 * WHY IT MATTERS: This is important evidence that the XML DOM, not a hard-coded HTML list, is the source.
 * WHERE TO CHANGE: If XML hierarchy changes from <Players><Player>, update the selector here.
 */
function getPlayerNodes() {
  return xmlDoc ? xmlDoc.querySelectorAll("Players > Player") : [];
}

/** Returns all match XML nodes. */
function getMatchNodes() {
  return xmlDoc ? xmlDoc.querySelectorAll("Matches > Match") : [];
}

/** Finds one player by its unique PlayerID XML attribute. */

/**
 * LECTURER NOTE: READ / LOOKUP HELPER
 * PURPOSE: Finds one <Player> node by its unique PlayerID attribute.
 * WHY IT MATTERS: Used before UPDATE and DELETE and to prevent duplicate IDs during CREATE.
 * WHERE TO CHANGE: If PlayerID becomes an element instead of an attribute, this function must change.
 */
function findPlayerById(playerId) {
  if (!xmlDoc) return null;
  for (const player of getPlayerNodes()) {
    if (player.getAttribute("PlayerID") === playerId) return player;
  }
  return null;
}

// ------------------------------------------------------------
// LOAD + PARSE XML
// ------------------------------------------------------------

/** Parses XML text and rejects malformed XML. */

/**
 * LECTURER NOTE: TASK 1 - DOMParser
 * PURPOSE: Converts raw XML text into an XML Document object using DOMParser.
 * WHY IT MATTERS: Also checks for parsererror so malformed XML is rejected.
 * WHERE TO CHANGE: If importing a different XML format, keep DOMParser but adjust structure checks elsewhere.
 */
function parseXmlText(xmlText) {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(xmlText, "application/xml");
  const parserError = parsed.querySelector("parsererror");
  if (parserError) {
    throw new Error("The selected XML file is not well-formed.");
  }
  return parsed;
}

/** Loads the original XML file using fetch() and DOMParser. */

/**
 * LECTURER NOTE: TASK 1 - FETCH XML
 * PURPOSE: Loads xml/pickleball.xml through HTTP using fetch(), then parses it into xmlDoc.
 * WHY IT MATTERS: Must run through XAMPP/Live Server/GitHub Pages; file:// can block fetch().
 * WHERE TO CHANGE: Change XML_URL near the top if the XML filename/folder changes.
 */
async function loadOriginalXml(showSuccess = true) {
  const response = await fetch(XML_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load ${XML_URL}. Run the project through a web server.`);
  }
  const xmlText = await response.text();
  xmlDoc = parseXmlText(xmlText);
  currentDataSource = "Original pickleball.xml";
  refreshAllViews();
  if (showSuccess) showMessage("Original XML loaded and parsed into the XML DOM.", "success");
}

/** Starts the project, preferring a previously autosaved browser copy. */

/**
 * LECTURER NOTE: APPLICATION DATA STARTUP
 * PURPOSE: Chooses whether to restore a browser-saved XML copy or load the original XML file.
 * WHY IT MATTERS: This is why refresh can keep local changes on the same browser.
 * WHERE TO CHANGE: To always start fresh, remove the localStorage restore branch and call loadOriginalXml().
 */
async function initializeXmlData() {
  try {
    const savedXml = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedXml) {
      xmlDoc = parseXmlText(savedXml);
      currentDataSource = "Browser-saved XML DOM";
      refreshAllViews();
      showMessage("Browser-saved XML restored. Use Data Tools to reset to the original XML if required.", "success");
    } else {
      await loadOriginalXml(false);
      showMessage("pickleball.xml loaded with fetch() and parsed with DOMParser.", "success");
    }
  } catch (error) {
    console.error(error);
    showMessage(error.message, "error");
  }
}

// ------------------------------------------------------------
// RENDER / READ XML DOM DATA
// ------------------------------------------------------------


/**
 * LECTURER NOTE: CENTRAL UI REFRESH
 * PURPOSE: Re-renders every visible data area after XML changes.
 * WHY IT MATTERS: Called after CRUD/import/load so HTML always reflects the current XML DOM.
 * WHERE TO CHANGE: If a new view is added, add its render function here.
 */
function refreshAllViews() {
  if (!xmlDoc) return;
  renderDashboard();
  populateSelectOptions();
  renderPlayers();
  renderConfirmedCategoryPlayers();
  renderSchedule();
  renderResults();
  updateSerializerPreview();
  document.getElementById("dataSourceBadge").textContent = currentDataSource;
}


/**
 * LECTURER NOTE: READ - DASHBOARD
 * PURPOSE: Reads tournament, player and match XML nodes and builds summary cards, upcoming matches and club grouping.
 * WHY IT MATTERS: Demonstrates reading and grouping from XML DOM.
 * WHERE TO CHANGE: Change dashboard content here; change its layout/styles in index.html and css/style.css.
 */
function renderDashboard() {
  const tournament = xmlDoc.querySelector("Tournament");
  const players = getPlayerNodes();
  const matches = getMatchNodes();

  const confirmedCount = Array.from(players).filter((player) => childText(player, "Status") === "Confirmed").length;
  const clubNames = new Set(Array.from(players).map((player) => childText(player, "Club")));

  document.getElementById("tournamentSummary").textContent = tournament
    ? `${childText(tournament, "TournamentName")} • ${childText(tournament, "Venue")} • ${childText(tournament, "Date")}`
    : "Tournament information is unavailable.";

  document.getElementById("statPlayers").textContent = String(players.length);
  document.getElementById("statConfirmed").textContent = String(confirmedCount);
  document.getElementById("statClubs").textContent = String(clubNames.size);
  document.getElementById("statMatches").textContent = String(matches.length);

  // Upcoming matches: read directly from Match XML nodes.
  const upcomingContainer = document.getElementById("upcomingMatches");
  upcomingContainer.innerHTML = "";
  let shown = 0;
  for (const match of matches) {
    if (childText(match, "Status") !== "Scheduled" || shown >= 4) continue;
    const item = document.createElement("article");
    item.className = "stack-item";
    item.innerHTML = `
      <div class="stack-time">${escapeHtml(childText(match, "Time"))}</div>
      <div><strong>${escapeHtml(childText(match, "Participant1"))} vs ${escapeHtml(childText(match, "Participant2"))}</strong><small>${escapeHtml(childText(match, "Category"))}</small></div>
      <small>${escapeHtml(childText(match, "Court"))}</small>`;
    upcomingContainer.appendChild(item);
    shown += 1;
  }
  if (shown === 0) upcomingContainer.innerHTML = '<div class="empty-state">No scheduled matches found.</div>';

  // Group players by club for dashboard evidence.
  const clubContainer = document.getElementById("clubSummary");
  clubContainer.innerHTML = "";
  const maxCount = Math.max(1, ...Array.from(clubNames).map((club) => countPlayersByClub(club)));
  for (const club of clubNames) {
    const count = countPlayersByClub(club);
    const row = document.createElement("div");
    row.className = "club-row";
    row.innerHTML = `
      <span>${escapeHtml(club)}</span><strong>${count}</strong>
      <div class="club-bar" aria-hidden="true"><i style="width:${Math.round((count / maxCount) * 100)}%"></i></div>`;
    clubContainer.appendChild(row);
  }
}


/**
 * LECTURER NOTE: GROUPING HELPER
 * PURPOSE: Counts Player nodes whose <Club> text matches a club name.
 * WHY IT MATTERS: Used for the dashboard Players by Club grouping.
 * WHERE TO CHANGE: To group by Category/Status instead, create a similar helper using that child tag.
 */
function countPlayersByClub(clubName) {
  let count = 0;
  for (const player of getPlayerNodes()) {
    if (childText(player, "Club") === clubName) count += 1;
  }
  return count;
}


/**
 * LECTURER NOTE: XML-DRIVEN FORM OPTIONS
 * PURPOSE: Builds category and club dropdown options from <Categories> and <Clubs> in the XML.
 * WHY IT MATTERS: Prevents manually duplicating these lists in HTML.
 * WHERE TO CHANGE: To add an allowed category/club, edit xml/pickleball.xml; the dropdown updates automatically.
 */
function populateSelectOptions() {
  const categories = xmlDoc.querySelectorAll("Categories > Category");
  const clubs = xmlDoc.querySelectorAll("Clubs > Club > ClubName");

  const categoryFilter = document.getElementById("categoryFilter");
  const confirmedCategoryFilter = document.getElementById("confirmedCategoryFilter");
  const playerCategoryInput = document.getElementById("playerCategoryInput");
  const clubFilter = document.getElementById("clubFilter");
  const playerClubInput = document.getElementById("playerClubInput");

  const selectedCategory = categoryFilter.value;
  const selectedConfirmedCategory = confirmedCategoryFilter.value;
  const selectedClub = clubFilter.value;

  categoryFilter.innerHTML = '<option value="">All categories</option>';
  confirmedCategoryFilter.innerHTML = "";
  playerCategoryInput.innerHTML = "";
  for (const category of categories) {
    const value = category.textContent.trim();
    categoryFilter.add(new Option(value, value));
    confirmedCategoryFilter.add(new Option(value, value));
    playerCategoryInput.add(new Option(value, value));
  }

  clubFilter.innerHTML = '<option value="">All clubs</option>';
  playerClubInput.innerHTML = "";
  for (const club of clubs) {
    const value = club.textContent.trim();
    clubFilter.add(new Option(value, value));
    playerClubInput.add(new Option(value, value));
  }

  // Keep current filters when interface refreshes after CRUD.
  if ([...categoryFilter.options].some((option) => option.value === selectedCategory)) categoryFilter.value = selectedCategory;
  if ([...confirmedCategoryFilter.options].some((option) => option.value === selectedConfirmedCategory)) confirmedCategoryFilter.value = selectedConfirmedCategory;
  if ([...clubFilter.options].some((option) => option.value === selectedClub)) clubFilter.value = selectedClub;
}


/**
 * LECTURER NOTE: TASK 2 - READ / SEARCH / FILTER
 * PURPOSE: Reads Player nodes from XML DOM, applies search/category/status/club filters, and renders the table.
 * WHY IT MATTERS: No player dataset is hard-coded in HTML.
 * WHERE TO CHANGE: To add a displayed column, read its XML child here and add a <td>; also update table header in index.html.
 */
function renderPlayers() {
  const tbody = document.getElementById("playerTableBody");
  const searchText = document.getElementById("playerSearch").value.trim().toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const status = document.getElementById("statusFilter").value;
  const club = document.getElementById("clubFilter").value;

  tbody.innerHTML = "";
  let shown = 0;

  for (const player of getPlayerNodes()) {
    const id = player.getAttribute("PlayerID") || "";
    const name = childText(player, "Name");
    const playerClub = childText(player, "Club");
    const playerCategory = childText(player, "Category");
    const playerStatus = childText(player, "Status");
    const fee = childText(player, "RegistrationFee");

    const matchesSearch = !searchText || `${id} ${name} ${playerClub}`.toLowerCase().includes(searchText);
    const matchesCategory = !category || playerCategory === category;
    const matchesStatus = !status || playerStatus === status;
    const matchesClub = !club || playerClub === club;
    if (!(matchesSearch && matchesCategory && matchesStatus && matchesClub)) continue;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${escapeHtml(id)}</strong></td>
      <td>${escapeHtml(name)}</td>
      <td>${escapeHtml(playerClub)}</td>
      <td>${escapeHtml(playerCategory)}</td>
      <td><span class="status-pill status-${playerStatus.toLowerCase()}">${escapeHtml(playerStatus)}</span></td>
      <td>${escapeHtml(fee)}</td>
      <td>
        <div class="row-actions">
          <button type="button" class="button ghost small edit-player" data-player-id="${escapeHtml(id)}">Edit</button>
          <button type="button" class="button danger-outline small delete-player" data-player-id="${escapeHtml(id)}">Delete</button>
        </div>
      </td>`;
    tbody.appendChild(row);
    shown += 1;
  }

  if (shown === 0) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="7" class="empty-state">No player records match the selected filters.</td>';
    tbody.appendChild(row);
  }

  document.getElementById("playerCountLabel").textContent = `${shown} player${shown === 1 ? "" : "s"} shown`;
}


/**
 * LECTURER NOTE: ASSIGNMENT FILTER REQUIREMENT
 * PURPOSE: Shows ONLY players where Category matches the selected category AND Status is Confirmed.
 * WHY IT MATTERS: This directly demonstrates the required category + Confirmed filter.
 * WHERE TO CHANGE: Change the filter rule here only if assignment requirements change.
 */
function renderConfirmedCategoryPlayers() {
  const categorySelect = document.getElementById("confirmedCategoryFilter");
  const category = categorySelect.value || categorySelect.options[0]?.value || "";
  if (!categorySelect.value && category) categorySelect.value = category;

  const container = document.getElementById("confirmedCategoryResults");
  container.innerHTML = "";
  let count = 0;

  for (const player of getPlayerNodes()) {
    if (childText(player, "Category") !== category) continue;
    if (childText(player, "Status") !== "Confirmed") continue;

    const card = document.createElement("article");
    card.className = "player-chip";
    card.innerHTML = `
      <strong>${escapeHtml(player.getAttribute("PlayerID") || "")} • ${escapeHtml(childText(player, "Name"))}</strong>
      <span>${escapeHtml(childText(player, "Club"))}</span>
      <span>${escapeHtml(childText(player, "Category"))} • Confirmed</span>`;
    container.appendChild(card);
    count += 1;
  }

  if (count === 0) {
    container.innerHTML = '<div class="empty-state">No Confirmed players found for this category.</div>';
  }
}


/**
 * LECTURER NOTE: READ - MATCH SCHEDULE
 * PURPOSE: Reads <Match> nodes and renders the schedule table.
 * WHY IT MATTERS: Data comes from XML DOM, not from HTML.
 * WHERE TO CHANGE: To add Score/Winner columns, add them here and update the schedule table header in index.html.
 */
function renderSchedule() {
  const tbody = document.getElementById("matchTableBody");
  tbody.innerHTML = "";

  for (const match of getMatchNodes()) {
    const status = childText(match, "Status");
    const statusClass = status === "Completed" ? "confirmed" : "pending";
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${escapeHtml(match.getAttribute("MatchID") || "")}</strong></td>
      <td>${escapeHtml(childText(match, "Date"))}<br><strong>${escapeHtml(childText(match, "Time"))}</strong></td>
      <td>${escapeHtml(childText(match, "Court"))}</td>
      <td>${escapeHtml(childText(match, "Category"))}</td>
      <td>${escapeHtml(childText(match, "Participant1"))}<br><small>vs</small><br>${escapeHtml(childText(match, "Participant2"))}</td>
      <td><span class="status-pill status-${statusClass}">${escapeHtml(status)}</span></td>`;
    tbody.appendChild(row);
  }
}


/**
 * LECTURER NOTE: READ - PUBLIC RESULTS
 * PURPOSE: Shows only completed matches and their winner/score.
 * WHY IT MATTERS: Provides the public tournament results view requested by the project.
 * WHERE TO CHANGE: Change which match statuses are public by editing the Completed condition here.
 */
function renderResults() {
  const container = document.getElementById("resultsGrid");
  container.innerHTML = "";
  let count = 0;

  for (const match of getMatchNodes()) {
    if (childText(match, "Status") !== "Completed") continue;
    const card = document.createElement("article");
    card.className = "result-card";
    card.innerHTML = `
      <div class="result-meta"><span>${escapeHtml(match.getAttribute("MatchID") || "")}</span><span>${escapeHtml(childText(match, "Court"))}</span></div>
      <h2>${escapeHtml(childText(match, "Category"))}</h2>
      <div>${escapeHtml(childText(match, "Participant1"))}</div>
      <div class="mini-label">vs</div>
      <div>${escapeHtml(childText(match, "Participant2"))}</div>
      <p class="score">${escapeHtml(childText(match, "Score"))}</p>
      <div class="winner"><span class="mini-label">Winner</span><strong>${escapeHtml(childText(match, "Winner"))}</strong></div>`;
    container.appendChild(card);
    count += 1;
  }

  if (count === 0) container.innerHTML = '<div class="empty-state">No completed results are available yet.</div>';
}


/**
 * LECTURER NOTE: TASK 3 - SERIALIZER EVIDENCE
 * PURPOSE: Displays current XMLSerializer output in the Data Tools page.
 * WHY IT MATTERS: Useful screenshot evidence that the modified DOM was serialized.
 * WHERE TO CHANGE: Change preview formatting in CSS using .xml-preview.
 */
function updateSerializerPreview() {
  const preview = document.getElementById("serializerPreview");
  preview.textContent = serializeCurrentXml();
}

// ------------------------------------------------------------
// XML DOM CRUD - CREATE / UPDATE / DELETE
// ------------------------------------------------------------


/**
 * LECTURER NOTE: CREATE FORM PREPARATION
 * PURPOSE: Opens the same dialog in CREATE mode, resets fields and suggests the next PlayerID.
 * WHY IT MATTERS: It does not modify XML yet; modification happens on form submit.
 * WHERE TO CHANGE: Change default registration fee here.
 */
function openCreatePlayerDialog() {
  const nextId = getNextPlayerId();
  document.getElementById("formMode").value = "create";
  document.getElementById("playerDialogTitle").textContent = "Add Player";
  document.getElementById("playerForm").reset();
  document.getElementById("playerIdInput").readOnly = false;
  document.getElementById("playerIdInput").value = nextId;
  document.getElementById("playerFeeInput").value = "35.00";
  document.getElementById("playerDialog").showModal();
}


/**
 * LECTURER NOTE: UPDATE FORM PREPARATION
 * PURPOSE: Finds an XML Player node and copies its current XML values into the form.
 * WHY IT MATTERS: PlayerID is read-only in update mode to protect unique identification.
 * WHERE TO CHANGE: To allow changing PlayerID, additional duplicate-ID validation would be required.
 */
function openEditPlayerDialog(playerId) {
  const player = findPlayerById(playerId);
  if (!player) {
    showMessage(`Player ${playerId} was not found in the XML DOM.`, "error");
    return;
  }

  document.getElementById("formMode").value = "update";
  document.getElementById("playerDialogTitle").textContent = `Edit ${playerId}`;
  document.getElementById("playerIdInput").value = playerId;
  document.getElementById("playerIdInput").readOnly = true;
  document.getElementById("playerNameInput").value = childText(player, "Name");
  document.getElementById("playerClubInput").value = childText(player, "Club");
  document.getElementById("playerCategoryInput").value = childText(player, "Category");
  document.getElementById("playerStatusInput").value = childText(player, "Status");
  document.getElementById("playerFeeInput").value = childText(player, "RegistrationFee");
  document.getElementById("playerDialog").showModal();
}


/**
 * LECTURER NOTE: ID HELPER
 * PURPOSE: Scans existing PlayerID attributes and suggests the next P### identifier.
 * WHY IT MATTERS: Helps CREATE remain unique and easy to demo.
 * WHERE TO CHANGE: Change the P prefix or 3-digit format here AND in index.html input pattern.
 */
function getNextPlayerId() {
  let highest = 0;
  for (const player of getPlayerNodes()) {
    const numeric = Number.parseInt((player.getAttribute("PlayerID") || "").replace("P", ""), 10);
    if (Number.isFinite(numeric) && numeric > highest) highest = numeric;
  }
  return `P${String(highest + 1).padStart(3, "0")}`;
}


/**
 * LECTURER NOTE: CREATE/UPDATE ROUTER
 * PURPOSE: Reads validated form values, then calls CREATE or UPDATE depending on hidden formMode.
 * WHY IT MATTERS: Keeps one form reusable for both operations.
 * WHERE TO CHANGE: If adding form fields, read them here and pass them into create/update functions.
 */
function handlePlayerFormSubmit(event) {
  event.preventDefault();
  if (!xmlDoc) return;

  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const mode = document.getElementById("formMode").value;
  const playerId = document.getElementById("playerIdInput").value.trim().toUpperCase();
  const name = document.getElementById("playerNameInput").value.trim();
  const club = document.getElementById("playerClubInput").value;
  const category = document.getElementById("playerCategoryInput").value;
  const status = document.getElementById("playerStatusInput").value;
  const fee = Number.parseFloat(document.getElementById("playerFeeInput").value).toFixed(2);

  if (mode === "create") {
    createPlayerNode({ playerId, name, club, category, status, fee });
  } else {
    updatePlayerNode({ playerId, name, club, category, status, fee });
  }
}

/** CREATE: Adds a new <Player> node into <Players> in the XML DOM. */

/**
 * LECTURER NOTE: TASK 2 - CREATE
 * PURPOSE: Creates a real <Player> XML node, adds child elements and appends it to <Players>.
 * WHY IT MATTERS: This is XML DOM manipulation, not just adding a table row. UI is refreshed afterward.
 * WHERE TO CHANGE: Add/remove player XML fields here; also change updatePlayerNode(), renderPlayers(), form and Excel export.
 */
function createPlayerNode(data) {
  if (findPlayerById(data.playerId)) {
    showMessage(`Player ID ${data.playerId} already exists. Use a unique ID.`, "error");
    return;
  }

  const playersNode = xmlDoc.querySelector("Players");
  const player = xmlDoc.createElement("Player");
  player.setAttribute("PlayerID", data.playerId);
  player.appendChild(createTextElement("Name", data.name));
  player.appendChild(createTextElement("Club", data.club));
  player.appendChild(createTextElement("Category", data.category));
  player.appendChild(createTextElement("Status", data.status));
  player.appendChild(createTextElement("RegistrationFee", data.fee));
  playersNode.appendChild(player);

  autosaveBrowserCopy();
  refreshAllViews();
  document.getElementById("playerDialog").close();
  showMessage(`CREATE complete: ${data.playerId} was added to the XML DOM and browser-saved.`, "success");
}

/** UPDATE: Modifies child elements of an existing XML <Player> node. */

/**
 * LECTURER NOTE: TASK 2 - UPDATE
 * PURPOSE: Finds an existing XML <Player> node and changes its child element textContent.
 * WHY IT MATTERS: After modification, autosaveBrowserCopy() and refreshAllViews() preserve/display the change.
 * WHERE TO CHANGE: Add new editable fields here when the Player XML structure grows.
 */
function updatePlayerNode(data) {
  const player = findPlayerById(data.playerId);
  if (!player) {
    showMessage(`Player ${data.playerId} could not be updated because the XML node was not found.`, "error");
    return;
  }

  player.querySelector("Name").textContent = data.name;
  player.querySelector("Club").textContent = data.club;
  player.querySelector("Category").textContent = data.category;
  player.querySelector("Status").textContent = data.status;
  player.querySelector("RegistrationFee").textContent = data.fee;

  autosaveBrowserCopy();
  refreshAllViews();
  document.getElementById("playerDialog").close();
  showMessage(`UPDATE complete: ${data.playerId} was modified in the XML DOM and browser-saved.`, "success");
}

/** DELETE: Removes an existing <Player> node after confirmation. */

/**
 * LECTURER NOTE: TASK 2 - DELETE
 * PURPOSE: Finds the XML <Player> node, asks for confirmation, then removes that node from its XML parent.
 * WHY IT MATTERS: The confirmation step satisfies the destructive-action usability requirement.
 * WHERE TO CHANGE: Change confirmation wording here; do not remove confirmation unless required.
 */
function deletePlayerNode(playerId) {
  const player = findPlayerById(playerId);
  if (!player) {
    showMessage(`Player ${playerId} was not found in the XML DOM.`, "error");
    return;
  }

  const playerName = childText(player, "Name");
  const confirmed = window.confirm(`Delete ${playerId} - ${playerName}?\n\nThis removes the XML node from the current in-memory DOM.`);
  if (!confirmed) return;

  player.remove();
  autosaveBrowserCopy();
  refreshAllViews();
  showMessage(`DELETE complete: ${playerId} was removed from the XML DOM and browser-saved.`, "success");
}

// ------------------------------------------------------------
// SERIALIZE + PERSIST / SAVE
// ------------------------------------------------------------


/**
 * LECTURER NOTE: TASK 3 - DOWNLOAD UPDATED XML
 * PURPOSE: Serializes the current DOM and downloads it as pickleball_updated.xml.
 * WHY IT MATTERS: This is the clearest GitHub-Pages-compatible persistence method required by the assignment.
 * WHERE TO CHANGE: Change the output filename in this function.
 */
function exportUpdatedXml() {
  const xmlText = serializeCurrentXml();
  if (!xmlText) {
    showMessage("No XML DOM is loaded yet.", "error");
    return;
  }
  downloadTextFile("pickleball_updated.xml", xmlText, "application/xml;charset=utf-8");
  showMessage("XMLSerializer output downloaded as pickleball_updated.xml.", "success");
}


/**
 * LECTURER NOTE: TASK 3 - RELOAD PRESERVED XML
 * PURPOSE: Reads a user-selected XML file, validates basic project structure, then makes it the active xmlDoc.
 * WHY IT MATTERS: Demonstrates that exported CRUD changes can be reloaded and preserved.
 * WHERE TO CHANGE: If XML hierarchy changes, update the structure check in this function.
 */
async function importXmlFile(file) {
  if (!file) return;
  try {
    const xmlText = await file.text();
    const imported = parseXmlText(xmlText);

    // Basic project structure check before accepting the imported file.
    if (!imported.querySelector("PickleballTournament > Players") || !imported.querySelector("PickleballTournament > Matches")) {
      throw new Error("The XML is well-formed but does not match this PickleballTournament structure.");
    }

    xmlDoc = imported;
    currentDataSource = `Imported ${file.name}`;
    autosaveBrowserCopy();
    refreshAllViews();
    showMessage(`${file.name} imported and parsed successfully. Preserved CRUD changes are now active.`, "success");
  } catch (error) {
    console.error(error);
    showMessage(error.message, "error");
  } finally {
    document.getElementById("xmlImportInput").value = "";
  }
}


/**
 * LECTURER NOTE: RESET / DEMO HELPER
 * PURPOSE: Clears the localStorage copy and fetches the original XML again after confirmation.
 * WHY IT MATTERS: Useful during lecturer demo to return to a known clean dataset.
 * WHERE TO CHANGE: Change only if you want a different reset behavior.
 */
async function resetToOriginalXml() {
  const confirmed = window.confirm("Reset to the original pickleball.xml?\n\nThis clears the browser-saved modified copy.");
  if (!confirmed) return;

  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    await loadOriginalXml(false);
    showMessage("Browser-saved changes cleared. Original pickleball.xml reloaded.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

// ------------------------------------------------------------
// EXCEL EXPORT
// ------------------------------------------------------------


/**
 * LECTURER NOTE: EXTRA FEATURE - EXCEL EXPORT
 * PURPOSE: Reads current XML DOM values, builds three worksheets with SheetJS and downloads an .xlsx workbook.
 * WHY IT MATTERS: Excel is an extra reporting feature; it does NOT replace XML persistence.
 * WHERE TO CHANGE: Change workbook filename, column headings, sheets or exported fields in this function.
 */
function exportToExcel() {
  if (!xmlDoc) {
    showMessage("XML data is not loaded yet.", "error");
    return;
  }

  // SheetJS is loaded from CDN. The XML DOM is still the primary data source.
  if (typeof XLSX === "undefined") {
    showMessage("Excel library could not load. Check internet access and try again.", "error");
    return;
  }

  const tournament = xmlDoc.querySelector("Tournament");
  const tournamentRows = [
    ["Field", "Value"],
    ["TournamentID", childText(tournament, "TournamentID")],
    ["TournamentName", childText(tournament, "TournamentName")],
    ["Date", childText(tournament, "Date")],
    ["Venue", childText(tournament, "Venue")],
    ["Organiser", childText(tournament, "Organiser")]
  ];

  const playerRows = [["Player ID", "Player Name", "Club", "Category", "Registration Status", "Registration Fee (RM)"]];
  for (const player of getPlayerNodes()) {
    playerRows.push([
      player.getAttribute("PlayerID") || "",
      childText(player, "Name"),
      childText(player, "Club"),
      childText(player, "Category"),
      childText(player, "Status"),
      Number.parseFloat(childText(player, "RegistrationFee")) || 0
    ]);
  }

  const matchRows = [["Match ID", "Date", "Time", "Court", "Category", "Participant 1", "Participant 2", "Status", "Score", "Winner"]];
  for (const match of getMatchNodes()) {
    matchRows.push([
      match.getAttribute("MatchID") || "",
      childText(match, "Date"),
      childText(match, "Time"),
      childText(match, "Court"),
      childText(match, "Category"),
      childText(match, "Participant1"),
      childText(match, "Participant2"),
      childText(match, "Status"),
      childText(match, "Score"),
      childText(match, "Winner")
    ]);
  }

  const workbook = XLSX.utils.book_new();
  const tournamentSheet = XLSX.utils.aoa_to_sheet(tournamentRows);
  const playerSheet = XLSX.utils.aoa_to_sheet(playerRows);
  const matchSheet = XLSX.utils.aoa_to_sheet(matchRows);

  tournamentSheet["!cols"] = [{ wch: 20 }, { wch: 55 }];
  playerSheet["!cols"] = [{ wch: 12 }, { wch: 22 }, { wch: 30 }, { wch: 18 }, { wch: 20 }, { wch: 20 }];
  matchSheet["!cols"] = [{ wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 18 }, { wch: 28 }, { wch: 28 }, { wch: 14 }, { wch: 18 }, { wch: 28 }];

  XLSX.utils.book_append_sheet(workbook, tournamentSheet, "Tournament Info");
  XLSX.utils.book_append_sheet(workbook, playerSheet, "Players");
  XLSX.utils.book_append_sheet(workbook, matchSheet, "Matches");
  XLSX.writeFile(workbook, "Pickleball_Tournament_Data.xlsx");
  showMessage("Excel workbook exported from the current XML DOM.", "success");
}

// ------------------------------------------------------------
// NAVIGATION + THEME
// ------------------------------------------------------------


/**
 * LECTURER NOTE: SINGLE-PAGE NAVIGATION
 * PURPOSE: Shows one HTML section/view and hides the others; updates nav active state and URL hash.
 * WHY IT MATTERS: The project uses one index.html with five app-like views instead of five separate HTML files.
 * WHERE TO CHANGE: If adding a new page/view, add its section in index.html AND add it to the views object here.
 */
function showView(viewName) {
  const views = {
    dashboard: document.getElementById("dashboardView"),
    players: document.getElementById("playersView"),
    schedule: document.getElementById("scheduleView"),
    results: document.getElementById("resultsView"),
    dataTools: document.getElementById("dataToolsView")
  };

  if (!views[viewName]) viewName = "dashboard";

  for (const [name, view] of Object.entries(views)) {
    const active = name === viewName;
    view.hidden = !active;
    view.classList.toggle("active", active);
  }

  document.querySelectorAll(".nav-link").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });

  window.location.hash = viewName;
  document.getElementById("mainContent").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });

  document.getElementById("mainNav").classList.remove("open");
  document.getElementById("mobileNavButton").setAttribute("aria-expanded", "false");
}


/**
 * LECTURER NOTE: TASK 4 - TWO CSS THEMES
 * PURPOSE: Enables/disables css/theme2.css and remembers the selected theme.
 * WHY IT MATTERS: Court Light comes from style.css; Sunrise Rally overrides variables in theme2.css.
 * WHERE TO CHANGE: Change theme colors in CSS, not in this function.
 */
function applyTheme(themeName) {
  const themeLink = document.getElementById("themeStylesheet");
  const select = document.getElementById("themeSelect");
  const useSunrise = themeName === "sunrise";
  themeLink.disabled = !useSunrise;
  select.value = useSunrise ? "sunrise" : "court";
  try { localStorage.setItem(THEME_STORAGE_KEY, select.value); } catch (error) { console.warn(error); }
}

// ------------------------------------------------------------
// EVENTS
// ------------------------------------------------------------


/**
 * LECTURER NOTE: BUTTON / CONTROL WIRING
 * PURPOSE: Connects HTML controls to JavaScript functions using addEventListener.
 * WHY IT MATTERS: If a button exists but does nothing, check its ID here and in index.html.
 * WHERE TO CHANGE: When adding a new button, usually add its event listener here.
 */
function attachEvents() {
  document.querySelectorAll(".nav-link").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.view));
  });

  document.querySelectorAll("[data-view-jump]").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.viewJump));
  });

  document.getElementById("mobileNavButton").addEventListener("click", () => {
    const nav = document.getElementById("mainNav");
    const isOpen = nav.classList.toggle("open");
    document.getElementById("mobileNavButton").setAttribute("aria-expanded", String(isOpen));
  });

  document.getElementById("themeSelect").addEventListener("change", (event) => applyTheme(event.target.value));

  document.getElementById("playerSearch").addEventListener("input", renderPlayers);
  document.getElementById("categoryFilter").addEventListener("change", renderPlayers);
  document.getElementById("statusFilter").addEventListener("change", renderPlayers);
  document.getElementById("clubFilter").addEventListener("change", renderPlayers);
  document.getElementById("confirmedCategoryFilter").addEventListener("change", renderConfirmedCategoryPlayers);

  document.getElementById("clearFiltersButton").addEventListener("click", () => {
    document.getElementById("playerSearch").value = "";
    document.getElementById("categoryFilter").value = "";
    document.getElementById("statusFilter").value = "";
    document.getElementById("clubFilter").value = "";
    renderPlayers();
  });

  document.getElementById("addPlayerButton").addEventListener("click", openCreatePlayerDialog);
  document.getElementById("playerForm").addEventListener("submit", handlePlayerFormSubmit);
  document.getElementById("closePlayerDialogButton").addEventListener("click", () => document.getElementById("playerDialog").close());
  document.getElementById("cancelPlayerButton").addEventListener("click", () => document.getElementById("playerDialog").close());

  // Event delegation lets dynamically rendered Edit/Delete buttons work after each refresh.
  document.getElementById("playerTableBody").addEventListener("click", (event) => {
    const editButton = event.target.closest(".edit-player");
    const deleteButton = event.target.closest(".delete-player");
    if (editButton) openEditPlayerDialog(editButton.dataset.playerId);
    if (deleteButton) deletePlayerNode(deleteButton.dataset.playerId);
  });

  document.getElementById("exportXmlButton").addEventListener("click", exportUpdatedXml);
  document.getElementById("toolsExportXmlButton").addEventListener("click", exportUpdatedXml);
  document.getElementById("exportExcelButton").addEventListener("click", exportToExcel);
  document.getElementById("toolsExportExcelButton").addEventListener("click", exportToExcel);
  document.getElementById("xmlImportInput").addEventListener("change", (event) => importXmlFile(event.target.files[0]));
  document.getElementById("resetXmlButton").addEventListener("click", resetToOriginalXml);
  document.getElementById("refreshSerializerButton").addEventListener("click", () => {
    updateSerializerPreview();
    showMessage("XMLSerializer preview refreshed from the current XML DOM.", "info");
  });

  window.addEventListener("hashchange", () => {
    const requested = window.location.hash.replace("#", "");
    if (requested) showView(requested);
  });
}

// ------------------------------------------------------------
// START PROJECT
// ------------------------------------------------------------


/**
 * LECTURER NOTE: APPLICATION ENTRY POINT
 * PURPOSE: Attaches events, restores theme, loads XML and opens the requested view.
 * WHY IT MATTERS: Called once at the bottom of this file.
 * WHERE TO CHANGE: Keep this near the end so all referenced functions already exist.
 */
async function startApplication() {
  attachEvents();

  let savedTheme = "court";
  try { savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || "court"; } catch (error) { console.warn(error); }
  applyTheme(savedTheme);

  await initializeXmlData();

  const requestedView = window.location.hash.replace("#", "") || "dashboard";
  showView(requestedView);
}

startApplication();
