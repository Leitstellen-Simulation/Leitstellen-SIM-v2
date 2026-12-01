const DEFAULT_MAP_ID = "ils-regensburg-testversion-stadt-regensburg";
const MAP_TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const STATIC_MAPS = [
  { id: "ils-regensburg-testversion-stadt-regensburg", name: "ILS Regensburg (Testversion Stadt Regensburg)" },
  { id: "ils-regensburg-tisch-regensburg-alpha-version", name: "ILS Regensburg Tisch Regensburg (Alpha-Version)" }
];

const rdKeywords = window.rdKeywords || [];

function createEmptyCenter() {
  return {
    id: DEFAULT_MAP_ID,
    name: "Leitstelle",
    weather: "Wetter nicht verfuegbar",
    mapCenter: [49.00761514468197, 12.09749221801758],
    zoom: 14,
    stations: [],
    hospitals: [],
    poi: [],
    supportGroups: [],
    weightZones: [],
    callRates: normalizedCallRates()
  };
}

const state = {
  center: createEmptyCenter(),
  dispatcher: "Gast",
  minute: 0,
  absoluteMinute: 0,
  speed: 1,
  paused: false,
  pauseStartedAt: null,
  pendingCall: null,
  pendingCalls: [],
  osmLoad: null,
  startPreview: null,
  startPreviewLoad: null,
  audioContext: null,
  editingIncidentId: null,
  testIncidentDraft: null,
  selectedIncidentId: null,
  radioIncidentFilter: false,
  selectedVehicleId: null,
  incidentFilter: "emergency",
  incidents: [],
  vehicles: [],
  hasLocalRef: null,
  manvAvailable: false,
  timers: [],
  timeouts: [],
  lastClockTick: Date.now(),
  lastCallRateMinute: 0,
  lastUnplannedCallAbsoluteMinute: 0,
  editorPoints: [],
  editingMapPointId: null,
  selectedDialogVehicleIds: new Set(),
  selectedDialogGroupIds: new Set(),
  suggestedDialogGroupIds: new Set(),
  dialogVehicleTypeFilter: "all",
  dialogRoutes: new Map(),
  dialogTravelTimes: new Map(),
  dialogTravelTimeRequests: new Set(),
  showForeignVehiclesInDialog: false,
  showSupportGroupsInDialog: false,
  showForeignHospitalsInTransport: false,
  startupSyncHandled: false,
  lastForeignAvailabilityRoll: null,
  lastHospitalAvailabilityRoll: null,
  lastCallTemplateIndex: -1,
  recentCallTemplateIds: [],
  availableMaps: [],
  coveragePoints: [],
  pendingCoverageVehicleId: null,
  pendingCoverageGroupId: null,
  supportGroupStates: {},
  testMode: false,
  serverAvailable: false,
  systemStatus: {
    server: "unbekannt",
    routing: "unbekannt",
    weather: "unbekannt",
    geocoding: "unbekannt"
  },
  map: null,
  mapReady: false,
  stationMarkers: new Map(),
  layers: {
    hospitals: [],
    incidents: [],
    vehicles: [],
    routes: [],
    coverage: []
  }
};

const el = {
  startScreen: document.querySelector("#start-screen"),
  dispatchScreen: document.querySelector("#dispatch-screen"),
  shiftForm: document.querySelector("#shift-form"),
  centerSelect: document.querySelector("#center-select"),
  dispatcherName: document.querySelector("#dispatcher-name"),
  timeSelect: document.querySelector("#time-select"),
  startMapEditorButton: document.querySelector("#start-map-editor-button"),
  startIncidentEditorButton: document.querySelector("#start-incident-editor-button"),
  startMap: document.querySelector("#start-map"),
  startMapName: document.querySelector("#start-map-name"),
  startMapSummary: document.querySelector("#start-map-summary"),
  startMapCreator: document.querySelector("#start-map-creator"),
  startMapFeatures: document.querySelector("#start-map-features"),
  startMapStatus: document.querySelector("#start-map-status"),
  shiftMenu: document.querySelector("#shift-menu"),
  activeCenter: document.querySelector("#active-center"),
  operatorLabel: document.querySelector("#operator-label"),
  weatherLabel: document.querySelector("#weather-label"),
  mapResponderStations: document.querySelector("#map-responder-stations"),
  adminStatusBar: document.querySelector("#admin-status-bar"),
  map: document.querySelector("#map"),
  incidentList: document.querySelector("#incident-list"),
  incidentCount: document.querySelector("#incident-count"),
  callLog: document.querySelector("#call-log"),
  radioLog: document.querySelector("#radio-log"),
  radioIncidentFilter: document.querySelector("#radio-incident-filter"),
  callActions: document.querySelector("#call-actions"),
  vehicleList: document.querySelector("#vehicle-list"),
  answerButton: document.querySelector("#answer-button"),
  forwardButton: document.querySelector("#forward-button"),
  newCallButton: document.querySelector("#new-call-button"),
  testModeButton: document.querySelector("#test-mode-button"),
  adminModeButton: document.querySelector("#admin-mode-button"),
  speedSelect: document.querySelector("#speed-select"),
  slowOnIncomingCall: document.querySelector("#slow-on-incoming-call"),
  pauseButton: document.querySelector("#pause-button"),
  endShiftButton: document.querySelector("#end-shift-button"),
  editorButton: document.querySelector("#editor-button"),
  incidentEditorButton: document.querySelector("#incident-editor-button"),
  adminLoginDialog: document.querySelector("#admin-login-dialog"),
  adminLoginForm: document.querySelector("#admin-login-form"),
  adminLoginPassword: document.querySelector("#admin-login-password"),
  adminLoginError: document.querySelector("#admin-login-error"),
  closeAdminLoginDialog: document.querySelector("#close-admin-login-dialog"),
  cancelAdminLogin: document.querySelector("#cancel-admin-login"),
  transportDestinationDialog: document.querySelector("#transport-destination-dialog"),
  transportDestinationBody: document.querySelector("#transport-destination-body"),
  closeTransportDestinationDialog: document.querySelector("#close-transport-destination-dialog"),
  vehicleSort: document.querySelector("#vehicle-sort"),
  clockLabel: document.querySelector("#clock-label"),
  incidentDialog: document.querySelector("#incident-dialog"),
  incidentForm: document.querySelector("#incident-form"),
  incidentLocation: document.querySelector("#incident-location"),
  incidentKeyword: document.querySelector("#incident-keyword"),
  incidentKeywordOptions: document.querySelector("#incident-keyword-options"),
  incidentKeywordToggle: document.querySelector("#incident-keyword-toggle"),
  incidentSignal: document.querySelector("#incident-signal"),
  incidentSelectedTypes: document.querySelector("#incident-selected-types"),
  incidentAssignedTypes: document.querySelector("#incident-assigned-types"),
  incidentMissingTypes: document.querySelector("#incident-missing-types"),
  dispositionSuggestion: document.querySelector("#disposition-suggestion"),
  dispositionSuggestionText: document.querySelector("#disposition-suggestion-text"),
  applyDispositionSuggestion: document.querySelector("#apply-disposition-suggestion"),
  dispositionDeviation: document.querySelector("#disposition-deviation"),
  dispositionDeviationReasons: document.querySelector("#disposition-deviation-reasons"),
  dispositionDeviationReason: document.querySelector("#disposition-deviation-reason"),
  incidentCallTextButton: document.querySelector("#incident-call-text-button"),
  incidentCallTextPanel: document.querySelector("#incident-call-text-panel"),
  incidentCallText: document.querySelector("#incident-call-text"),
  incidentTargetInfo: document.querySelector("#incident-target-info"),
  incidentBookedTransportRow: document.querySelector("#incident-booked-transport-row"),
  incidentBookedTransportTime: document.querySelector("#incident-booked-transport-time"),
  incidentFw: document.querySelector("#incident-fw"),
  incidentPol: document.querySelector("#incident-pol"),
  incidentNote: document.querySelector("#incident-note"),
  incidentPatientConditions: document.querySelector("#incident-patient-conditions"),
  incidentMapButton: document.querySelector("#incident-map-button"),
  closeIncidentDialog: document.querySelector("#close-incident-dialog"),
  dialogVehicleList: document.querySelector("#dialog-vehicle-list"),
  dialogVehicleTools: document.querySelector("#dialog-vehicle-tools"),
  editorDialog: document.querySelector("#editor-dialog"),
  editorType: document.querySelector("#editor-type"),
  editorMapName: document.querySelector("#editor-map-name"),
  editorName: document.querySelector("#editor-name"),
  editorRtw: document.querySelector("#editor-rtw"),
  editorKtw: document.querySelector("#editor-ktw"),
  editorNef: document.querySelector("#editor-nef"),
  editorRef: document.querySelector("#editor-ref"),
  editorRth: document.querySelector("#editor-rth"),
  editorElrd: document.querySelector("#editor-elrd"),
  editorLat: document.querySelector("#editor-lat"),
  editorLng: document.querySelector("#editor-lng"),
  useMapCenterButton: document.querySelector("#use-map-center-button"),
  addMapPointButton: document.querySelector("#add-map-point-button"),
  editorPointList: document.querySelector("#editor-point-list"),
  newMapButton: document.querySelector("#new-map-button"),
  saveMapButton: document.querySelector("#save-map-button"),
  savedMapList: document.querySelector("#saved-map-list"),
  coverageDialog: document.querySelector("#coverage-dialog"),
  coverageList: document.querySelector("#coverage-list"),
  radioAlerts: document.querySelector("#radio-alerts"),
  mobileCallCount: document.querySelector("#mobile-call-count"),
  mobileRadioCount: document.querySelector("#mobile-radio-count"),
  mobileQueueCount: document.querySelector("#mobile-queue-count"),
  dispatchQueue: document.querySelector("#dispatch-queue"),
  dispatchQueueList: document.querySelector("#dispatch-queue-list"),
  dispatchQueueCount: document.querySelector("#dispatch-queue-count"),
  dispatchQueueEmpty: document.querySelector("#dispatch-queue-empty"),
  dispatchQueueScroll: document.querySelector("#dispatch-queue-scroll"),
  callDispositionDialog: document.querySelector("#call-disposition-dialog"),
  callDispositionClose: document.querySelector("#call-disposition-close"),
  callDispositionText: document.querySelector("#call-disposition-text"),
  callDispositionNumber: document.querySelector("#call-disposition-number"),
  callDispositionTimer: document.querySelector("#call-disposition-timer"),
  callFwButton: document.querySelector("#call-fw-button"),
  callPolButton: document.querySelector("#call-pol-button"),
  callAendButton: document.querySelector("#call-aend-button"),
  callRejectButton: document.querySelector("#call-reject-button"),
  callMapButton: document.querySelector("#call-map-button"),
  callCreateButton: document.querySelector("#call-create-button")
};

// A running lobby can still serve the previous HTML until its next restart.
const clockHeading = document.querySelector(".dispatch-queue-heading");
if (clockHeading && el.clockLabel && el.clockLabel.parentElement !== clockHeading) {
  clockHeading.prepend(el.clockLabel);
  el.clockLabel.title = "Simulationszeit";
}

el.mapResponderStations.addEventListener("change", renderMap);
el.shiftForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await startShift();
});
el.centerSelect.addEventListener("change", updateStartMapPreview);
document.addEventListener("pointerdown", (event) => {
  if (el.shiftMenu.open && !el.shiftMenu.contains(event.target)) el.shiftMenu.open = false;
});
el.shiftMenu.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !el.shiftMenu.open) return;
  event.preventDefault();
  el.shiftMenu.open = false;
  el.shiftMenu.querySelector("summary").focus();
});
document.querySelector("#dispatch-queue-back").addEventListener("click", () => scrollDispatchQueue(-1));
document.querySelector("#dispatch-queue-forward").addEventListener("click", () => scrollDispatchQueue(1));

el.answerButton.addEventListener("click", answerCall);
el.forwardButton.addEventListener("click", forwardCall);
document.querySelectorAll("[data-dispatch-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = document.getElementById(button.dataset.dispatchPanel);
    if (panel) {
      panel.scrollIntoView({ block: "start" });
      panel.focus({ preventScroll: true });
    }
  });
});
el.newCallButton.addEventListener("click", receiveCall);
initAdvancedAdmin();
el.testModeButton?.addEventListener("click", toggleTestMode);
el.adminModeButton.addEventListener("click", enableAdminMode);
el.adminLoginForm?.addEventListener("submit", handleAdminLoginSubmit);
el.closeAdminLoginDialog?.addEventListener("click", closeAdminLoginDialog);
el.cancelAdminLogin?.addEventListener("click", closeAdminLoginDialog);
el.startMapEditorButton?.addEventListener("click", openEditor);
el.startIncidentEditorButton?.addEventListener("click", openIncidentEditor);
el.callFwButton.addEventListener("click", () => referPendingCall("FW"));
el.callPolButton.addEventListener("click", () => referPendingCall("POL"));
el.callAendButton.addEventListener("click", () => referPendingCall("AEND"));
el.callRejectButton.addEventListener("click", rejectPendingCall);
el.callMapButton.addEventListener("click", showPendingCallOnMap);
el.callCreateButton.addEventListener("click", () => {
  openIncidentDialog();
  el.callDispositionDialog.close();
});
el.callDispositionDialog.addEventListener("close", handleCallDispositionClosed);
el.incidentDialog.addEventListener("close", () => {
  state.testIncidentDraft = null;
  hideIncidentCallText();
  if (el.dispositionDeviation.open) el.dispositionDeviation.close("cancel");
  updateCallControls();
});
el.transportDestinationDialog?.addEventListener("close", renderDispatchQueue);
el.callDispositionClose?.addEventListener("click", () => {
  if (el.callDispositionDialog.open) el.callDispositionDialog.close("cancel");
});
el.speedSelect.addEventListener("change", setSpeed);
try {
  el.slowOnIncomingCall.checked = localStorage.getItem("dispatchsim.slowOnIncomingCall") !== "false";
} catch {
  // Keep the default when browser storage is unavailable.
}
el.slowOnIncomingCall.addEventListener("change", () => {
  try {
    localStorage.setItem("dispatchsim.slowOnIncomingCall", String(el.slowOnIncomingCall.checked));
  } catch {
    // The setting still applies to the current session.
  }
});
el.pauseButton.addEventListener("click", togglePause);
el.endShiftButton.addEventListener("click", endShift);
el.editorButton.addEventListener("click", openEditor);
el.incidentEditorButton.addEventListener("click", openIncidentEditor);
const coverageButton = document.createElement("button");
coverageButton.type = "button";
coverageButton.textContent = "Gebietsabsicherung";
coverageButton.addEventListener("click", openCoverageDialog);
document.querySelector(".map-panel-controls")?.prepend(coverageButton);
el.closeTransportDestinationDialog?.addEventListener("click", () => el.transportDestinationDialog?.close());
el.vehicleSort.addEventListener("change", renderVehicles);
el.radioIncidentFilter.addEventListener("click", () => {
  state.radioIncidentFilter = !state.radioIncidentFilter;
  renderRadioIncidentFilter();
});
el.applyDispositionSuggestion.addEventListener("click", applyDispositionSuggestion);
el.incidentMapButton.addEventListener("click", showPendingCallOnMap);
el.closeIncidentDialog?.addEventListener("click", () => {
  if (el.incidentDialog.open) el.incidentDialog.close("cancel");
});
el.incidentForm.addEventListener("submit", submitIncidentDialog);
el.incidentCallTextPanel.addEventListener("beforetoggle", (event) => {
  if (event.newState === "open") positionIncidentCallText();
});
el.incidentCallTextPanel.addEventListener("toggle", (event) => {
  if (event.newState === "open") positionIncidentCallText();
});
window.addEventListener("resize", () => {
  for (const dialog of [el.incidentDialog, el.callDispositionDialog]) {
    if (dialog.open && dialog.classList.contains("floating-dialog")) positionFloatingDialog(dialog);
  }
  if (el.incidentCallTextPanel.matches(":popover-open")) positionIncidentCallText();
});
el.incidentKeyword.addEventListener("change", renderDispositionSuggestion);
el.incidentKeyword.addEventListener("focus", () => showKeywordOptions(el.incidentKeyword.value));
el.incidentKeyword.addEventListener("input", () => {
  populateKeywordSelectGrouped(el.incidentKeyword.value);
  showKeywordOptions(el.incidentKeyword.value);
  renderDispositionSuggestion();
});
el.incidentKeywordToggle?.addEventListener("click", () => {
  if (el.incidentKeywordOptions.hidden) showKeywordOptions(el.incidentKeyword.value);
  else hideKeywordOptions();
});
document.addEventListener("pointerdown", (event) => {
  if (!event.target.closest(".keyword-field")) hideKeywordOptions();
});
document.querySelectorAll(".signal-option").forEach((button) => {
  button.addEventListener("click", () => setIncidentSignal(button.dataset.signal));
});
el.editorType.addEventListener("change", updateEditorVehicleControls);
el.useMapCenterButton.addEventListener("click", fillEditorFromMapCenter);
el.addMapPointButton.addEventListener("click", addEditorPoint);
el.newMapButton.addEventListener("click", createBlankMap);
el.saveMapButton.addEventListener("click", saveCurrentMap);
makeDialogDraggable(el.incidentDialog);
makeDialogDraggable(el.callDispositionDialog);

populateKeywordSelectGrouped();
void appMods.discover();
loadCenterOptions().then(startFromStartupOptions);

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    state.incidentFilter = button.dataset.filter;
    document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"));
    button.classList.add("active");
    renderIncidents();
  });
});

async function startShift() {
  const startButton = el.shiftForm.querySelector("button[type='submit']");
  const label = document.querySelector("#shift-start-label");
  if (startButton.disabled) return;
  startButton.disabled = true;
  label.textContent = "Karte wird geladen …";
  try {
    await initializeShift();
  } finally {
    startButton.disabled = false;
    label.textContent = "Schicht starten";
  }
}

async function initializeShift() {
  const options = startupOptions();
  const mapId = el.centerSelect.value;
  const [selectedMap, incidentCatalog] = await Promise.all([loadSelectedMap(mapId), loadIncidentCatalog()]);
  const overview = selectedMap || (mapId !== DEFAULT_MAP_ID && await loadSelectedMap(DEFAULT_MAP_ID));
  state.center = overview?.map || createEmptyCenter();
  state.center.callRates = normalizedCallRates(state.center.callRates);
  state.incidentCatalog = incidentCatalog;
  ensureHospitalDepartments(state.center);
  state.center.supportGroups ||= [];
  state.center.stations = state.center.stations.concat((state.center.supportStations || []).map((station) => ({
    ...station, supportStation: true, vehicles: {}
  })));
  state.center.weightZones ||= [];
  ensurePoiCatalog(state.center);
  state.coveragePoints = buildCoveragePoints(state.center);
  state.dispatcher = el.dispatcherName.value.trim() || "Gast";
  state.minute = startingMinute(el.timeSelect.value);
  state.absoluteMinute = state.minute;
  state.incidents = [];
  state.pendingCall = null;
  state.pendingCalls = [];
  state.rejectedCallCount = 0;
  document.querySelector("#rejected-calls-achievement")?.remove();
  state.editingIncidentId = null;
  state.testIncidentDraft = null;
  state.adminMode = false;
  state.testMode = false;
  state.pendingCoverageVehicleId = null;
  state.pendingCoverageGroupId = null;
  state.selectedIncidentId = null;
  state.incidentToRevealId = null;
  state.selectedDialogVehicleIds = new Set();
  state.showForeignVehiclesInDialog = false;
  state.showForeignHospitalsInTransport = false;
  state.lastForeignAvailabilityRoll = null;
  state.lastHospitalAvailabilityRoll = null;
  state.recentCallTemplateIds = [];
  state.supportGroupStates = {};
  state.systemStatus.routing = "unbekannt";
  state.systemStatus.weather = "unbekannt";
  state.systemStatus.geocoding = "unbekannt";
  cancelAllScheduledTimeouts();
  state.paused = false;
  state.pauseStartedAt = null;
  el.pauseButton.textContent = "Pause";
  state.speed = Number(el.speedSelect.value) || 1;
  state.lastClockTick = Date.now();
  state.lastCallRateMinute = Math.floor(state.absoluteMinute);
  state.lastUnplannedCallAbsoluteMinute = state.lastCallRateMinute;
  state.vehicles = seedVehicles(state.center);
  state.manvAvailable = false;
  const modWarnings = await appMods.start(state.center.id);
  state.manvAvailable = appMods.isActive("manv");
  if (!state.manvAvailable) {
    state.vehicles = state.vehicles.filter((vehicle) => !isManvOnlyVehicleType(vehicle.type));
    state.center.supportGroups = supportGroupsWithoutManv(state.center.supportGroups);
  }
  state.hasLocalRef = hasConfiguredLocalRef(state.vehicles);
  initializeHospitalAvailabilityStates();
  rollForeignVehicleAvailability(true);
  initializeShiftStatesForStart();

  el.activeCenter.textContent = state.center.name;
  el.operatorLabel.textContent = state.dispatcher;
  el.shiftMenu.open = false;
  el.weatherLabel.textContent = state.center.weather;
  updateCurrentWeather();
  checkCriticalServices();
  state.startPreviewLoad?.abort();
  state.startPreviewLoad = null;
  el.startScreen.classList.add("hidden");
  el.dispatchScreen.classList.remove("hidden");
  document.body.classList.add("dispatch-active");
  clearLogs();
  state.adminMode = options.admin;
  state.testMode = options.test;
  updateAdminControls();
  updateCallControls();
  logCall("Schicht gestartet. Telefon ist frei.", "call");
  logRadio("Dienstplan geladen, einsatzbereite Fahrzeuge sind verfuegbar.", "radio");
  rollHospitalAvailability(true);
  initMap();
  renderAll();
  if (overview?.osmRevision) loadShiftOsmData(overview);
  modWarnings.forEach((warning) => logCall(warning, "warn"));
  state.lastClockTick = Date.now();
  appMods.begin();
  startClock();
}

async function loadShiftOsmData(overview) {
  const controller = new AbortController();
  state.osmLoad = controller;
  try {
    const osmData = await fetchMapOsmData(overview, { signal: controller.signal });
    if (state.osmLoad === controller) state.center.osmData = osmData;
  } catch (error) {
    if (state.osmLoad === controller) logCall(`${error.message} Einsatzorte werden ohne OSM-Pools erzeugt.`, "warn");
  } finally {
    if (state.osmLoad === controller) state.osmLoad = null;
  }
}

function startupOptions() {
  const params = new URLSearchParams(window.location.search);
  const preset = String(params.get("preset") || "").toLowerCase();
  if (preset === "admin-test") {
    return {
      admin: true,
      test: true,
      autostart: true
    };
  }
  return {
    admin: startupFlag(params.get("admin")),
    test: startupFlag(params.get("test")),
    autostart: startupFlag(params.get("autostart"))
  };
}

function startupFlag(value) {
  return ["1", "true", "yes", "ja", "on"].includes(String(value || "").toLowerCase());
}

function startFromStartupOptions() {
  if (!startupOptions().autostart || !el.startScreen || el.startScreen.classList.contains("hidden")) return;
  if (!el.dispatcherName.value.trim()) el.dispatcherName.value = "Admin";
  startShift();
}

async function loadCenterOptions() {
  const fallback = STATIC_MAPS;
  try {
    const response = await fetch("/api/maps");
    if (!response.ok) throw new Error("map list unavailable");
    const maps = await response.json();
    if (!Array.isArray(maps)) throw new Error("invalid map list");
    state.availableMaps = maps;
    state.serverAvailable = true;
    state.systemStatus.server = "online";
  } catch {
    state.availableMaps = fallback;
    state.serverAvailable = false;
    state.systemStatus.server = "fallback";
  }
  updateServerDependentControls();
  renderAdminStatusBar();

  const previousValue = el.centerSelect.value;
  el.centerSelect.innerHTML = "";
  state.availableMaps.forEach((map) => {
    const option = document.createElement("option");
    option.value = map.id || DEFAULT_MAP_ID;
    option.textContent = map.name || map.id || "Leitstelle";
    el.centerSelect.append(option);
  });
  const defaultId = state.availableMaps.find((map) => map.id === DEFAULT_MAP_ID)?.id
    || state.availableMaps[0]?.id
    || "";
  el.centerSelect.value = state.availableMaps.some((map) => map.id === previousValue) ? previousValue : defaultId;
  appMods.renderChoices();
  el.shiftForm.querySelector("button[type='submit']").disabled = !state.availableMaps.length;
  if (!startupOptions().autostart) updateStartMapPreview();
  if (!state.startupSyncHandled && state.serverAvailable) {
    state.startupSyncHandled = true;
    await handleStartupSyncPrompts();
  }
}

async function updateStartMapPreview() {
  const mapId = el.centerSelect.value;
  el.startMapName.textContent = el.centerSelect.selectedOptions[0]?.textContent || "Leitstelle";
  el.startMapSummary.textContent = "";
  el.startMapCreator.hidden = true;
  el.startMapFeatures.replaceChildren();
  el.startMapFeatures.hidden = true;
  state.startPreviewLoad?.abort();
  const controller = new AbortController();
  state.startPreviewLoad = controller;
  el.startMapStatus.textContent = "Kartenvorschau wird geladen …";
  el.startMapStatus.hidden = false;
  const overview = await loadSelectedMap(mapId, { signal: controller.signal });
  if (state.startPreviewLoad !== controller) return;
  state.startPreviewLoad = null;
  if (!overview?.map) {
    el.startMapStatus.textContent = "Kartenvorschau nicht verfügbar.";
    return;
  }

  const map = overview.map;
  const creator = typeof map.creator === "string" ? map.creator.trim() : "";
  el.startMapCreator.textContent = creator ? `Erstellt von ${creator}` : "";
  el.startMapCreator.hidden = !creator;
  updateStartMapFeatures(map, mapId);
  if (typeof L === "undefined") {
    el.startMapStatus.textContent = "Kartenvorschau nicht verfügbar.";
    return;
  }
  if (!state.startPreview) {
    const leaflet = L.map(el.startMap, {
      zoomControl: false, dragging: false, keyboard: false, scrollWheelZoom: false,
      touchZoom: false, doubleClickZoom: false, boxZoom: false
    });
    L.tileLayer(MAP_TILES, { maxZoom: 19, attribution: "Tiles &copy; Esri, HERE, Garmin, FAO, NOAA, USGS" }).addTo(leaflet);
    state.startPreview = { leaflet, layers: L.layerGroup().addTo(leaflet) };
  }
  const { leaflet, layers } = state.startPreview;
  layers.clearLayers();
  leaflet.invalidateSize({ pan: false });
  const bounds = L.latLngBounds([]);
  if (map.coverageGeoJson) {
    const coverage = L.geoJSON(map.coverageGeoJson, {
      interactive: false, style: { color: "#287596", weight: 2, fillOpacity: .1 }
    }).addTo(layers);
    bounds.extend(coverage.getBounds());
  }
  const stations = (map.stations || []).filter((point) => !point.foreign);
  const hospitals = (map.hospitals || []).filter((point) => !point.foreign);
  for (const [points, color] of [[stations, "#14765e"], [hospitals, "#256397"]]) {
    for (const point of points) {
      if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
      const position = [point.lat, point.lng];
      bounds.extend(position);
      L.circleMarker(position, { radius: 5, color: "white", weight: 1.5, fillColor: color, fillOpacity: 1, interactive: false }).addTo(layers);
    }
  }
  if (bounds.isValid()) leaflet.fitBounds(bounds, { padding: [24, 24], maxZoom: 13, animate: false });
  else leaflet.setView(map.mapCenter || [49.01, 12.1], map.zoom || 12);
  state.startPreview.mapId = mapId;
  el.startMapSummary.textContent = `${stations.length} ${stations.length === 1 ? "Wache" : "Wachen"} · ${hospitals.length} ${hospitals.length === 1 ? "Klinik" : "Kliniken"}`;
  el.startMapStatus.hidden = true;
}

function updateStartMapFeatures(map, mapId) {
  const badges = el.startMapFeatures;
  const appendBadge = (name) => {
    const badge = document.createElement("span");
    badge.textContent = name;
    badges.append(badge);
    badges.hidden = false;
    return badge;
  };
  if (hasConfiguredLocalRef(seedVehicles(map))) appendBadge("REF");
  if (map.tnaEnabled === true) appendBadge("TNA");
  // Keep the asynchronous MANV result tied to this preview, including A → B → A.
  const previewToken = document.createComment("");
  badges.append(previewToken);
  appMods.discover().then(() => {
    if (el.centerSelect.value === mapId && previewToken.parentNode === badges
        && appMods.configuredForMap("manv", map)) appendBadge("MANV");
    previewToken.remove();
  });
}

async function handleStartupSyncPrompts() {
  let changedMaps = false;
  let changedIncidents = false;
  try {
    const response = await fetch("/api/startup-sync");
    if (!response.ok) return;
    const sync = await response.json();
    if (sync?.incidentMerge && sync.incidentMerge.added !== "initial") {
      const added = Number(sync.incidentMerge.added) || 0;
      const updated = Number(sync.incidentMerge.updated) || 0;
      if (added || updated) {
        console.log(`Einsatzkatalog aktualisiert: ${added} neue, ${updated} aktualisierte Einsaetze.`);
        changedIncidents = true;
      }
    }
    for (const conflict of sync?.mapConflicts || []) {
      const name = conflict.bundledName || conflict.localName;
      const action = await requestStartupSyncChoice({
        title: "Karten-Synchronisierung",
        heading: conflict.localDeleted ? `Lokal gelöschte Karte „${name}“` : `Zwei Versionen für „${conflict.localName}“`,
        message: `Die Installation enthält eine abweichende Version der Karte „${name}“.`,
        actions: conflict.localDeleted ? [
          { value: "lokal", label: "Gelöscht lassen" },
          { value: "neu", label: "Aus der Installation wiederherstellen" }
        ] : [
          { value: "lokal", label: "Lokal behalten", hint: "Deine lokale Karte bleibt unverändert." },
          { value: "neu", label: "Installierte Version übernehmen", hint: "Die installierte Karte ersetzt deine lokale Version." },
          { value: "beide", label: "Beide behalten", hint: "Die installierte Version wird als zusätzliche Karte angelegt." }
        ]
      });
      if (!action) continue;
      const saved = await fetch("/api/startup-sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "map", id: conflict.id, file: conflict.file, action })
      });
      if (!saved.ok) throw new Error("Kartenauswahl konnte nicht gespeichert werden.");
      if (action !== "lokal") changedMaps = true;
    }
    for (const conflict of sync?.incidentConflicts || []) {
      const title = conflict.bundledTitle || conflict.localTitle;
      const action = await requestStartupSyncChoice({
        title: "Einsatzkatalog-Synchronisierung",
        heading: conflict.localDeleted ? `Lokal gelöschter Einsatz „${title}“` : `Zwei Versionen für „${conflict.localTitle}“`,
        message: `Die Installation enthält eine abweichende Version des Einsatzes „${title}“.`,
        actions: conflict.localDeleted ? [
          { value: "lokal", label: "Gelöscht lassen" },
          { value: "neu", label: "Aus der Installation wiederherstellen" }
        ] : [
          { value: "lokal", label: "Lokal behalten", hint: "Dein lokaler Einsatz bleibt unverändert." },
          { value: "neu", label: "Installierte Version übernehmen", hint: "Der installierte Einsatz ersetzt deine lokale Version." },
          { value: "beide", label: "Beide behalten", hint: "Der installierte Einsatz wird als Kopie ergänzt." }
        ]
      });
      if (!action) continue;
      const saved = await fetch("/api/startup-sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "incident", id: conflict.id, action })
      });
      if (!saved.ok) throw new Error("Einsatzauswahl konnte nicht gespeichert werden.");
      if (action !== "lokal") changedIncidents = true;
    }
    if (changedMaps) await reloadMapOptionsAfterSync();
    if (changedIncidents) state.incidentCatalog = await loadIncidentCatalog();
  } catch (error) {
    console.warn("Startup-Synchronisierung nicht verfuegbar", error);
  }
}

function requestStartupSyncChoice({ title, heading, message, defaultAction = "lokal", actions = [] }) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "modal small-modal startup-sync-dialog";
    const form = document.createElement("form");
    form.method = "dialog";
    form.className = "modal-card startup-sync-card";
    const header = document.createElement("header");
    header.className = "modal-header";
    header.innerHTML = `<h2>${escapeHtml(title || "Synchronisierung")}</h2>`;
    const body = document.createElement("div");
    body.className = "modal-body startup-sync-body";
    body.innerHTML = `
      <strong>${escapeHtml(heading || "Neue gebuendelte Version gefunden")}</strong>
      <p>${escapeHtml(message || "Wie soll die lokale Datei synchronisiert werden?")}</p>
    `;
    const actionBox = document.createElement("div");
    actionBox.className = "startup-sync-actions";
    actions.forEach((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.value = action.value;
      button.className = action.value === defaultAction ? "primary-action" : "";
      button.autofocus = action.value === defaultAction;
      button.innerHTML = `<strong>${escapeHtml(action.label)}</strong>${action.hint ? `<small>${escapeHtml(action.hint)}</small>` : ""}`;
      button.addEventListener("click", () => {
        cleanup(action.value);
      });
      actionBox.append(button);
    });
    body.append(actionBox);
    form.append(header, body);
    dialog.append(form);
    document.body.append(dialog);
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      cleanup(null);
    });
    dialog.addEventListener("close", () => cleanup(null), { once: true });
    const cleanup = (value) => {
      if (!dialog.isConnected) return;
      dialog.remove();
      resolve(value);
    };
    showDialog(dialog);
  });
}

async function reloadMapOptionsAfterSync() {
  const previousHandled = state.startupSyncHandled;
  state.startupSyncHandled = true;
  await loadCenterOptions();
  state.startupSyncHandled = previousHandled;
}

function initializeShiftStatesForStart() {
  state.vehicles.forEach((vehicle) => {
    const inShift = vehicleInShift(vehicle);
    const canShiftChange = vehicleCanShiftChangeAtStation(vehicle);
    vehicle.shiftWarning = !inShift && vehicle.status !== 6 && !canShiftChange;
    if (!inShift && canShiftChange) {
      vehicle.status = 6;
      vehicle.statusText = "ausser Dienst";
      vehicle.radioStatus = null;
      vehicle.radioMessage = "";
      vehicle.awaitingSpeechPrompt = false;
    }
    if (inShift && vehicle.status === 6 && !vehicle.status6Reason && !vehicle.foreign) {
      vehicle.status = 2;
      vehicle.statusText = "auf Wache";
      vehicle.radioStatus = null;
      vehicle.radioMessage = "";
      vehicle.awaitingSpeechPrompt = false;
    }
  });
}

function updateServerDependentControls() {
  [el.editorButton, el.incidentEditorButton, el.startMapEditorButton, el.startIncidentEditorButton].forEach((button) => {
    if (!button) return;
    button.disabled = !state.serverAvailable;
    button.title = state.serverAvailable ? "" : "Nur mit laufendem Hintergrundserver verfügbar.";
  });
}

async function enableAdminMode() {
  if (state.adminMode) {
    state.adminMode = false;
    updateAdminControls();
    return;
  }
  openAdminLoginDialog();
}

function openAdminLoginDialog() {
  if (!el.adminLoginDialog) return;
  if (el.adminLoginPassword) el.adminLoginPassword.value = "";
  if (el.adminLoginError) {
    el.adminLoginError.hidden = true;
    el.adminLoginError.textContent = "";
  }
  showDialog(el.adminLoginDialog);
  setTimeout(() => el.adminLoginPassword?.focus(), 0);
}

function closeAdminLoginDialog() {
  if (el.adminLoginDialog?.open) el.adminLoginDialog.close();
}

async function handleAdminLoginSubmit(event) {
  event.preventDefault();
  const password = el.adminLoginPassword?.value || "";
  if (!password || !(await verifyAdminPassword(password))) {
    if (el.adminLoginError) {
      el.adminLoginError.textContent = "Falsches Passwort oder Hintergrundserver nicht erreichbar.";
      el.adminLoginError.hidden = false;
    }
    logRadio("Debug-Menü: falsches Passwort.", "admin");
    return;
  }
  closeAdminLoginDialog();
  state.adminMode = true;
  updateAdminControls();
  logRadio("Debug-Menü aktiviert.", "admin");
}

async function verifyAdminPassword(password) {
  try {
    const response = await fetch("/api/admin-login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password })
    });
    if (!response.ok) return false;
    return Boolean((await response.json()).ok);
  } catch {
    state.serverAvailable = false;
    updateServerDependentControls();
    return false;
  }
}

function updateAdminControls() {
  document.querySelectorAll(".admin-only").forEach((node) => {
    node.hidden = !state.adminMode;
  });
  document.querySelector("#advanced-admin-button").hidden = !canUseAdvancedAdmin();
  el.adminModeButton.textContent = state.adminMode ? "Debug aktiv" : "Debug";
  updateTestModeButton();
  renderAdminStatusBar();
}

function renderAdminStatusBar() {
  if (!el.adminStatusBar) return;
  el.adminStatusBar.hidden = !state.adminMode;
  if (!state.adminMode) return;
  const mapStatus = state.mapReady ? "online" : "fallback";
  const vehiclesStatus = state.vehicles?.length ? `${state.vehicles.length} Fzg` : "keine Fzg";
  const callChanceStatus = adminCallChanceStatus();
  const items = [
    ["Server", state.systemStatus.server],
    ["Routing", state.systemStatus.routing],
    ["Wetter", state.systemStatus.weather],
    ["Geocoding", state.systemStatus.geocoding],
    ["Karte", mapStatus],
    ["Fahrzeuge", vehiclesStatus],
    ["Anruf", callChanceStatus]
  ];
  const selectedIncident = state.incidents.find((incident) => incident.id === state.selectedIncidentId);
  const patientDetails = adminPatientStateDetails(selectedIncident);
  el.adminStatusBar.innerHTML = items.map(([label, value]) => {
    const tone = value === "online" || /Fzg$/.test(value) ? "ok" : value === "unbekannt" ? "neutral" : "warn";
    return `<span class="admin-status-chip ${tone}"><b>${escapeHtml(label)}:</b> ${escapeHtml(value)}</span>`;
  }).join("") + (patientDetails ? `<span class="admin-patient-status">${escapeHtml(patientDetails)}</span>` : "");
}

function adminCallChanceStatus() {
  if (typeof currentCallChanceInfo !== "function") return "unbekannt";
  const info = currentCallChanceInfo();
  const total = Math.round(info.callChance * 1000) / 10;
  const bonus = Math.round(info.idleBonus * 1000) / 10;
  const emergency = Math.round(info.emergencyShare * 100);
  const transport = Math.round(info.transportShare * 100);
  const regular = `${formatGermanPercent(total)}%/min inkl. +${formatGermanPercent(bonus)}% Bonus (${emergency}% N / ${transport}% T)`;
  if (!appMods.isActive("manv")) return regular;
  const block = Math.floor(state.minute / 360) % modScenarioWindows.length;
  const { chanceByBlock } = normalizeModScenarioConfig(state.center.modScenarios?.manv);
  const manv = state.testMode
    ? "MANV-Automatik pausiert"
    : `MANV ${formatGermanPercent(chanceByBlock[block])}% pro Stunde · ${modScenarioWindows[block]}`;
  return `${regular} · ${manv}`;
}

function formatGermanPercent(value) {
  return String(value).replace(".", ",");
}

function adminPatientStateDetails(incident) {
  const patients = incident?.patient?.patients || [];
  if (!patients.length || typeof patientConditionPercent !== "function") return "";
  return patients.map((patient) => adminPatientStateText(patient, incident)).join("   |   ");
}

function adminPatientStateText(patient, incident) {
  if (patient.deceased) return `${patient.label || "Pat"} verstorben`;
  const labels = {
    "planned-transport": "planbar",
    stable: "stabil",
    "potential-critical": "pot. kritisch",
    critical: "kritisch",
    reanimation: "Reanimation"
  };
  const condition = Math.round(patientConditionPercent(patient, incident) * 100);
  const parts = [`${patient.label || "Pat"} ${condition}%`, labels[patient.acuity] || patient.acuity || "unbekannt"];
  if (Number.isFinite(patient.conditionStartPercent)) parts.push(`Start ${Math.round(patient.conditionStartPercent * 100)}%`);
  if (Number.isFinite(patient.deteriorationPerMinute) && patient.deteriorationPerMinute > 0) {
    const rate = typeof dynamicDeteriorationRate === "function" ? dynamicDeteriorationRate(patient, incident) : patient.deteriorationPerMinute;
    parts.push(`Abfall ${(rate * 100).toFixed(2).replace(".", ",")}%/min`);
  }
  if (patient.acuity === "reanimation" && Number.isFinite(patient.reanimationSurvivalChance)) {
    const reaRate = typeof reanimationDeteriorationRate === "function" ? reanimationDeteriorationRate(patient) : null;
    parts.push(`Rea ${Math.round(patient.reanimationSurvivalChance * 100)}%`);
    if (Number.isFinite(reaRate)) parts.push(`Rea-Abfall ${(reaRate * 100).toFixed(1).replace(".", ",")}%/min`);
  }
  const startedAt = patient.conditionStartedAt ?? incident?.createdAtAbsoluteMinute ?? incident?.createdAtMinute;
  if (Number.isFinite(startedAt) && typeof simMinuteNow === "function") parts.push(`${Math.max(0, Math.floor(simMinuteNow() - startedAt))} min`);
  return parts.join(" | ");
}

function toggleTestMode() {
  state.testMode = !state.testMode;
  updateTestModeButton();
  updateCallControls();
  logRadio(`Testbetrieb ${state.testMode ? "aktiviert: automatische Anrufe pausiert" : "deaktiviert: automatische Anrufe aktiv"}.`, "admin");
}

function supportGroupState(groupId) {
  state.supportGroupStates ||= {};
  state.supportGroupStates[groupId] ||= {
    status: "bereit",
    pending: 0,
    activeVehicleIds: [],
    lockedUntilAbsoluteMinute: null
  };
  return state.supportGroupStates[groupId];
}

function updateTestModeButton() {
  if (!el.testModeButton) return;
  el.testModeButton.textContent = state.testMode ? "Testbetrieb an" : "Testbetrieb aus";
  el.testModeButton.classList.toggle("active", Boolean(state.testMode));
}

function ensureHospitalDepartments(center) {
  const defaults = {
    "kh-ukr": ["cardiology", "neurology", "trauma", "pediatrics", "obstetrics", "internal", "stroke", "icu"],
    "kh-barmherzige": ["cardiology", "neurology", "trauma", "internal", "stroke", "icu"],
    "kh-st-josef": ["cardiology", "internal", "obstetrics"],
    "kh-st-hedwig": ["pediatrics", "obstetrics"],
    "kh-medbo": ["psychiatry"]
  };
  center.hospitals.forEach((hospital) => {
    hospital.departments = (hospital.departments || defaults[hospital.id] || ["internal"]).map(normalizeDepartmentKey);
    hospital.unavailableProbability = normalizeProbability(hospital.unavailableProbability, 0);
  });
}

function ensurePoiCatalog(center) {
  const existing = Array.isArray(center.poi) ? center.poi : [];
  const stations = (center.stations || []).map((station) => ({
    id: `station-${station.id}`,
    label: station.label,
    address: station.address,
    lat: station.lat,
    lng: station.lng,
    categories: ["station"]
  }));
  const hospitals = (center.hospitals || []).map((hospital) => ({
    id: `hospital-${hospital.id}`,
    label: hospital.label,
    lat: hospital.lat,
    lng: hospital.lng,
    foreign: Boolean(hospital.foreign),
    categories: ["hospital", ...(hospital.departments || [])]
  }));
  const byId = new Map([...existing, ...stations, ...hospitals].map((poi) => [poi.id || poi.label, poi]));
  center.poi = [...byId.values()];
}

function buildCoveragePoints(center) {
  if (Array.isArray(center.coveragePoints) && center.coveragePoints.length) return center.coveragePoints;
  const ring = center.coverageGeoJson?.geometry?.coordinates?.[0];
  if (Array.isArray(ring) && ring.length) {
    const lngs = ring.map((point) => point[0]);
    const lats = ring.map((point) => point[1]);
    const north = Math.max(...lats);
    const south = Math.min(...lats);
    const east = Math.max(...lngs);
    const west = Math.min(...lngs);
    const lat = (north + south) / 2;
    const lng = (east + west) / 2;
    return [
      { id: "cov-center", label: "Einsatzgebiet Zentrum", lat, lng },
      { id: "cov-west", label: "Einsatzgebiet West", lat, lng: west + (east - west) * .25 },
      { id: "cov-east", label: "Einsatzgebiet Ost", lat, lng: west + (east - west) * .75 },
      { id: "cov-north", label: "Einsatzgebiet Nord", lat: south + (north - south) * .75, lng },
      { id: "cov-south", label: "Einsatzgebiet Süd", lat: south + (north - south) * .25, lng }
    ];
  }
  return (center.stations || []).map((station) => ({
    id: `cov-${station.id}`,
    label: station.label,
    lat: station.lat,
    lng: station.lng
  }));
}

function weatherTemperature(minutes, weather) {
  // The warmest part of the day is around 15:00.
  return Math.round(weather.mean + weather.range * Math.cos((minutes - 900) * Math.PI / 720));
}

function weatherForTemperature(condition, temperature) {
  if (condition === "Schnee" && temperature >= 3) return "Regen";
  if (["Regen", "Nieselregen", "Gewitter"].includes(condition) && temperature < -2) return "Schnee";
  return condition;
}

async function updateCurrentWeather() {
  const center = state.center;
  const month = new Date().getMonth();
  const summer = (1 + Math.cos((month - 6) * Math.PI / 6)) / 2;
  const weather = {
    mean: 1 + 19 * summer,
    range: 2 + 5 * summer,
    condition: "Bewölkt",
    nextChange: state.absoluteMinute + 30
  };
  state.simWeather = weather;
  updateDynamicWeather();
  const [lat, lng] = center.mapCenter || [];
  try {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error("weather unavailable");
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=auto`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("weather unavailable");
    const data = await response.json();
    if (state.simWeather !== weather) return;
    const seed = data.current?.temperature_2m;
    if (!Number.isFinite(seed)) throw new Error("weather unavailable");
    const now = new Date();
    weather.mean = seed - weather.range * Math.cos((now.getHours() * 60 + now.getMinutes() - 900) * Math.PI / 720);
    weather.condition = weatherLabel(data.current?.weather_code);
    state.systemStatus.weather = "online";
  } catch {
    if (state.simWeather !== weather) return;
    state.systemStatus.weather = "fallback";
  }
  updateDynamicWeather();
  renderAdminStatusBar();
}

function updateDynamicWeather() {
  const weather = state.simWeather;
  if (!weather) return;
  const transitions = {
    Klar: ["Heiter", "Heiter", "Nebel"],
    Heiter: ["Klar", "Bewölkt", "Bewölkt"],
    Bewölkt: ["Heiter", "Regen", "Nebel", "Schnee"],
    Nebel: ["Bewölkt", "Heiter"],
    Nieselregen: ["Bewölkt", "Regen"],
    Regen: ["Bewölkt", "Nieselregen", "Gewitter"],
    Schnee: ["Bewölkt", "Nebel"],
    Gewitter: ["Regen", "Bewölkt"]
  };
  const temperature = weatherTemperature(state.minute, weather);
  weather.condition = weatherForTemperature(weather.condition, temperature);
  if (state.absoluteMinute >= weather.nextChange) {
    weather.nextChange = state.absoluteMinute + 30;
    const candidates = (transitions[weather.condition] || ["Bewölkt"])
      .filter((condition) => weatherForTemperature(condition, temperature) === condition
        && (condition !== "Gewitter" || temperature >= 12));
    if (candidates.length && Math.random() < .4) {
      weather.condition = candidates[randomInt(0, candidates.length - 1)];
    }
    updateWeatherFlightAvailability(weather.condition, true);
  } else {
    updateWeatherFlightAvailability(weather.condition, false);
  }
  const label = `${weather.condition}, ${temperature} °C`;
  if (state.center.weather !== label) {
    state.center.weather = label;
    el.weatherLabel.textContent = label;
  }
}

async function checkCriticalServices() {
  checkRoutingStatus();
  checkGeocodingStatus();
}

async function checkRoutingStatus() {
  const [lat, lng] = state.center.mapCenter || [];
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !window.fetch) return;
  state.systemStatus.routing = "prueft";
  renderAdminStatusBar();
  try {
    const params = new URLSearchParams({
      fromLat: String(lat),
      fromLng: String(lng),
      toLat: String(lat + 0.01),
      toLng: String(lng + 0.01)
    });
    const response = await fetch(`/api/route?${params}`);
    state.systemStatus.routing = response.ok ? "online" : "fallback";
  } catch {
    state.systemStatus.routing = "fallback";
  }
  renderAdminStatusBar();
}

async function checkGeocodingStatus() {
  const [lat, lng] = state.center.mapCenter || [];
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !window.fetch) return;
  state.systemStatus.geocoding = "prueft";
  renderAdminStatusBar();
  try {
    const response = await fetch(reverseGeocodeUrl(lat, lng), { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("geocoding unavailable");
    const data = await response.json();
    state.systemStatus.geocoding = formatGeocodeAddress(data) ? "online" : "fallback";
  } catch {
    state.systemStatus.geocoding = "fallback";
  }
  renderAdminStatusBar();
}

function weatherLabel(code) {
  if ([0].includes(code)) return "Klar";
  if ([1, 2].includes(code)) return "Heiter";
  if ([3].includes(code)) return "Bewölkt";
  if ([45, 48].includes(code)) return "Nebel";
  if ([51, 53, 55, 56, 57].includes(code)) return "Nieselregen";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Regen";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Schnee";
  if ([95, 96, 99].includes(code)) return "Gewitter";
  return "Bewölkt";
}

function keywordGroupName(label) {
  if (label.includes("KTP")) return "Krankentransport";
  if (label.includes("Herz") || label.includes("Kreislauf")) return "Herz/Kreislauf";
  if (label.includes("Atmung")) return "Atmung";
  if (label.includes("Trauma")) return "Trauma";
  if (label.includes("Neuro") || label.includes("Psych")) return "Neuro/Psych";
  if (label.includes("Kind") || label.includes("KIND") || label.includes("Säugling")) return "Kind";
  if (label.includes("Verlegung")) return "Verlegung";
  if (label.includes("ABSICHERUNG") || label.includes("SONSTIGE") || label.includes("HILFE")) return "Planbar / Sonstige";
  return "Rettungsdienst";
}

function populateKeywordSelectGrouped(filter = "") {
  const currentValue = el.incidentKeyword.value;
  const query = normalizeSearch(keywordForCenter(filter));
  el.incidentKeywordOptions.innerHTML = "";
  const matches = dispositionKeywords()
    .filter((keyword) => !query || normalizeSearch(keyword.label).includes(query));
  if (!matches.length) {
    const empty = document.createElement("div");
    empty.className = "keyword-option-empty";
    empty.textContent = "Keine passenden Stichwörter";
    el.incidentKeywordOptions.append(empty);
  }
  matches.forEach((keyword) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "keyword-option";
    button.innerHTML = `<strong>${escapeHtml(keyword.label)}</strong><span>${escapeHtml(keywordGroupName(keyword.label))}</span>`;
    button.addEventListener("click", () => {
      el.incidentKeyword.value = keyword.label;
      hideKeywordOptions();
      renderDispositionSuggestion();
      const source = currentIncidentDialogSource();
      if (source) renderDialogVehicles(source, state.editingIncidentId ? source : null);
    });
    el.incidentKeywordOptions.append(button);
  });
  el.incidentKeyword.value = currentValue;
}

function hasConfiguredLocalRef(vehicles) {
  return vehicles.some((vehicle) => !vehicle.foreign && vehicle.type === "REF");
}

function keywordForCenter(keyword) {
  if (state.hasLocalRef !== false) return keyword;
  return keyword?.replace(/^RD\s*0\b/i, "RD 1");
}

function isManvOnlyVehicleType(type) {
  return ["LNA", "ORGL", "UG-SANEL", "GW-SAN"].includes(String(type).trim().toUpperCase());
}

function supportGroupsWithoutManv(groups) {
  return groups.flatMap((group) => {
    const kind = supportGroupKind(group);
    if (kind === "transport") return [group];
    if (kind !== "ugrd") return [];
    const units = supportGroupUnits(group).filter((unit) => !isManvOnlyVehicleType(unit.type));
    return units.length ? [{ ...group, units }] : [];
  });
}

function requiredVehiclesForCenter(required) {
  const types = normalizeRequiredVehicles(required).filter((type) =>
    state.manvAvailable || !isManvOnlyVehicleType(type));
  return state.hasLocalRef === false ? types.map((type) => type === "REF" ? "RTW" : type) : types;
}

function dispositionKeywords() {
  if (state.hasLocalRef !== false) return rdKeywords;
  return rdKeywords.map((keyword) => {
    const label = keywordForCenter(keyword.label);
    return label === keyword.label ? keyword : { ...keyword, label, required: requiredVehiclesForCenter(keyword.required) };
  });
}

function findDispositionKeyword(label) {
  return dispositionKeywords().find((keyword) => keyword.label === keywordForCenter(label));
}

function showKeywordOptions(filter = "") {
  populateKeywordSelectGrouped(filter);
  el.incidentKeywordOptions.hidden = false;
}

function hideKeywordOptions() {
  if (el.incidentKeywordOptions) el.incidentKeywordOptions.hidden = true;
}

function setIncidentSignal(value) {
  el.incidentSignal.value = value === "yes" ? "yes" : "no";
  document.querySelectorAll(".signal-option").forEach((button) => {
    button.classList.toggle("active", button.dataset.signal === el.incidentSignal.value);
  });
  if (el.incidentDialog?.open) {
    const source = currentIncidentDialogSource();
    const incident = state.editingIncidentId ? state.incidents.find((item) => item.id === state.editingIncidentId) : null;
    if (source) renderDialogVehicles(source, incident);
  }
}

function vehicleTypeLabel(type) {
  const labels = {
    RTW: "Rettungswagen",
    KTW: "Krankentransportwagen",
    NEF: "Notarzteinsatzfahrzeug",
    VEF: "Verlegungseinsatzfahrzeug",
    REF: "Rettungseinsatzfahrzeug",
    RTH: "Rettungshubschrauber",
    ITW: "Intensivtransportwagen",
    ITH: "Intensivtransporthubschrauber",
    ELRD: "Einsatzleiter Rettungsdienst",
    LNA: "Leitender Notarzt",
    ORGL: "Organisatorischer Leiter",
    "UG-SANEL": "Unterstützungsgruppe Sanitäts-Einsatzleitung",
    "GW-SAN": "Gerätewagen Sanität",
    HVO: "Helfer vor Ort",
    FR: "First Responder"
  };
  return labels[type] || type;
}

function endShift() {
  appMods.stop();
  if (state.mapReady) state.map.closePopup();
  state.testIncidentDraft = null;
  for (const vehicle of state.vehicles) cancelVehicleRoute(vehicle);
  state.osmLoad?.abort();
  state.osmLoad = null;
  state.timers.forEach((timer) => clearInterval(timer));
  cancelAllScheduledTimeouts();
  state.timers = [];
  el.dispatchScreen.classList.add("hidden");
  el.startScreen.classList.remove("hidden");
  document.body.classList.remove("dispatch-active");
  if (state.startPreview?.mapId === el.centerSelect.value) state.startPreview.leaflet.invalidateSize({ pan: false });
  else updateStartMapPreview();
}

function startingMinute(value) {
  if (value === "now") {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function seedVehicles(center) {
  return center.stations.flatMap((station, stationIndex) => {
    const vehicles = [];
    if (Array.isArray(station.units) && station.units.length) {
      station.units.forEach((unit, unitIndex) => {
        vehicles.push(createVehicleFromStationUnit(station, stationIndex, unit, unitIndex));
      });
      return vehicles;
    }
    Object.entries(station.vehicles || { RTW: 1 }).forEach(([type, count]) => {
      for (let unitIndex = 0; unitIndex < count; unitIndex += 1) {
        vehicles.push(createVehicleFromStationUnit(station, stationIndex, { type }, unitIndex));
      }
    });
    return vehicles;
  });
}

function createVehicleFromStationUnit(station, stationIndex, unit, unitIndex) {
  const type = String(unit.type || unit.name?.split(" ")[0] || "RTW").trim().toUpperCase();
  const fallbackName = `${type} ${stationIndex + 1}/${unitIndex + 1}`;
  const name = unit.fullName || unit.name || fallbackName;
  const foreign = isForeignMapPoint(station) || Boolean(unit.foreign);
  const fallback = unit.weatherFallbackNef;
  return {
    id: unit.id || `${type}-${stationIndex + 1}-${unitIndex + 1}`,
    name,
    shortName: unit.shortName || unit.short || name,
    shift: unit.shift || "",
    type,
    label: vehicleTypeLabel(type),
    ...(isAirMedicalVehicle(type) && typeof fallback?.name === "string" && fallback.name.trim()
      && typeof fallback.shortName === "string" && fallback.shortName.trim() ? {
      weatherFallbackNef: { name: fallback.name.trim(), shortName: fallback.shortName.trim() },
      airVehicleIdentity: { type, name, shortName: unit.shortName || unit.short || name }
    } : {}),
    station: station.label,
    stationId: station.id,
    foreign,
    availabilityProbability: foreignAvailabilityProbability(unit, station),
    responderAvailabilityProbability: unit.responderAvailabilityProbability ?? station.responderAvailabilityProbability,
    ...(station.supportStation ? {
      ugrdAvailabilityProbability: unit.ugrdAvailabilityProbability ?? unit.responderAvailabilityProbability ?? unit.availabilityProbability ?? 1,
      ugrdTurnoutMinutes: unit.ugrdTurnoutMinutes
    } : {}),
    status: 2,
    statusText: foreign ? "auf Fremdwache verfügbar" : "auf Wache",
    lat: station.lat + unitIndex * 0.00045,
    lng: station.lng + unitIndex * 0.00045,
    target: null,
    incidentId: null,
    radioStatus: null,
    radioMessage: "",
    pendingRadioMessage: "",
    awaitingSpeechPrompt: false,
    waitingForSpeechPrompt: false,
    pendingTransportRequest: null,
    shiftWarning: false,
    coveragePointId: null
  };
}

function foreignAvailabilityProbability(unit = {}, station = {}) {
  const value = unit.availabilityProbability
    ?? unit.foreignAvailabilityProbability
    ?? station.availabilityProbability
    ?? station.foreignAvailabilityProbability
    ?? 0.5;
  return normalizeProbability(value, 0.5);
}

function normalizeProbability(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  const normalized = number > 1 ? number / 100 : number;
  return Math.max(0, Math.min(1, normalized));
}

function rollForeignVehicleAvailability(force = false) {
  const rollSlot = Math.floor(Math.floor(state.minute) / 15);
  if (!force && state.lastForeignAvailabilityRoll === rollSlot) return;
  state.lastForeignAvailabilityRoll = rollSlot;
  let changed = false;
  state.vehicles.forEach((vehicle) => {
    if (!vehicle.foreign || ![2, 6].includes(vehicle.status) || vehicle.status6Reason || vehicle.nextIncidentId || vehicle.incidentId) return;
    const station = state.center.stations.find((item) => item.id === vehicle.stationId);
    if (!vehicleInShift(vehicle)) {
      vehicle.status = 6;
      vehicle.statusText = "außer Dienst";
      changed = true;
      return;
    }
    const available = Math.random() < (vehicle.availabilityProbability ?? 0.5);
    vehicle.status = available ? 2 : 6;
    vehicle.statusText = available ? "auf Fremdwache verfügbar" : "Fremdwache nicht verfügbar";
    if (station) {
      vehicle.lat = station.lat;
      vehicle.lng = station.lng;
    }
    changed = true;
  });
  if (changed && !force) renderAll();
}

function initializeHospitalAvailabilityStates() {
  (state.center.hospitals || []).forEach((hospital) => {
    hospital.unavailable = false;
    hospital.unavailableSinceAbsoluteMinute = null;
    hospital.unavailableUntilAbsoluteMinute = null;
  });
}

function rollHospitalAvailability(force = false) {
  const rollSlot = Math.floor(Math.floor(state.absoluteMinute) / 15);
  if (!force && state.lastHospitalAvailabilityRoll === rollSlot) return;
  state.lastHospitalAvailabilityRoll = rollSlot;
  let changed = false;
  (state.center.hospitals || []).forEach((hospital) => {
    if (appMods.hasHospitalHold(hospital.id)) return;
    if (hospital.unavailable) {
      if (state.absoluteMinute < Number(hospital.unavailableUntilAbsoluteMinute || 0)) return;
      const unavailableMinutes = state.absoluteMinute - Number(hospital.unavailableSinceAbsoluteMinute || state.absoluteMinute);
      const returnChance = unavailableMinutes >= 90 ? 0.3 : 0.15;
      if (Math.random() < returnChance) {
        hospital.unavailable = false;
        hospital.unavailableSinceAbsoluteMinute = null;
        hospital.unavailableUntilAbsoluteMinute = null;
        queueHospitalAvailabilityNotice(hospital, false);
        changed = true;
      }
      return;
    }
    const probability = normalizeProbability(hospital.unavailableProbability, 0);
    if (probability > 0 && Math.random() < probability) {
      hospital.unavailable = true;
      hospital.unavailableSinceAbsoluteMinute = state.absoluteMinute;
      hospital.unavailableUntilAbsoluteMinute = state.absoluteMinute + 45;
      queueHospitalAvailabilityNotice(hospital, true);
      changed = true;
    }
  });
  if (changed && !force) renderAll();
}

function hospitalIsUnavailable(hospital) {
  return Boolean(hospital?.unavailable) && !appMods.isHospitalReadyFromHold(hospital.id);
}

function queueHospitalAvailabilityNotice(hospital, unavailable) {
  const callerText = unavailable
    ? `${hospital.label}: Krankenhaus abgemeldet. Keine Patientenaufnahme moeglich.`
    : `${hospital.label}: Krankenhaus wieder aufnahmebereit.`;
  if (typeof queueNoticeCall === "function") {
    queueNoticeCall({
      callerName: `${hospital.label} Aufnahme`,
      callerText,
      location: hospital.label,
      message: `19222-Anruf: ${hospital.label} ${unavailable ? "abgemeldet" : "wieder angemeldet"}.`
    });
  } else {
    logCall(`${hospital.label}: ${callerText}`, unavailable ? "warn" : "call");
  }
}

function initMap() {
  if (typeof L === "undefined") {
  el.map.innerHTML = '<div class="map-fallback">OpenStreetMap konnte nicht geladen werden. Mit Internetverbindung erscheint hier die Einsatzkarte.</div>';
    state.mapReady = false;
    return;
  }

  if (!state.map) {
    state.map = L.map(el.map, { zoomControl: true, closePopupOnClick: true }).setView(state.center.mapCenter, state.center.zoom);
    state.map.on("click", handleMapClick);
    state.map.on("moveend", () => {
      if (!state.selectedVehicleId) renderMap();
    });
    L.tileLayer(MAP_TILES, {
      maxZoom: 19,
      keepBuffer: 4,
      attribution: "Tiles &copy; Esri, HERE, Garmin, FAO, NOAA, USGS"
    }).addTo(state.map);
  } else {
    state.map.setView(state.center.mapCenter, state.center.zoom);
  }

  state.mapReady = true;
  repairMapSize();
  [150, 500, 1200, 2500].forEach((delay) => window.setTimeout(repairMapSize, delay));
  if (!state.mapResizeObserver) {
    state.mapResizeObserver = new ResizeObserver(() => repairMapSize());
    state.mapResizeObserver.observe(el.map);
    window.addEventListener("resize", repairMapSize);
  }
  if (!state.vehicleSelectionListener) {
    state.vehicleSelectionListener = true;
    document.addEventListener("pointerdown", (event) => {
      if (!state.selectedVehicleId) return;
      if (event.target.closest(".leaflet-popup, .vehicle-marker, .vehicle-row")) return;
      clearSelectedVehiclePopup();
    });
  }
}

function handleMapClick(event) {
  if (state.pendingCoverageGroupId && event?.latlng) {
    const groupId = state.pendingCoverageGroupId;
    state.pendingCoverageGroupId = null;
    const point = { id: `cov-pin-${makeId()}`, label: "gesetzter Pin", lat: event.latlng.lat, lng: event.latlng.lng };
    if (!alarmSupportGroup(groupId, null, undefined, point)) {
      logRadio("Komponente für Gebietsabsicherung nicht mehr verfügbar.", "warn");
    }
    return;
  }
  if (state.pendingCoverageVehicleId && event?.latlng) {
    sendVehicleToCoveragePin(state.pendingCoverageVehicleId, event.latlng);
    return;
  }
  clearSelectedVehiclePopup();
}

function clearSelectedVehiclePopup() {
  if (!state.selectedVehicleId) return;
  state.selectedVehicleId = null;
  if (state.mapReady) state.map.closePopup();
  renderVehicles();
}

function repairMapSize() {
  if (!state.mapReady) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      state.map.invalidateSize({ animate: false, pan: false });
    });
  });
}

function advanceShiftClock(now = Date.now()) {
  if (state.paused) return;
  const elapsedMinutes = Math.max(0, now - state.lastClockTick) * state.speed / 60000;
  state.lastClockTick = now;
  state.absoluteMinute += elapsedMinutes;
  state.minute = (state.minute + elapsedMinutes) % 1440;
}

function startClock() {
  state.timers.forEach((timer) => clearInterval(timer));
  state.timers = [];
  state.timers.push(setInterval(() => {
    if (state.paused) return;
    advanceShiftClock();
    if (state.osmLoad) state.lastCallRateMinute = Math.floor(state.absoluteMinute);
    else processCallRates();
    rollForeignVehicleAvailability();
    rollHospitalAvailability();
    renderClock();
    if (state.pendingCalls.length) updatePendingCallTimers();
    if (typeof updateDynamicPatientStates === "function") updateDynamicPatientStates();
    tna.tick();
    appMods.tick();
    if (state.incidents.some((incident) => incident.status !== "geschlossen")) {
      renderIncidents();
    }
    updateShiftStates();
    updateDynamicWeather();
  }, 1000));

  state.timers.push(setInterval(() => {
    if (!state.paused) updateVehicleTracking();
  }, 1000));
}

function normalizedCallRates(rates) {
  const fallback = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    emergency: hour >= 7 && hour <= 22 ? 0.9 : 0.35,
    transport: hour >= 7 && hour <= 18 ? 0.55 : 0.1,
    scheduled: hour >= 7 && hour <= 16 ? 0.25 : 0.02
  }));
  if (!Array.isArray(rates)) return fallback;
  return fallback.map((base) => ({ ...base, ...(rates.find((item) => Number(item.hour) === base.hour) || {}) }));
}

function resolveTemplateLocation(template) {
  if (template.locationMode === "hospital" && state.center.hospitals?.length) {
    const hospitals = locationsInsideCoverage(state.center.hospitals);
    const hospital = hospitals[randomInt(0, hospitals.length - 1)] || state.center.hospitals[randomInt(0, state.center.hospitals.length - 1)];
    return { ...template, location: hospital.label, lat: hospital.lat, lng: hospital.lng, fixedDestinationId: template.fixedDestinationId };
  }
  if (template.locationMode === "poi") {
    const candidates = matchingPoiCandidates(template);
    const poi = candidates.length ? candidates[randomInt(0, candidates.length - 1)] : null;
    if (!poi) return resolveTemplateLocation({
      ...template, locationMode: "random", callerText: replacePoiPlaceholder(template.callerText)
    });
    return {
      ...template,
      location: poi.label,
      lat: poi.lat,
      lng: poi.lng,
      locationPoiId: poi.id || "",
      locationPoiLabel: poi.label || "",
      callerText: replacePoiPlaceholder(template.callerText, poi)
    };
  }
  if (template.locationMode === "address") {
    const address = randomSyntheticStreetAddress();
    if (!address) return resolveTemplateLocation({ ...template, locationMode: "random" });
    return {
      ...template,
      location: address.label || address.address || "Adresse im Einsatzgebiet",
      lat: address.lat,
      lng: address.lng,
      locationSource: address.source,
      syntheticAddress: true
    };
  }
  if (template.locationMode === "road") {
    const roadPoint = randomImportedRoadPoint(template.locationRoadTypes);
    if (!roadPoint) return resolveTemplateLocation({ ...template, locationMode: "random" });
    return {
      ...template,
      location: roadPoint.label,
      lat: roadPoint.lat,
      lng: roadPoint.lng
    };
  }
  if (template.locationMode === "outdoor") {
    const outdoorPoint = randomImportedOutdoorPoint();
    if (!outdoorPoint) return resolveTemplateLocation({ ...template, locationMode: "random" });
    return {
      ...template,
      location: outdoorPoint.label,
      lat: outdoorPoint.lat,
      lng: outdoorPoint.lng
    };
  }
  if (template.locationMode === "random") {
    const point = randomPointInCoverage();
    return { ...template, location: point.label || nearestAddressLabel(point.lat, point.lng, template.location), lat: point.lat, lng: point.lng };
  }
  return template;
}

function replacePoiPlaceholder(value, poi) {
  if (value === null || value === undefined) return value;
  const label = poi?.label || poi?.address || "eine Einrichtung vor Ort";
  return String(value).replace(/\*POI\*/gi, () => label);
}

function resolveTemplateDestination(template) {
  if (!template || template.fixedDestination || template.fixedDestinationId) return template;
  if (!isDirectTransportTemplate(template)) return template;
  if (transportTemplateNeedsClinicSelection(template)) return template;
  if (template.destinationMode === "poi") {
    const destination = randomWeightedPoiTransportDestination(template);
    return destination ? withDirectTransportDestination(template, destination) : template;
  }
  if (template.destinationMode === "home"
    || (template.destinationMode === "none" && template.type === "transport")
    || normalizeSearch(template.keyword || template.title || "").includes("heimfahrt")) {
    return withDirectTransportDestination(template, randomHomeDestinationNear(template));
  }
  return template;
}

function isDirectTransportTemplate(template) {
  const keyword = String(template?.keyword || template?.title || "");
  return template?.type === "transport" || template?.type === "scheduled" || keyword.includes("KTP") || keyword.includes("Heimfahrt");
}

function transportTemplateNeedsClinicSelection(template) {
  const patients = Array.isArray(template?.patients) ? template.patients : [];
  const keys = patients.flatMap((patient) => patient.requiredDepartmentKeys || [patient.requiredDepartmentKey || "none"]);
  return keys.some((key) => normalizeDepartmentKey(key) !== "none");
}

function withDirectTransportDestination(template, destination) {
  if (!destination) return template;
  const target = {
    id: destination.id || makeId(`destination-${Date.now()}-${Math.random()}`),
    label: destination.label || destination.address || "Zieladresse",
    address: destination.address || destination.label || "Zieladresse",
    lat: destination.lat,
    lng: destination.lng,
    type: (destination.categories || []).includes("hospital") ? "hospital" : "destination",
    categories: destination.categories || [],
    source: destination.source || "",
    roadId: destination.roadId || ""
  };
  return {
    ...template,
    fixedDestination: target,
    callerText: appendDestinationToCallerText(template.callerText, target)
  };
}

function appendDestinationToCallerText(text, destination) {
  const base = String(text || "").trim();
  const label = destination?.label || destination?.address || "";
  if (!label || normalizeSearch(base).includes(normalizeSearch(label))) return base;
  return `${base}${base ? " " : ""}Ziel: ${label}.`;
}

function randomWeightedPoiTransportDestination(template) {
  const candidates = matchingDestinationPoiCandidatesForTemplate(template);
  if (!candidates.length) return null;
  return weightedLocationChoice(candidates, template);
}

function matchingDestinationPoiCandidatesForTemplate(template) {
  const poiIds = listValue(template.destinationPoiIds).map((item) => item.toLowerCase());
  const categories = listValue(template.destinationPoiCategories).map((item) => item.toLowerCase());
  return (state.center.poi || [])
    .filter((poi) => Number.isFinite(poi.lat) && Number.isFinite(poi.lng))
    .filter((poi) => {
      const id = String(poi.id || poi.label || "").toLowerCase();
      const poiCategories = (poi.categories || []).map((category) => String(category).toLowerCase());
      const idMatches = !poiIds.length || poiIds.includes(id);
      const categoryMatches = !categories.length || categories.some((category) => poiCategories.includes(category));
      return idMatches && categoryMatches;
    });
}

function weightedLocationChoice(candidates, origin) {
  const weighted = candidates.map((candidate) => {
    const distance = mapDistance(origin.lat, origin.lng, candidate.lat, candidate.lng);
    return { candidate, weight: 1 / Math.pow(Math.max(1, distance), 1.6) };
  });
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let draw = Math.random() * total;
  for (const item of weighted) {
    draw -= item.weight;
    if (draw <= 0) return item.candidate;
  }
  return weighted[weighted.length - 1]?.candidate || candidates[0];
}

function randomHomeDestinationNear(origin) {
  const originLat = Number.isFinite(origin?.lat) ? origin.lat : state.center.mapCenter[0];
  const originLng = Number.isFinite(origin?.lng) ? origin.lng : state.center.mapCenter[1];
  const streetAddress = randomSyntheticStreetAddressNear({ lat: originLat, lng: originLng });
  if (streetAddress) return { ...streetAddress, categories: ["home"] };
  const roll = Math.random();
  const distanceKm = roll < 0.82
    ? randomFloat(0.5, 15)
    : roll < 0.96
      ? randomFloat(15, 50)
      : randomFloat(50, 200);
  const bearing = randomFloat(0, Math.PI * 2);
  const point = destinationPointFrom(originLat, originLng, distanceKm, bearing);
  return {
    id: makeId(`home-${state.absoluteMinute}-${Math.random()}`),
    label: `Wohnadresse ca. ${Math.round(distanceKm)} km entfernt`,
    address: "Wohnadresse",
    lat: point.lat,
    lng: point.lng,
    categories: ["home"],
    source: "fallback-radius"
  };
}

function destinationPointFrom(lat, lng, distanceKm, bearing) {
  const radiusKm = 6371;
  const latRad = lat * Math.PI / 180;
  const lngRad = lng * Math.PI / 180;
  const angular = distanceKm / radiusKm;
  const targetLat = Math.asin(Math.sin(latRad) * Math.cos(angular) + Math.cos(latRad) * Math.sin(angular) * Math.cos(bearing));
  const targetLng = lngRad + Math.atan2(
    Math.sin(bearing) * Math.sin(angular) * Math.cos(latRad),
    Math.cos(angular) - Math.sin(latRad) * Math.sin(targetLat)
  );
  return { lat: targetLat * 180 / Math.PI, lng: ((targetLng * 180 / Math.PI + 540) % 360) - 180 };
}

function matchingPoiCandidates(template) {
  const poiIds = listValue(template.poiIds).map((item) => item.toLowerCase());
  const categories = listValue(template.poiCategories).map((item) => item.toLowerCase());
  return locationsInsideCoverage(state.center.poi || []).filter((poi) => {
    const id = String(poi.id || poi.label || "").toLowerCase();
    const poiCategories = (poi.categories || []).map((category) => String(category).toLowerCase());
    const idMatches = !poiIds.length || poiIds.includes(id);
    const categoryMatches = !categories.length || categories.some((category) => poiCategories.includes(category));
    return idMatches && categoryMatches;
  });
}

function listValue(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  return String(value || "").split(/[,;|]/).map((item) => item.trim()).filter(Boolean);
}

function randomPointInCoverage() {
  const weightedPoint = randomPointInWeightZones();
  if (weightedPoint) return weightedPoint;
  const rings = coverageOuterRings(state.center?.coverageGeoJson);
  if (!rings.length) {
    return { lat: state.center.mapCenter[0], lng: state.center.mapCenter[1], label: nearestAddressLabel(state.center.mapCenter[0], state.center.mapCenter[1], defaultLocationLabel()) };
  }
  const allPoints = rings.flat();
  const lngs = allPoints.map((point) => point[0]);
  const lats = allPoints.map((point) => point[1]);
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const point = {
      lat: randomFloat(Math.min(...lats), Math.max(...lats)),
      lng: randomFloat(Math.min(...lngs), Math.max(...lngs))
    };
    if (callPointInsideCoverage(point.lat, point.lng)) return { ...point, label: null };
  }
  return { lat: state.center.mapCenter[0], lng: state.center.mapCenter[1], label: nearestAddressLabel(state.center.mapCenter[0], state.center.mapCenter[1], defaultLocationLabel()) };
}

function importedOsmData() {
  const data = state.center?.osmData || {};
  return {
    roads: Array.isArray(data.roads) ? data.roads : [],
    outdoorAreas: Array.isArray(data.outdoorAreas) ? data.outdoorAreas : []
  };
}

function randomSyntheticStreetAddress() {
  const roadPoint = randomImportedRoadPoint(["urban"], { preferNamed: true });
  if (!roadPoint) return null;
  return syntheticStreetAddressFromRoadPoint(roadPoint);
}

function syntheticStreetAddressFromRoadPoint(roadPoint) {
  const street = roadPoint.road?.name || roadPoint.road?.label || "Wohnstraße";
  const houseNumber = randomHouseNumberForRoad(roadPoint.road);
  const label = `${street} ${houseNumber}, ${nearestTownLabelForRoad()}`;
  return {
    id: makeId(`synthetic-address-${street}-${houseNumber}-${roadPoint.lat}-${roadPoint.lng}`),
    label,
    address: label,
    lat: roadPoint.lat,
    lng: roadPoint.lng,
    roadId: roadPoint.road?.id || "",
    source: "synthetic-road"
  };
}

function randomSyntheticStreetAddressNear(origin) {
  const originLat = Number.isFinite(origin?.lat) ? origin.lat : state.center.mapCenter[0];
  const originLng = Number.isFinite(origin?.lng) ? origin.lng : state.center.mapCenter[1];
  const roads = importedOsmData().roads
    .filter((road) => Array.isArray(road.geometry) && road.geometry.length >= 2)
    .filter((road) => roadLocationGroup(road) === "urban")
    .filter(meaningfulRoadName);
  if (!roads.length) return null;
  const targetDistance = randomHomeDistanceKm();
  const candidates = [];
  for (let attempt = 0; attempt < 220; attempt += 1) {
    const road = weightedRoadChoice(roads);
    const point = randomPointOnLineGeometry(road.geometry);
    if (!point || !callPointInsideCoverage(point.lat, point.lng)) continue;
    const distance = mapDistance(originLat, originLng, point.lat, point.lng);
    candidates.push({
      roadPoint: { ...point, road },
      distance,
      weight: homeDestinationDistanceWeight(distance, targetDistance)
    });
  }
  const picked = weightedChoice(candidates, "weight");
  return picked ? syntheticStreetAddressFromRoadPoint(picked.roadPoint) : null;
}

function randomHomeDistanceKm() {
  const roll = Math.random();
  if (roll < 0.82) return randomFloat(0.5, 15);
  if (roll < 0.96) return randomFloat(15, 50);
  return randomFloat(50, 200);
}

function homeDestinationDistanceWeight(distanceKm, targetDistanceKm) {
  if (!Number.isFinite(distanceKm) || distanceKm < 0.05) return 0;
  const bucketWeight = distanceKm <= 15 ? 18 : distanceKm <= 50 ? 3 : 0.6;
  const closeness = 1 / Math.pow(1 + Math.abs(distanceKm - targetDistanceKm), 1.35);
  return bucketWeight * closeness;
}

function randomImportedRoadPoint(typeFilters = null, options = {}) {
  const wanted = normalizeRoadTypeFilters(typeFilters);
  const roads = importedOsmData().roads
    .filter((road) => Array.isArray(road.geometry) && road.geometry.length >= 2)
    .filter((road) => !wanted.length || wanted.includes(roadLocationGroup(road)))
    .filter((road) => !options.preferNamed || meaningfulRoadName(road));
  if (!roads.length) return null;
  const weightedPoint = randomWeightedRoadPoint(roads, wanted);
  if (weightedPoint) return weightedPoint;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const road = weightedRoadChoice(roads);
    const point = randomPointOnLineGeometry(road.geometry);
    if (point && callPointInsideCoverage(point.lat, point.lng)) {
      return { ...point, label: roadLocationLabel(road), road };
    }
  }
  return null;
}

function randomWeightedRoadPoint(roads, wanted) {
  const weightedZonePoint = randomPointInWeightZones();
  if (!weightedZonePoint) return null;
  const nearby = roads.filter((road) => {
    if (wanted.length && !wanted.includes(roadLocationGroup(road))) return false;
    return road.geometry.some((point) => Array.isArray(point)
      && Math.abs(point[1] - weightedZonePoint.lat) < 0.035
      && Math.abs(point[0] - weightedZonePoint.lng) < 0.055);
  });
  if (!nearby.length) return null;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const road = weightedRoadChoice(nearby);
    const point = randomPointOnLineGeometry(road.geometry);
    if (point && callPointInsideCoverage(point.lat, point.lng)) {
      return { ...point, label: roadLocationLabel(road), road };
    }
  }
  return null;
}

function normalizeRoadTypeFilters(typeFilters) {
  const filters = Array.isArray(typeFilters) ? typeFilters : String(typeFilters || "").split(/[,;|]/);
  return [...new Set(filters.map((item) => String(item).trim().toLowerCase()).filter(Boolean))];
}

function roadLocationGroup(road) {
  const officialGroup = officialRoadLocationGroup(road);
  if (officialGroup) return officialGroup;
  const cls = String(road?.roadClass || "");
  if (/motorway|trunk/.test(cls)) return "motorway";
  if (/primary|secondary|unclassified/.test(cls)) return "rural";
  if (cls === "tertiary") return "urban";
  if (/residential|living_street/.test(cls)) return "urban";
  return "other";
}

function officialRoadLocationGroup(road) {
  const officialClass = String(road?.officialRoadClass || "");
  if (officialClass === "motorway") return "motorway";
  if (["federal", "state", "county"].includes(officialClass)) return "rural";
  const refs = Array.isArray(road?.routeRefs) ? road.routeRefs.join(" ") : "";
  const networks = Array.isArray(road?.routeNetworks) ? road.routeNetworks.join(" ") : "";
  const value = `${networks} ${refs}`;
  if (/\b(BAB|A\s*\d{1,3})\b/i.test(value)) return "motorway";
  if (/\b(B|St|L|K|Kr|[A-ZÄÖÜ]{1,3})\s*\d{1,5}\b/.test(value)) return "rural";
  return "";
}

function weightedRoadChoice(roads) {
  const weighted = roads.map((road) => ({ road, weight: roadClassIncidentWeight(road) }));
  const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.road;
  }
  return roads.at(-1);
}

function roadClassIncidentWeight(road) {
  if (road?.officialRoadClass === "county") return 1.6;
  if (road?.officialRoadClass === "state") return 1.4;
  if (road?.officialRoadClass === "federal") return 1.1;
  if (road?.officialRoadClass === "motorway") return 0.9;
  const cls = String(road?.roadClass || "");
  if (cls === "residential") return 5;
  if (cls === "living_street") return 4;
  if (cls === "tertiary") return 3;
  if (cls === "unclassified") return 2.4;
  if (cls === "service") return meaningfulRoadName(road) ? 0.8 : 0.15;
  if (cls === "secondary") return 1.4;
  if (cls === "primary") return 1.1;
  if (/motorway|trunk/.test(cls)) return 0.9;
  if (/_link$/.test(cls)) return 0.25;
  return 0.5;
}

function meaningfulRoadName(road) {
  const name = String(road?.name || road?.label || "").trim();
  return Boolean(name && !/^\d+$/.test(name) && !/^straße$/i.test(name));
}

function randomHouseNumberForRoad(road) {
  const cls = String(road?.roadClass || "");
  const max = cls === "living_street" ? 42 : cls === "tertiary" || cls === "unclassified" ? 160 : 110;
  const base = randomInt(1, max);
  return Math.random() < 0.18 ? `${base}${String.fromCharCode(97 + randomInt(0, 2))}` : String(base);
}

function randomImportedOutdoorPoint() {
  const areas = importedOsmData().outdoorAreas
    .filter((area) => Array.isArray(area.geometry) && area.geometry.length >= 3);
  if (!areas.length) return null;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const area = areas[randomInt(0, areas.length - 1)];
    const point = randomPointInOsmArea(area.geometry);
    if (point && callPointInsideCoverage(point.lat, point.lng)) {
      return { ...point, label: outdoorLocationLabel(area) };
    }
  }
  return null;
}

function randomPointOnLineGeometry(geometry) {
  const segments = [];
  for (let index = 1; index < geometry.length; index += 1) {
    const a = geometry[index - 1];
    const b = geometry[index];
    if (!Array.isArray(a) || !Array.isArray(b)) continue;
    const length = mapDistance(a[1], a[0], b[1], b[0]);
    if (length > 0) segments.push({ a, b, length });
  }
  if (!segments.length) return null;
  const total = segments.reduce((sum, segment) => sum + segment.length, 0);
  let roll = Math.random() * total;
  const segment = segments.find((item) => {
    roll -= item.length;
    return roll <= 0;
  }) || segments.at(-1);
  const t = Math.random();
  return {
    lat: segment.a[1] + (segment.b[1] - segment.a[1]) * t,
    lng: segment.a[0] + (segment.b[0] - segment.a[0]) * t
  };
}

function randomPointInOsmArea(geometry) {
  const ring = closeOsmRing(geometry);
  return randomPointInGeometry({ type: "Polygon", coordinates: [ring] });
}

function closeOsmRing(geometry) {
  const ring = geometry.filter((point) => Array.isArray(point) && point.length >= 2);
  if (!ring.length) return ring;
  const first = ring[0];
  const last = ring.at(-1);
  if (Math.abs(first[0] - last[0]) < 0.000001 && Math.abs(first[1] - last[1]) < 0.000001) return ring;
  return [...ring, first];
}

function roadLocationLabel(road) {
  const name = road.ref && road.name ? `${road.ref} - ${road.name}` : (road.ref || road.name || road.label || "Straße");
  return `${name}, Bereich ${nearestTownLabelForRoad()}`;
}

function outdoorLocationLabel(area) {
  const label = area.label || "Outdoor-Bereich";
  return `${label}, ${outdoorCategoryLabel(area.category)}`;
}

function nearestTownLabelForRoad() {
  return state.center?.name || "Einsatzgebiet";
}

function outdoorCategoryLabel(category) {
  const labels = {
    forest: "Waldgebiet",
    park: "Grünanlage",
    sports: "Sportfläche",
    water: "Gewässer",
    open: "Freifläche",
    cemetery: "Friedhof"
  };
  return labels[category] || "Outdoor";
}

function randomPointInWeightZones() {
  const zones = (state.center?.weightZones || [])
    .map((zone) => ({ zone, geometry: callCoverageGeometry(zone.geoJson), weight: Math.max(0.1, Number(zone.weight) || 1) }))
    .filter((entry) => entry.geometry);
  if (!zones.length) return null;
  const weightedZones = zones
    .map((entry) => ({ ...entry, score: entry.weight * Math.max(0.000001, geometryApproxArea(entry.geometry)) }))
    .filter((entry) => entry.score > 0);
  if (!weightedZones.length) return null;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const entry = weightedZoneChoice(weightedZones);
    const point = randomPointInGeometry(entry.geometry);
    if (point && callPointInsideCoverage(point.lat, point.lng)) return { ...point, label: null };
  }
  return null;
}

function weightedZoneChoice(items) {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.score), 0);
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= Math.max(0, item.score);
    if (roll <= 0) return item;
  }
  return items.at(-1);
}

function randomPointInGeometry(geometry) {
  const rings = geometryOuterRings(geometry);
  if (!rings.length) return null;
  const allPoints = rings.flat();
  const lngs = allPoints.map((point) => point[0]);
  const lats = allPoints.map((point) => point[1]);
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const point = {
      lat: randomFloat(Math.min(...lats), Math.max(...lats)),
      lng: randomFloat(Math.min(...lngs), Math.max(...lngs))
    };
    if (callGeometryContainsPoint(geometry, point.lat, point.lng)) return point;
  }
  return null;
}

function keepCallInsideCoverage(call) {
  if (!call || !Number.isFinite(call.lat) || !Number.isFinite(call.lng)) return;
  if (callPointInsideCoverage(call.lat, call.lng)) return;
  const replacement = randomPointInCoverage();
  call.lat = replacement.lat;
  call.lng = replacement.lng;
  call.location = replacement.label || nearestAddressLabel(replacement.lat, replacement.lng, call.location);
  call.locationMode = "random";
}

function locationsInsideCoverage(locations = []) {
  return (locations || []).filter((location) => Number.isFinite(location.lat)
    && Number.isFinite(location.lng)
    && callPointInsideCoverage(location.lat, location.lng));
}

function callPointInsideCoverage(lat, lng) {
  const geometry = callCoverageGeometry(state.center?.coverageGeoJson);
  if (!geometry) return true;
  return callGeometryContainsPoint(geometry, lat, lng);
}

function callCoverageGeometry(geoJson) {
  if (!geoJson) return null;
  if (geoJson.type === "Feature") return geoJson.geometry || null;
  if (geoJson.type === "FeatureCollection") {
    return {
      type: "GeometryCollection",
      geometries: (geoJson.features || []).map((feature) => feature.geometry).filter(Boolean)
    };
  }
  return geoJson;
}

function primaryCoverageRing() {
  return coverageOuterRings(state.center?.coverageGeoJson)[0] || null;
}

function coverageOuterRings(geoJson) {
  return geometryOuterRings(callCoverageGeometry(geoJson));
}

function geometryOuterRings(geometry) {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return Array.isArray(geometry.coordinates?.[0]) ? [geometry.coordinates[0]] : [];
  if (geometry.type === "MultiPolygon") return (geometry.coordinates || []).map((polygon) => polygon?.[0]).filter(Array.isArray);
  if (geometry.type === "GeometryCollection") return (geometry.geometries || []).flatMap(geometryOuterRings);
  return [];
}

function geometryApproxArea(geometry) {
  return geometryOuterRings(geometry).reduce((sum, ring) => sum + Math.abs(ringShoelaceArea(ring)), 0);
}

function ringShoelaceArea(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return 0;
  let area = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const [lngA, latA] = ring[index];
    const [lngB, latB] = ring[(index + 1) % ring.length];
    area += lngA * latB - lngB * latA;
  }
  return area / 2;
}

function callGeometryContainsPoint(geometry, lat, lng) {
  if (!geometry) return false;
  if (geometry.type === "Polygon") return callPolygonContainsPoint(geometry.coordinates, lat, lng);
  if (geometry.type === "MultiPolygon") return (geometry.coordinates || []).some((polygon) => callPolygonContainsPoint(polygon, lat, lng));
  if (geometry.type === "GeometryCollection") return (geometry.geometries || []).some((item) => callGeometryContainsPoint(item, lat, lng));
  return false;
}

function callPolygonContainsPoint(rings, lat, lng) {
  if (!Array.isArray(rings) || !rings.length) return false;
  if (!callRingContainsPoint(rings[0], lat, lng)) return false;
  return !rings.slice(1).some((ring) => callRingContainsPoint(ring, lat, lng));
}

function callRingContainsPoint(ring, lat, lng) {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const [lngA, latA] = ring[index];
    const [lngB, latB] = ring[previous];
    const intersects = (latA > lat) !== (latB > lat)
      && lng < ((lngB - lngA) * (lat - latA)) / ((latB - latA) || 1e-9) + lngA;
    if (intersects) inside = !inside;
  }
  return inside;
}

function updateCallAddressFromNearestSource(call) {
  if (!call || !Number.isFinite(call.lat) || !Number.isFinite(call.lng)) return;
  call.location = nearestAddressLabel(call.lat, call.lng, call.location);
}

function nearestAddressLabel(lat, lng, fallback = defaultLocationLabel()) {
  if (fallback && fallback !== defaultLocationLabel()) return fallback;
  if (Number.isFinite(lat) && Number.isFinite(lng)) return "Adresse wird ermittelt...";
  return fallback || defaultLocationLabel();
}

async function reverseGeocodeCall(call) {
  if (!call || !Number.isFinite(call.lat) || !Number.isFinite(call.lng) || !window.fetch) return;
  if (call.locationPoiId || ["poi", "hospital"].includes(call.locationMode)) return;
  state.systemStatus.geocoding = "fallback";
  renderAdminStatusBar();
  try {
    const url = reverseGeocodeUrl(call.lat, call.lng);
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("geocoding unavailable");
    const data = await response.json();
    const label = formatGeocodeAddress(data);
    if (!label) return;
    call.location = label;
    state.systemStatus.geocoding = "online";
    renderAdminStatusBar();
    if (state.pendingCall?.id === call.id) {
      renderCallDisposition();
    }
    if (state.pendingCalls?.some((item) => item.id === call.id)) renderPendingCallActions();
  } catch {
    // Offline/fallback bleibt bei der nächsten bekannten Adresse.
  }
}

async function reverseGeocodeCallDestination(call) {
  const destination = call?.fixedDestination;
  if (!destination || !Number.isFinite(destination.lat) || !Number.isFinite(destination.lng) || !window.fetch) return;
  const syntheticDestination = destination.source === "synthetic-road";
  if (!syntheticDestination && !String(destination.label || "").startsWith("Wohnadresse")) return;
  try {
    const response = await fetch(reverseGeocodeUrl(destination.lat, destination.lng), { headers: { accept: "application/json" } });
    if (!response.ok) return;
    const label = formatGeocodeAddress(await response.json());
    if (!label) return;
    const oldLabel = destination.label;
    destination.label = label;
    destination.address = label;
    call.callerText = String(call.callerText || "").replace(oldLabel, label);
    if (state.pendingCall?.id === call.id) renderCallDisposition();
    if (state.pendingCalls?.some((item) => item.id === call.id)) renderPendingCallActions();
    if (el.incidentDialog?.open && currentIncidentDialogSource()?.id === call.id) renderIncidentTransportTarget(call);
  } catch {
    // Zieladresse bleibt als generische Wohnadresse erhalten.
  }
}

function formatGeocodeAddress(data) {
  const address = data?.address || {};
  const road = address.road || address.pedestrian || address.footway || address.cycleway || address.path || address.residential;
  const place = address.city || address.town || address.village || address.municipality || address.county || defaultLocationLabel();
  if (road) return `${road}${address.house_number ? ` ${address.house_number}` : ""}, ${place}`;
  if (data?.display_name) {
    const parts = String(data.display_name).split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 2) return parts.slice(0, 3).join(", ");
  }
  return null;
}

function reverseGeocodeUrl(lat, lng) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  if (location.protocol === "http:" || location.protocol === "https:") return `/api/reverse-geocode?${params}`;
  return `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
}

function audioContext() {
  if (!state.audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    state.audioContext = new AudioCtx();
  }
  if (state.audioContext.state === "suspended") state.audioContext.resume();
  return state.audioContext;
}

function beep(frequency, start, duration, gain = .045) {
  const ctx = audioContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "sine";
  envelope.gain.setValueAtTime(0, ctx.currentTime + start);
  envelope.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + .015);
  envelope.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + start + duration);
  oscillator.connect(envelope).connect(ctx.destination);
  oscillator.start(ctx.currentTime + start);
  oscillator.stop(ctx.currentTime + start + duration + .03);
}

function playPagerTone() {
  [1060, 1160, 1270, 1400, 1530].forEach((tone, index) => beep(tone, index * .18, .13, .035));
}

function playPhoneRing() {
  beep(440, 0, .28, .035);
  beep(440, .38, .28, .035);
}

function playStatusTone(code) {
  if (code === 0) {
    beep(920, 0, .12, .06);
    beep(680, .16, .12, .06);
    beep(920, .32, .12, .06);
  } else if (code === 5) {
    beep(760, 0, .1, .045);
    beep(760, .16, .1, .045);
  } else if (code >= 1 && code <= 8) {
    beep(520, 0, .07, .018);
  }
}

async function loadIncidentCatalog() {
  try {
    const response = await fetch("/api/incidents");
    if (!response.ok) throw new Error("incident api unavailable");
    const catalog = await response.json();
    if (Array.isArray(catalog)) return catalog;
  } catch {
    // Fallback below keeps the standalone JSON file usable when the API is unavailable.
  }
  if (state.serverAvailable) return [];
  try {
    const response = await fetch("incidents-dynamic.json");
    if (!response.ok) throw new Error("dynamic incident file unavailable");
    const catalog = await response.json();
    if (Array.isArray(catalog) && catalog.length) return catalog;
  } catch {
    return [];
  }
}

async function loadSelectedMap(mapId, { signal } = {}) {
  if (!mapId) return null;
  try {
    const overview = await fetchMapOverview(mapId, { signal });
    return Array.isArray(overview.map?.stations) ? overview : null;
  } catch {
    if (signal?.aborted || state.serverAvailable) return null;
    try {
      const response = await fetch(`maps/${encodeURIComponent(mapId)}.json`, { signal });
      if (!response.ok) throw new Error("map file unavailable");
      const map = await response.json();
      return map?.stations?.length ? { map } : null;
    } catch {
      return null;
    }
  }
}

function normalizeIncidentTemplate(template) {
  if (isDynamicIncidentTemplate(template)) {
    return normalizeDynamicIncidentTemplate(template);
  }
  if (!template.variants) {
    return applyDynamicIncidentPlaceholders({
      ...template,
      callerText: randomDelimitedText(template.callerText),
      callerName: randomDelimitedText(template.callerName) || "Anrufer"
    });
  }
  const variant = template.variants[Math.floor(Math.random() * template.variants.length)];
  const normalized = {
    ...template,
    ...variant,
    id: undefined,
    catalogId: template.id,
    variantId: variant.id || makeId(),
    keyword: variant.keyword || template.keyword || template.title || template.category || "Eigener Einsatz",
    type: variant.type || template.type,
    priority: variant.priority || template.priority || "normal",
    required: variant.required || template.required || ["RTW"],
    signal: false
  };
  normalized.callerText = randomDelimitedText(normalized.callerText);
  normalized.callerName = randomDelimitedText(normalized.callerName) || "Anrufer";
  return applyDynamicIncidentPlaceholders(normalized);
}

function isDynamicIncidentTemplate(template) {
  return Number(template?.schemaVersion) >= 2 || Boolean(template?.call);
}

function normalizeDynamicIncidentTemplate(template) {
  const call = template.call || {};
  const variant = weightedChoice(template.variants, "weight") || {};
  const patients = Array.isArray(variant.patients) && variant.patients.length
    ? variant.patients.map(materializeDynamicPatient)
    : [];
  const normalized = {
    ...template,
    ...call,
    id: undefined,
    catalogId: template.id,
    variantId: variant.id || makeId(),
    variantLabel: variant.label || variant.title || "",
    keyword: template.keyword || template.title || variant.keyword || variant.title || template.category || "Eigener Einsatz",
    type: template.type || variant.type || "emergency",
    priority: variant.priority || template.priority || "normal",
    required: variant.required || template.required || ["RTW"],
    noElrd: Boolean(variant.noElrd ?? template.noElrd ?? false),
    skipKtwHandover: variant.skipKtwHandover === true,
    tnaProbability: clampProbability(variant.tnaProbability),
    requiredServices: variant.requiredServices || template.requiredServices || [],
    report: variant.report || "",
    situationReport: variant.situationReport || "",
    assistanceReason: variant.assistanceReason || "",
    patients,
    patientCount: patients.length || Number(variant.patientCount) || Number(template.patientCount) || 1,
    signal: Boolean(variant.signal ?? template.signal ?? false)
  };
  normalized.callerText = randomDelimitedText(call.callerText ?? template.callerText);
  normalized.callerName = randomDelimitedText(call.callerName ?? template.callerName) || "Anrufer";
  return applyDynamicIncidentPlaceholders(normalized);
}

function materializeDynamicPatient(patient, index) {
  const materialized = { ...patient };
  delete materialized.outcomes;
  materialized.id ||= `pat-${index + 1}`;
  materialized.label ||= `Pat ${index + 1}`;
  materialized.acuity ||= "stable";
  return materialized;
}

function weightedChoice(items, weightKey = "weight") {
  const pool = Array.isArray(items) ? items.filter(Boolean) : [];
  if (!pool.length) return null;
  const weighted = pool.map((item) => {
    const weight = Number(item?.[weightKey] ?? 1);
    return { item, weight: Number.isFinite(weight) && weight > 0 ? weight : 0 };
  }).filter((entry) => entry.weight > 0);
  if (!weighted.length) return pool[randomInt(0, pool.length - 1)];
  const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  let draw = Math.random() * total;
  for (const entry of weighted) {
    draw -= entry.weight;
    if (draw <= 0) return entry.item;
  }
  return weighted[weighted.length - 1].item;
}

function applyDynamicIncidentPlaceholders(template) {
  if (typeof window.applyDynamicNamePlaceholdersToIncidentTemplate === "function") {
    return window.applyDynamicNamePlaceholdersToIncidentTemplate(template);
  }
  return template;
}

function randomDelimitedText(value) {
  const parts = String(value || "").split("|").map((part) => part.trim()).filter(Boolean);
  if (!parts.length) return value || "";
  return parts[randomInt(0, parts.length - 1)];
}

function normalizeSearch(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function callTypeTag(type) {
  if (type === "transport" || type === "scheduled" || type === "notice") return "19222";
  return "112";
}

function defaultLocationLabel() {
  return state.center?.name || "Einsatzgebiet";
}

function openIncidentDialog(source = null, { showSupportGroups = false } = {}) {
  const incident = typeof source === "string"
    ? state.incidents.find((item) => item.id === source)
    : source?.assigned ? source : null;
  const call = incident || source || state.pendingCall;
  if (!call) return;

  const isTestDraft = !incident && source?.isTestIncident && canUseAdvancedAdmin();
  state.testIncidentDraft = isTestDraft ? call : null;
  state.editingIncidentId = incident?.id || null;
  state.selectedDialogVehicleIds = new Set();
  state.selectedDialogGroupIds = new Set();
  state.suggestedDialogGroupIds = new Set();
  state.showForeignVehiclesInDialog = false;
  state.showSupportGroupsInDialog = showSupportGroups;
  el.incidentDialog.querySelector(".modal-header h2").textContent = incident ? "Einsatz bearbeiten" : "Neuen Einsatz erstellen";
  el.incidentLocation.value = call.location || defaultLocationLabel();
  populateKeywordSelectGrouped();
  const presetKeyword = incident || isTestDraft || (call.modId && call.modId !== "manv");
  el.incidentKeyword.value = presetKeyword ? call.keyword || "" : "";
  setIncidentSignal(call.signal ? "yes" : "no");
  for (const [service, input] of [["FW", el.incidentFw], ["POL", el.incidentPol]]) {
    input.checked = (incident || isTestDraft || call.modId) && Boolean(call.requiredServices?.includes(service)
      || (call.services?.[service] && call.services[service].status !== "nicht alarmiert"));
  }
  el.incidentNote.value = call.note || "";
  renderIncidentCallText(call);
  renderIncidentTransportTarget(call);
  el.incidentBookedTransportTime.value = plannedTransportBookingActive(call) ? plannedTransportBookingLabel(call) : "";
  if (el.incidentPatientConditions) {
    el.incidentPatientConditions.hidden = true;
    el.incidentPatientConditions.innerHTML = "";
  }
  document.querySelector("#create-incident-button").textContent = incident ? "Änderungen speichern" : "Einsatz erstellen";
  document.querySelector("#create-alarm-button").textContent = incident ? "Speichern & weitere alarmieren" : "Erstellen & alarmieren";
  renderDispositionSuggestion();
  renderDialogVehicles(call, incident);
  showFloatingDialog(el.incidentDialog, { width: 620 });
  updateCallControls();
}

function renderIncidentCallText(source) {
  const text = String(source?.callerText || source?.callText || "").trim();
  hideIncidentCallText();
  el.incidentCallTextButton.hidden = !text;
  el.incidentCallText.textContent = text;
}

function hideIncidentCallText() {
  if (el.incidentCallTextPanel.matches(":popover-open")) el.incidentCallTextPanel.hidePopover();
}

function positionIncidentCallText() {
  const panel = el.incidentCallTextPanel;
  const form = el.incidentForm.getBoundingClientRect();
  const anchor = el.incidentCallTextButton.getBoundingClientRect();
  const right = window.innerWidth - form.right - 20;
  const left = form.left - 20;
  const canDock = Math.max(right, left) >= 215;
  const width = Math.min(330, canDock ? Math.max(right, left) : window.innerWidth - 24);
  const panelLeft = canDock
    ? (right >= left ? form.right + 8 : form.left - width - 8)
    : Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12));
  panel.style.width = `${width}px`;
  panel.style.left = `${panelLeft}px`;
  panel.style.top = `${Math.max(12, Math.min(anchor.top, window.innerHeight - panel.offsetHeight - 12))}px`;
}

function renderIncidentTransportTarget(source) {
  if (!el.incidentTargetInfo) return;
  const destination = source?.fixedDestination || source?.patient?.fixedDestination || null;
  if (!destination || !Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)) {
    el.incidentTargetInfo.hidden = true;
    el.incidentTargetInfo.innerHTML = "";
    return;
  }
  const status = incidentTargetTravelStatus(source, destination);
  el.incidentTargetInfo.hidden = false;
  el.incidentTargetInfo.innerHTML = `
    <strong>Ziel:</strong> ${escapeHtml(destination.label || destination.address || "Zieladresse")}
    <span>${targetTravelMarkup(status)}</span>
  `;
  requestIncidentTargetTravelTime(source, destination);
}

function incidentTargetTravelStatus(source, destination) {
  state.dialogDestinationTravelTimes ||= new Map();
  state.dialogDestinationTravelTimeRequests ||= new Set();
  const key = incidentTargetTravelKey(source, destination);
  if (state.dialogDestinationTravelTimes.has(key)) return state.dialogDestinationTravelTimes.get(key);
  if (state.dialogDestinationTravelTimeRequests.has(key)) return { state: "loading" };
  return { state: "idle" };
}

function targetTravelMarkup(status) {
  if (status?.state === "ready") {
    const minutes = Math.max(1, Math.round(status.durationMs / 60000));
    const source = status.source === "fallback" ? "Fallback" : "OSRM";
    return ` | Einsatzort -> Ziel ca. ${minutes} min (${source})`;
  }
  if (status?.state === "loading") return " | Fahrtzeit wird berechnet...";
  return "";
}

function incidentTargetTravelKey(source, destination) {
  return [
    Number(source?.lat).toFixed(5),
    Number(source?.lng).toFixed(5),
    Number(destination.lat).toFixed(5),
    Number(destination.lng).toFixed(5)
  ].join("|");
}

async function requestIncidentTargetTravelTime(source, destination) {
  if (!source || !destination || state.dialogDestinationTravelTimeRequests?.has(incidentTargetTravelKey(source, destination))) return;
  state.dialogDestinationTravelTimes ||= new Map();
  state.dialogDestinationTravelTimeRequests ||= new Set();
  const key = incidentTargetTravelKey(source, destination);
  if (state.dialogDestinationTravelTimes.has(key)) return;
  state.dialogDestinationTravelTimeRequests.add(key);
  try {
    const route = await buildRoute({ type: "KTW", lat: source.lat, lng: source.lng }, destination);
    state.dialogDestinationTravelTimes.set(key, {
      state: "ready",
      durationMs: Math.max(1, route.baseDurationMs || 0),
      source: route.source
    });
  } catch {
    state.dialogDestinationTravelTimes.set(key, { state: "error" });
  } finally {
    state.dialogDestinationTravelTimeRequests.delete(key);
  }
  if (el.incidentDialog?.open && currentIncidentDialogSource()?.id === source.id) renderIncidentTransportTarget(source);
}

function renderDispositionSuggestion() {
  const source = currentIncidentDialogSource();
  const incident = state.editingIncidentId ? source : null;
  const defaults = dispositionDefaults(source);
  el.incidentBookedTransportRow.hidden = (source?.type !== "scheduled" && defaults?.type !== "scheduled");
  const required = defaults ? addElrdToRequiredForDialog(defaults.required, source) : [];
  el.dispositionSuggestion.hidden = !defaults;
  el.applyDispositionSuggestion.hidden = !defaults;
  if (defaults) {
    const policy = automaticDispositionPolicy(source, el.incidentKeyword.value, state.center.manvSegTransportCount, state.manvAvailable);
    const groups = Object.entries(policy.components).filter(([, count]) => count > 0)
      .map(([kind, count]) => `${count} ${SUPPORT_COMPONENT_LABELS[kind]}`);
    const vehicleRequirements = policy.components.sanel ? required.filter((type) => type !== "UG-SANEL") : required;
    const disposition = formatDisposition(vehicleRequirements, [...(defaults.requiredServices || []), ...groups]);
    el.dispositionSuggestionText.textContent = `${disposition} · ${defaults.signal ? "SoSi" : "ohne SoSi"}`;
  }
  if (source && el.dialogVehicleTools.querySelector(".quick-vehicle-picker")) {
    renderQuickVehicleButtons(source, new Set([...(incident?.assigned || []), ...state.selectedDialogVehicleIds]), incident);
  }
  renderIncidentSelectedTypes(incident);
}

function automaticDispositionPolicy(source, keyword, mapTransportCount, manvAvailable) {
  const label = (keyword ?? source?.keyword ?? "").trim();
  const plan = rdKeywords.find((entry) => entry.label === label);
  const manv = /\bMANV\b/i.test(label) || (label && !plan && source?.modId === "manv");
  if (!manv) {
    const components = plan?.components || {};
    return { allowUgrd: /^RD\s+[45]\b/i.test(label),
      components: manvAvailable ? components : { transport: components.transport } };
  }

  const data = source?.modScenario?.data || {};
  const count = data.count ?? Number(label.match(/\bMANV\s+(?:ab\s+)?(\d+)/i)?.[1]);
  const tier = count >= 100 ? "ab 100" : count >= 51 ? "51-100" : count >= 26 ? "26-50" : count >= 16 ? "16-25" : "10-15";
  const components = plan?.components || rdKeywords.find((entry) => entry.label === `RD MANV ${tier}`).components;
  const configured = data.segTransport ?? mapTransportCount;
  const transports = Number.isInteger(configured) ? Math.max(0, Math.min(25, configured)) : components.transport;
  const treatment = Number.isInteger(data.segTreatmentCount) ? Math.max(0, Math.min(10, data.segTreatmentCount))
    : data.segTreatment === false ? 0 : components.treatment;
  return { allowUgrd: true, components: manvAvailable
    ? { sanel: data.ug === false ? 0 : 1, treatment, transport: transports }
    : { transport: transports } };
}

function selectDispositionComponents(call, incident, requirements) {
  const groups = state.center.supportGroups || [];
  const selected = new Set(state.selectedDialogGroupIds);
  for (const [kind, count] of Object.entries(requirements)) {
    const matching = groups.filter((group) => supportGroupKind(group) === kind);
    const needed = count - matching.filter((group) => selected.has(group.id)
      || (incident && state.supportGroupStates[group.id]?.incidentId === incident.id)).length;
    if (needed <= 0) continue;
    const candidates = matching.filter((group) => !selected.has(group.id) && supportGroupCanAlarm(group))
      .sort((a, b) => distanceToCall(supportGroupLocation(state.center, a), call)
        - distanceToCall(supportGroupLocation(state.center, b), call));
    for (const group of candidates.slice(0, needed)) {
      selected.add(group.id);
      state.suggestedDialogGroupIds.add(group.id);
    }
  }
  state.selectedDialogGroupIds = selected;
  if (selected.size) state.showSupportGroupsInDialog = true;
  return groups.some((group) => supportGroupKind(group) === "sanel" && (selected.has(group.id)
    || (incident && state.supportGroupStates[group.id]?.incidentId === incident.id)));
}

function confirmDispositionDeviation(issues) {
  const dialog = el.dispositionDeviation;
  hideIncidentCallText();
  el.dispositionDeviationReason.value = "";
  dialog.returnValue = "";
  el.dispositionDeviationReasons.replaceChildren(...issues.map((issue) => {
    const item = document.createElement("li");
    item.textContent = issue;
    return item;
  }));
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => {
      resolve(dialog.returnValue === "confirm" ? el.dispositionDeviationReason.value : "");
    }, { once: true });
    showDialog(dialog);
  });
}

function dispositionDeviationReasons(required, vehicles) {
  const selected = vehicles.filter((type) => !isStabilizerVehicle(type));
  if (!selected.length) return [];
  const missing = missingDispositionVehicleTypes(required, selected);
  const issues = [];
  const plannedRtw = required.filter((type) => type === "RTW").length;
  const selectedRtw = selected.filter((type) => type === "RTW").length;
  const rtwCoveredByItw = plannedRtw - selectedRtw - missing.filter((type) => type === "RTW").length;
  if (rtwCoveredByItw > 0) {
    issues.push("Für dieses Stichwort ist ein RTW vorgesehen. Ein ITW übernimmt diese Aufgabe.");
  }
  const plannedKtw = required.filter((type) => type === "KTW").length;
  const selectedKtw = selected.filter((type) => type === "KTW").length;
  const otherKtwCoverage = plannedKtw - selectedKtw - missing.filter((type) => type === "KTW").length;
  if (missing.includes("RTW")) {
    issues.push(selectedKtw > plannedKtw
      ? "Für dieses Stichwort ist ein RTW vorgesehen. Ein KTW deckt diese Anforderung nicht ab."
      : "Für dieses Stichwort fehlt ein RTW oder ein gleichwertiges Fahrzeug.");
  }
  if (otherKtwCoverage > 0) {
    const replacement = selected.includes("RTW") ? "Ein RTW" : "Ein ITW";
    issues.push(`${replacement} übernimmt einen Transport, für den das Stichwort einen KTW vorsieht.`);
  }
  const missingDoctors = missing.filter(isDoctorRequirement).length;
  if (missingDoctors) {
    issues.push(missingDoctors === 1
      ? "Das Stichwort sieht einen Notarzt vor. In der Auswahl fehlt ein Notarztmittel."
      : `Für dieses Stichwort fehlen ${missingDoctors} Notarztmittel.`);
  }
  return issues;
}

function applyDispositionSuggestion() {
  const source = currentIncidentDialogSource();
  const defaults = dispositionDefaults(source);
  if (!defaults || !source) return;
  const incident = state.editingIncidentId ? state.incidents.find((item) => item.id === state.editingIncidentId) : null;
  const unavailableIds = new Set(incident?.assigned || []);
  const redispatchWarnings = [];
  state.selectedDialogVehicleIds = new Set();
  for (const id of state.suggestedDialogGroupIds) state.selectedDialogGroupIds.delete(id);
  state.suggestedDialogGroupIds.clear();
  const policy = automaticDispositionPolicy(source, el.incidentKeyword.value, state.center.manvSegTransportCount, state.manvAvailable);
  const options = { ...policy, allowStatus3WithoutSignal: defaults.type === "emergency" && Boolean(defaults.signal) };
  const hasUgSanEl = selectDispositionComponents(source, incident, policy.components);
  const occupiedTypes = state.vehicles.filter((vehicle) => unavailableIds.has(vehicle.id)).map((vehicle) => vehicle.type);
  const required = addElrdToRequiredForDialog(defaults.required || [], source);
  setIncidentSignal(defaults.signal ? "yes" : "no");
  setIncidentSupportServices(defaults.requiredServices || []);
  missingDispositionVehicleTypes(required, occupiedTypes).forEach((type) => {
    if (type === "UG-SANEL" && hasUgSanEl) return;
    const vehicle = nearestDispositionVehicle(source, type, unavailableIds, options);
    if (!vehicle) {
      if (type === "UG-SANEL") selectDispositionComponents(source, incident, { sanel: 1 });
      return;
    }
    state.selectedDialogVehicleIds.add(vehicle.id);
    if (vehicle.foreign) state.showForeignVehiclesInDialog = true;
    unavailableIds.add(vehicle.id);
    if (vehicle.status === 3 || vehicleCanBeRedispatchedBeforeResponse(vehicle)) redispatchWarnings.push(redispatchWarningText(vehicle));
  });
  if (redispatchWarnings.length) {
    const message = `Warnung: Folgende Fahrzeuge sind bereits ohne SoSi auf Anfahrt und werden durch den Vorschlag umdisponiert:\n\n${redispatchWarnings.join("\n")}`;
    window.alert(message);
    logRadio(message.replaceAll("\n", " "), "warn", incident?.id || source.id);
  }
  renderDialogVehicles(source, incident);
}

function addElrdToRequiredForDialog(required = [], source = null) {
  const normalized = requiredVehiclesForCenter(required);
  if (source?.modId) return normalized;
  const patientCount = source?.patient?.patients?.length || source?.patients?.length || Number(source?.patientCount) || 1;
  if (!source?.noElrd && patientCount >= 2 && !normalized.includes("ELRD")) normalized.push("ELRD");
  return normalized;
}

function setIncidentSupportServices(services = []) {
  const requiredServices = new Set(services || []);
  el.incidentFw.checked = requiredServices.has("FW");
  el.incidentPol.checked = requiredServices.has("POL");
}

function currentIncidentDialogSource() {
  return state.editingIncidentId
    ? state.incidents.find((item) => item.id === state.editingIncidentId)
    : state.testIncidentDraft || state.pendingCall;
}

function dispositionDefaults(source) {
  const label = el.incidentKeyword.value.trim();
  if (!label && source?.modId === "manv") return null;
  const keyword = findDispositionKeyword(label);
  if (source?.modId === "manv" && keyword && /^RD\s+(?:[45]|MANV)\b/i.test(keyword.label)) {
    const data = source.modScenario?.data;
    const required = /^RD\s+MANV\b/i.test(keyword.label)
      ? keyword.required.filter((type) => (type !== "ELRD" || data?.elrd !== false)
        && (!["LNA", "ORGL"].includes(type) || data?.sanel !== false))
      : keyword.required;
    return {
      ...keyword,
      required: requiredVehiclesForCenter(required),
      requiredServices: [...new Set([...(keyword.requiredServices || []), ...(source.requiredServices || [])])]
    };
  }
  if (source?.modId) return { ...source, required: requiredVehiclesForCenter(source.required) };
  const isTest = source && (source === state.testIncidentDraft || (source.assigned && source.isTestIncident));
  return isTest ? { ...source, required: requiredVehiclesForCenter(source.required) } : keyword;
}

function nearestDispositionVehicle(call, type, unavailableIds, options = {}) {
  const exact = nearestFreeVehicleOfType(call, type, unavailableIds, options);
  if (exact) return exact;
  const redispatchExact = options.allowStatus3WithoutSignal
    ? nearestRedispatchableStatus3VehicleOfType(call, type, unavailableIds, options)
    : null;
  if (redispatchExact) return redispatchExact;
  if (type === "NEF") {
    return nearestFreeOrRedispatchVehicleOfType(call, "VEF", unavailableIds, options)
      || nearestFreeOrRedispatchVehicleOfType(call, "RTH", unavailableIds, options)
      || nearestFreeOrRedispatchVehicleOfType(call, "ITH", unavailableIds, options)
      || nearestFreeOrRedispatchVehicleOfType(call, "ITW", unavailableIds, options);
  }
  if (type === "KTW") return nearestFreeOrRedispatchVehicleOfType(call, "RTW", unavailableIds, options) || nearestFreeOrRedispatchVehicleOfType(call, "ITW", unavailableIds, options);
  if (type === "RTW") return nearestFreeOrRedispatchVehicleOfType(call, "ITW", unavailableIds, options);
  if (type === "RTH") return nearestFreeOrRedispatchVehicleOfType(call, "ITH", unavailableIds, options);
  return null;
}

function nearestFreeOrRedispatchVehicleOfType(call, type, unavailableIds, options = {}) {
  return nearestFreeVehicleOfType(call, type, unavailableIds, options)
    || (options.allowStatus3WithoutSignal ? nearestRedispatchableStatus3VehicleOfType(call, type, unavailableIds, options) : null);
}

function nearestRedispatchableStatus3VehicleOfType(call, type, unavailableIds, options) {
  return state.vehicles
    .filter((vehicle) => vehicle.type === type
      && (vehicle.status === 3 || vehicleCanBeRedispatchedBeforeResponse(vehicle))
      && !vehicle.foreign
      && automaticDispositionVehicle(vehicle, options)
      && !unavailableIds.has(vehicle.id)
      && !vehicle.routeMeta?.signal
      && !vehicle.dispatchSignal)
    .sort((a, b) => distanceToCall(a, call) - distanceToCall(b, call))[0] || null;
}

function redispatchWarningText(vehicle) {
  const previous = state.incidents.find((item) => item.id === vehicle.incidentId || item.id === vehicle.nextIncidentId);
  const status = vehicleCanBeRedispatchedBeforeResponse(vehicle) ? "Status C" : `Status ${vehicle.status}`;
  return `- ${vehicle.shortName || vehicle.name} (${status})${previous ? ` von ${previous.keyword}` : ""}`;
}

function formatDisposition(required = [], services = []) {
  return [...vehicleTypeCounts(normalizeRequiredVehicles(required)), ...(services || [])].join(", ") || "Lage erkunden";
}

function vehicleTypeCounts(types) {
  const counts = new Map();
  types.forEach((type) => counts.set(type, (counts.get(type) || 0) + 1));
  return [...counts].map(([type, count]) => `${count} ${type === "HVO" ? "HvO" : type}`);
}

function missingDispositionVehicleTypes(required, selected) {
  return missingRequiredTypesForResources(required, selected, (type, outstanding) =>
    outstanding.filter((requirement) => vehicleSatisfiesRequirement(type, requirement))
  );
}

async function submitIncidentDialog(event) {
  event.preventDefault();
  if (el.dispositionDeviation.open) return;
  const submitter = event.submitter;
  if (submitter?.value === "cancel") {
    state.editingIncidentId = null;
    el.incidentDialog.close();
    updateCallControls();
    return;
  }

  const editingIncident = state.editingIncidentId
    ? state.incidents.find((item) => item.id === state.editingIncidentId)
    : null;
  const source = currentIncidentDialogSource();
  if (!source) return;
  const isTestDraft = source === state.testIncidentDraft;
  if (isTestDraft && !canUseAdvancedAdmin()) return;

  const enteredKeyword = el.incidentKeyword.value.trim();
  if (!enteredKeyword && source.modId === "manv") {
    el.incidentKeyword.value = "";
    el.incidentKeyword.reportValidity();
    return;
  }
  const keyword = keywordForCenter(enteredKeyword || source.keyword || "Eigener Einsatz");
  const selectedKeyword = findDispositionKeyword(keyword);
  const defaults = dispositionDefaults(source) || selectedKeyword || {
    type: source.type || "emergency",
    required: source.required || ["RTW"],
    signal: Boolean(source.signal)
  };
  const defaultRequired = requiredVehiclesForCenter(defaults.required);
  const selectedIds = [...state.selectedDialogVehicleIds];
  const selectedGroups = [...state.selectedDialogGroupIds];
  let deviationReason = "";
  if (submitter?.value === "alarm" && !isTestDraft && !editingIncident?.isTestIncident && selectedKeyword) {
    const selected = state.vehicles.filter((vehicle) => state.selectedDialogVehicleIds.has(vehicle.id) && !isStabilizerVehicle(vehicle.type));
    if (selected.length) {
      const ids = new Set([...selected.map((vehicle) => vehicle.id), ...(editingIncident?.assigned || [])]);
      const types = state.vehicles.filter((vehicle) => ids.has(vehicle.id)).map((vehicle) => vehicle.type);
      const issues = dispositionDeviationReasons(defaultRequired, types);
      if (issues.length) {
        deviationReason = await confirmDispositionDeviation(issues);
        if (!deviationReason || !el.incidentDialog.open || currentIncidentDialogSource() !== source) return;
      }
    }
  }
  const fallbackLat = Number.isFinite(source.lat) ? source.lat : state.center.mapCenter[0];
  const fallbackLng = Number.isFinite(source.lng) ? source.lng : state.center.mapCenter[1];
  const existingServices = editingIncident?.services || source.services || {};
  const selectedRequiredServices = [el.incidentFw.checked ? "FW" : null, el.incidentPol.checked ? "POL" : null].filter(Boolean);
  const type = editingIncident?.type === "scheduled" ? "scheduled" : defaults.type;
  const booking = el.incidentBookedTransportTime.value;
  let bookedTransportMinute = null;
  if (type === "scheduled" && booking) {
    if (plannedTransportBookingActive(source) && booking === plannedTransportBookingLabel(source)) {
      bookedTransportMinute = source.bookedTransportMinute;
    } else {
      bookedTransportMinute = Math.floor(state.absoluteMinute / 1440) * 1440 + startingMinute(booking);
      if (bookedTransportMinute < Math.floor(state.absoluteMinute)) bookedTransportMinute += 1440;
    }
  }
  const incidentData = {
    ...source,
    keyword,
    type,
    bookedTransportMinute,
    required: defaultRequired,
    signal: el.incidentSignal.value === "yes",
    requiredServices: selectedRequiredServices,
    services: {
      FW: existingServices.FW || createServiceState(),
      POL: existingServices.POL || createServiceState()
    },
    callerName: source.callerName,
    location: el.incidentLocation.value.trim() || source.location || defaultLocationLabel(),
    lat: fallbackLat,
    lng: fallbackLng,
    note: el.incidentNote.value.trim()
  };
  const incident = editingIncident || createIncident(incidentData, { testIncident: isTestDraft });
  if (editingIncident) {
    const updatedPatient = updatePatientProfile(editingIncident.patient, incidentData);
    Object.assign(editingIncident, incidentData, {
      patient: updatedPatient,
      required: updatedPatient.requiredVehicles,
      requiredServices: requiredExternalServices(incidentData, updatedPatient)
    });
    if (!updatedPatient.patients.some((patient) => patient.transporting) && !hasRequiredVehicles(editingIncident)) {
      editingIncident.status = "in Bearbeitung";
    }
    logRadio(`Einsatz bearbeitet: ${editingIncident.keyword} in ${editingIncident.location}.`, "radio", editingIncident.id);
  }

  if (!editingIncident && !isTestDraft) {
    completePendingCall(source.id);
  }
  state.editingIncidentId = null;
  state.testIncidentDraft = null;
  el.incidentDialog.close();
  updateCallControls();
  renderAll();
  (incident.requiredServices || []).forEach((service) => {
    if (incident.services?.[service]?.status === "nicht alarmiert") alarmService(incident.id, service);
  });

  if (submitter?.value === "alarm") {
    if (deviationReason) logRadio(`${incident.keyword}: Abweichende Disposition bestätigt (${deviationReason}).`, "warn", incident.id);
    alarmIncidentResources(incident, selectedIds, selectedGroups);
  }
}

function showPendingCallOnMap() {
  const source = el.incidentDialog.open ? currentIncidentDialogSource() : state.pendingCall;
  if (!source || !state.mapReady) return;
  const lat = Number.isFinite(source.lat) ? source.lat : state.center.mapCenter[0];
  const lng = Number.isFinite(source.lng) ? source.lng : state.center.mapCenter[1];
  state.map.setView([lat, lng], 15);
  L.popup()
    .setLatLng([lat, lng])
    .setContent(`<strong>${escapeHtml(source.location || defaultLocationLabel())}</strong>`)
    .openOn(state.map);
}

function createIncident(call, { testIncident = false } = {}) {
  const patientProfile = createPatientProfile(call);
  const incident = {
    id: call.id,
    type: call.type,
    keyword: keywordForCenter(call.keyword),
    location: call.location || defaultLocationLabel(),
    callerName: call.callerName,
    note: call.note || "",
    required: patientProfile.requiredVehicles,
    noElrd: Boolean(call.noElrd),
    skipKtwHandover: call.skipKtwHandover === true,
    tnaProbability: clampProbability(call.tnaProbability),
    signal: call.signal,
    priority: call.priority,
    locationSource: call.locationSource || "",
    lat: Number.isFinite(call.lat) ? call.lat : state.center.mapCenter[0],
    lng: Number.isFinite(call.lng) ? call.lng : state.center.mapCenter[1],
    createdAtMinute: state.minute,
    createdAtAbsoluteMinute: state.absoluteMinute,
    bookedTransportMinute: call.bookedTransportMinute ?? null,
    status: "offen",
    firstUnitOnSceneAtMinute: null,
    assigned: [],
    patient: patientProfile,
    transportRequest: null,
    transportRequests: [],
    requiredServices: requiredExternalServices(call, patientProfile),
    services: {
      FW: call.services?.FW || createServiceState(),
      POL: call.services?.POL || createServiceState()
    }
  };
  if (testIncident) {
    incident.isTestIncident = true;
    incident.tnaTest = call.tnaTest;
  }
  if (call.modId) {
    incident.modId = call.modId;
    incident.modScenarioId = call.modScenarioId;
    incident.modScenario = call.modScenario;
  }
  state.incidents.unshift(incident);
  state.selectedIncidentId = incident.id;
  logRadio(`Neuer Einsatz: ${incident.keyword} in ${incident.location}.`, "warn", incident.id);
  if (incident.modId) appMods.incidentEvent("incident.created", incident, {
    scenarioId: incident.modScenarioId, scenario: incident.modScenario
  });
  return incident;
}

function createServiceState() {
  return {
    status: "nicht alarmiert",
    eta: null,
    arriveAtMinute: null,
    alarmedAt: null
  };
}

function requiredExternalServices(call, patientProfile) {
  const services = new Set(call.requiredServices || []);
  ["FW", "POL"].forEach((service) => {
    if (call.services?.[service] && call.services[service].status !== "nicht alarmiert") services.add(service);
  });
  if (call.needsFW) services.add("FW");
  if (call.needsPOL) services.add("POL");
  (patientProfile.patients || []).forEach((patient) => {
    if (patient.needsFW) services.add("FW");
    if (patient.needsPOL) services.add("POL");
  });
  return [...services].filter((service) => service === "FW" || service === "POL");
}

function createPatientProfile(call) {
  const keyword = call.keyword || "";
  const critical = keyword.includes("RD 2") || keyword.includes("MANV") || (call.required || []).some(isDoctorRequirement);
  const trauma = keyword.includes("Trauma") || keyword.includes("Verkehrsunfall");
  const child = keyword.includes("Kind") || keyword.includes("Säugling");
  const transport = call.type === "transport" || keyword.includes("KTP") || keyword.includes("Verlegung");
  const departmentKey = call.requiredDepartmentKey || call.requiredDepartmentKeys?.[0] || departmentKeyForKeyword(keyword, trauma, child);
  const patients = call.modId ? [] : applyPatientConditionReports(normalizePatients(call, departmentKey), call.patientConditions);
  const requiredVehicles = call.modId ? hardRequiredVehicles(call.required)
    : applyElrdRequirement(aggregateRequiredVehicles(patients, call.required || ["RTW"]), call, patients);
  return {
    condition: transport ? "transportstabil" : critical ? "kritisch" : "stabil",
    status: "unversorgt",
    treatmentStartedAt: null,
    readyForTransport: false,
    transportNeeded: callTransportNeeded(call),
    requiredDepartmentKey: departmentKey,
    requiredDepartmentKeys: call.requiredDepartmentKeys || [departmentKey],
    requiredDepartment: departmentLabels(call.requiredDepartmentKeys || [departmentKey]),
    report: "",
    pendingReport: call.report || "",
    situationReport: call.situationReport || "",
    assistanceReason: call.assistanceReason || "",
    patientCount: patients.length,
    patients,
    requiredVehicles,
    outcome: null,
    fixedDestinationId: call.fixedDestinationId || null,
    fixedDestination: call.fixedDestination || null,
    destinationMode: call.destinationMode || "none",
    destinationPoiProbability: clampProbability(call.destinationPoiProbability),
    destinationPoiCategories: listValue(call.destinationPoiCategories),
    destinationPoiIds: listValue(call.destinationPoiIds)
  };
}

function updatePatientProfile(existing, call) {
  const next = createPatientProfile(call);
  const patients = call.modId && existing ? existing.patients
    : applyPatientConditionReports(existing?.patients?.length ? existing.patients : next.patients, call.patientConditions);
  return {
    ...next,
    situationReported: existing?.situationReported,
    situationRequested: existing?.situationRequested,
    situationReportText: existing?.situationReportText,
    status: existing?.status || next.status,
    treatmentStartedAt: existing?.treatmentStartedAt || null,
    readyForTransport: existing?.readyForTransport || false,
    outcome: existing?.outcome || null,
    report: existing?.report || "",
    pendingReport: existing?.pendingReport || next.pendingReport,
    situationReport: existing?.situationReport || next.situationReport,
    assistanceReason: existing?.assistanceReason || next.assistanceReason,
    patients,
    patientCount: patients.length,
    requiredVehicles: call.modId ? next.requiredVehicles
      : applyElrdRequirement(aggregateRequiredVehicles(patients, call.required), call, patients)
  };
}

function applyPatientConditionReports(patients, patientConditions = {}) {
  return (patients || []).map((patient) => {
    if (!Object.prototype.hasOwnProperty.call(patientConditions, patient.id)) return patient;
    return { ...patient, conditionReport: patientConditions[patient.id]?.trim() || "" };
  });
}

function normalizePatients(call, fallbackDepartmentKey) {
  if (Array.isArray(call.patients) && call.patients.length) {
    return call.patients.map((patient, index) => {
      const required = hardRequiredVehicles(requiredVehiclesForCenter(
        resolvePatientRequirement(patient.required || patient.options || [{ vehicles: patient.vehicles || ["RTW"], probability: 1 }])
      ));
      const acuity = normalizePatientAcuity(patient.acuity || patient.patientAcuity || (call.type === "scheduled" ? "planned-transport" : "stable"));
      const effectiveRequired = acuity === "reanimation" ? ["RTW", "NEF"] : required;
      const refOnly = acuity !== "reanimation" && required.length > 0 && required.every((type) => type === "REF");
      return {
        id: patient.id || `pat-${index + 1}`,
        label: patient.label || `Pat ${index + 1}`,
        required: effectiveRequired,
        acuity,
        reanimationCase: Boolean(patient.reanimationCase),
        requiredDepartmentKey: (patient.requiredDepartmentKeys || [patient.requiredDepartmentKey || fallbackDepartmentKey])[0],
        requiredDepartmentKeys: patient.requiredDepartmentKeys || [patient.requiredDepartmentKey || fallbackDepartmentKey],
        requiredDepartment: departmentLabels(patient.requiredDepartmentKeys || [patient.requiredDepartmentKey || fallbackDepartmentKey]),
        transportSignalProbability: Number(patient.transportSignalProbability) || 0,
        requiresDoctorAccompaniment: acuity === "reanimation" || Boolean(patient.requiresDoctorAccompaniment),
        needsFW: Boolean(patient.needsFW),
        needsPOL: Boolean(patient.needsPOL),
        recommendedVehicles: normalizeRequiredVehicles(patient.recommendedVehicles || []),
        conditionReport: patient.conditionReport || patient.patientCondition || patient.report || "",
        noTransportProbability: refOnly ? 1 : clampProbability(patient.noTransportProbability),
        noTransportText: patient.noTransportText || (refOnly ? "Ambulante Versorgung durch REF ausreichend, kein Transport." : "Ambulante Versorgung ausreichend, kein Transport."),
        transportNeeded: refOnly ? false : patient.transportNeeded !== false,
        assignedVehicles: []
      };
    });
  }
  const count = Math.max(1, Number(call.patientCount) || 1);
  const baseRequired = hardRequiredVehicles(requiredVehiclesForCenter(call.required?.length ? call.required : ["RTW"]));
  const baseAcuity = normalizePatientAcuity(call.acuity || (call.type === "scheduled" ? "planned-transport" : "stable"));
  const effectiveBaseRequired = baseAcuity === "reanimation" ? ["RTW", "NEF"] : baseRequired;
  const baseRefOnly = baseAcuity !== "reanimation" && baseRequired.length > 0 && baseRequired.every((type) => type === "REF");
  return Array.from({ length: count }, (_, index) => ({
    id: `pat-${index + 1}`,
    label: `Pat ${index + 1}`,
    required: index === 0 ? [...effectiveBaseRequired] : ["RTW"],
    acuity: baseAcuity,
    reanimationCase: false,
    requiredDepartmentKey: fallbackDepartmentKey,
    requiredDepartmentKeys: [fallbackDepartmentKey],
    requiredDepartment: departmentLabels([fallbackDepartmentKey]),
    needsFW: false,
    needsPOL: false,
    requiresDoctorAccompaniment: baseAcuity === "reanimation",
    conditionReport: "",
    recommendedVehicles: normalizeRequiredVehicles(call.recommendedVehicles || []),
    noTransportProbability: baseRefOnly ? 1 : 0,
    noTransportText: baseRefOnly ? "Ambulante Versorgung durch REF ausreichend, kein Transport." : "Ambulante Versorgung ausreichend, kein Transport.",
    transportNeeded: baseRefOnly ? false : callTransportNeeded(call),
    assignedVehicles: []
  }));
}

function normalizePatientAcuity(value) {
  const text = String(value || "").toLowerCase();
  if (["planned", "planned-transport", "planbar", "ktp"].includes(text)) return "planned-transport";
  if (["potential-critical", "potentially-critical", "potentiell kritisch", "potenziell kritisch"].includes(text)) return "potential-critical";
  if (["critical", "kritisch"].includes(text)) return "critical";
  if (["reanimation", "cpr", "rea"].includes(text)) return "reanimation";
  return "stable";
}

function callTransportNeeded(call) {
  if (Object.prototype.hasOwnProperty.call(call || {}, "transportNeeded")) return call.transportNeeded !== false;
  return call?.type !== "scheduled";
}

function clampProbability(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(1, number));
}

function resolvePatientRequirement(options) {
  if (Array.isArray(options) && options.every((option) => typeof option === "string")) {
    return normalizeRequiredVehicles(options);
  }
  const choices = Array.isArray(options) ? options : [{ vehicles: ["RTW"], probability: 1 }];
  const total = choices.reduce((sum, option) => sum + (Number(option.probability) || 0), 0) || 1;
  let draw = Math.random() * total;
  for (const option of choices) {
    draw -= Number(option.probability) || 0;
    if (draw <= 0) return normalizeRequiredVehicles(option.vehicles || option.required || []);
  }
  return normalizeRequiredVehicles(choices.at(-1)?.vehicles || choices.at(-1)?.required || ["RTW"]);
}

function aggregateRequiredVehicles(patients, fallback = ["RTW"]) {
  const required = hardRequiredVehicles(patients.flatMap((patient) => patient.required || []));
  return required.length ? required : hardRequiredVehicles(fallback);
}

function hardRequiredVehicles(required = []) {
  return normalizeRequiredVehicles(required).filter((type) => !["HVO", "FR"].includes(type));
}

function applyElrdRequirement(required, call, patients = []) {
  const normalized = normalizeRequiredVehicles(required);
  const needsElrd = !call?.noElrd && (patients || []).filter(Boolean).length >= 2;
  if (needsElrd && !normalized.includes("ELRD")) normalized.push("ELRD");
  return normalized;
}

function normalizeRequiredVehicles(required = []) {
  return (required || []).filter(Boolean).map((type) => {
    const normalized = String(type).trim().toUpperCase();
    if (normalized === "HVO" || normalized === "HVO/FR") return "HVO";
    return normalized === "VEF" || normalized === "RTH" ? "NEF" : normalized;
  });
}

function departmentKeyForKeyword(keyword, trauma = false, child = false) {
  if (child) return "pediatrics";
  if (trauma) return "trauma";
  if (keyword.includes("Herz") || keyword.includes("Kreislauf")) return "cardiology";
  if (keyword.includes("Atmung")) return "internal";
  if (keyword.includes("Neuro")) return "neurology";
  if (keyword.includes("Psych")) return "psychiatry";
  if (keyword.includes("Geburt")) return "obstetrics";
  if (keyword.includes("KTP") || keyword.includes("Verlegung")) return "internal";
  return "internal";
}

function departmentLabel(key) {
  if (key === "emergency") return "Innere Medizin";
  return (window.departmentCatalog || []).find((department) => department.key === key)?.label || key || "Innere Medizin";
}

function departmentLabels(keys) {
  const normalized = (keys || []).filter(Boolean).map(normalizeDepartmentKey);
  return normalized.length ? normalized.map(departmentLabel).join(" / ") : "kein Klinikziel";
}

function normalizeDepartmentKey(key) {
  return key === "emergency" ? "internal" : key;
}
