const state = {
  mapData: {
    id: "new-map",
    name: "Neue Karte",
    weather: "Leichter Regen, 12 C",
    mapCenter: [49.0134, 12.1016],
    zoom: 13,
    stations: [],
    hospitals: [],
    poi: [],
    supportGroups: [],
    supportStations: [],
    coverageGeoJson: null,
    weightZones: [],
    callRates: defaultCallRates()
  },
  editingId: null,
  editingUnits: [],
  editingUnitId: null,
  editingPoiCategories: new Set(),
  pinMode: false,
  coverageMarkers: [],
  importedPoiResults: [],
  importedOsmData: null,
  failedOsmTiles: [],
  osmImportRunning: false,
  osmImportPauseAfterTile: false,
  osmImportAbort: false,
  showOsmAddressDiagnostics: false,
  showAllRoadDiagnostics: false,
  osmRoadPoolLayers: [],
  boundaryResults: [],
  weightBoundaryResults: [],
  pointListFilter: "station",
  mapLoad: null,
  mapOsmReady: true,
  mapSaving: false,
  scenarioMods: [],
  modMapEditors: [],
  editingSupportComponents: [],
  editingSupportGroupId: null,
  editingSupportUnits: [],
  editingSupportUnitId: null,
  showPoiMarkers: false,
  map: null,
  coverageLayer: null,
  layers: []
};

const el = Object.fromEntries([
  "map-name", "map-creator", "type", "name", "address", "address-label", "foreign-point", "foreign-availability-row", "foreign-availability", "geocode", "lat", "lng",
  "rates", "mod-scenarios", "status3-signal", "status3-normal", "tna-enabled", "tna-failure", "manv-seg-transport-count",
  "new-station", "new-hospital", "new-poi", "new-support-station", "edit-coverage", "edit-weight-zones", "point-dialog", "point-form", "coverage-form", "weight-form", "form-title",
  "cancel-edit", "cancel-coverage", "unit-section", "unit-section-title", "unit-section-hint", "hospital-section", "departments", "hospital-unavailable-probability",
  "pediatric-only", "poi-section", "poi-category-search", "poi-categories", "coverage", "use-bounds", "apply-coverage",
  "boundary-query", "search-boundaries", "replace-boundaries", "add-boundaries", "clear-coverage", "boundary-status", "boundary-results",
  "cancel-weight", "weight-query", "weight-factor", "search-weight-boundaries", "add-weight-zones", "weight-status", "weight-results", "weight-zone-list",
  "osm-poi-categories", "osm-select-all-poi", "osm-clear-poi", "osm-only-roads", "import-roads", "import-outdoor", "import-pois", "retry-osm-failed", "pause-osm-import", "abort-osm-import", "apply-imported-pois", "show-address-diagnostics", "show-all-road-diagnostics", "osm-poi-status", "osm-poi-preview",
  "show-poi-markers", "point-filter-stations", "point-filter-hospitals", "point-filter-poi", "point-filter-support",
  "set-pin", "edit-coverage-pins", "add-coverage-pin",
  "unit-type", "unit-name", "unit-short", "unit-shift", "unit-weather-fallback", "unit-weather-enabled", "unit-weather-name", "unit-weather-short", "unit-responder-availability", "unit-availability-row", "unit-availability-label",
  "unit-turnout", "unit-turnout-row", "add-unit", "cancel-unit-edit", "units-list",
  "support-components-section", "support-components-list", "add-support-component", "legacy-support-unit-form",
  "support-dialog", "support-title", "cancel-support", "support-name",
  "support-kind", "support-availability", "support-availability-label", "support-min", "support-max",
  "support-transport-count", "support-transport-count-field",
  "support-unit-type", "support-unit-name", "support-unit-short", "support-unit-availability", "support-unit-availability-field", "add-support-unit", "cancel-support-unit-edit", "support-units-list", "save-support",
  "use-center", "add", "new", "save", "points", "saved", "map", "point-search", "map-status", "map-library", "map-title", "map-mode", "cancel-pin"
].map((id) => [id.replaceAll("-", "_"), document.querySelector(`#se-${id}`)]));

init();

function init() {
  if (typeof L === "undefined") {
    el.map.textContent = "Die Kartenbibliothek konnte nicht geladen werden. Bitte die Verbindung prüfen und die Seite neu laden.";
    return;
  }
  state.map = L.map(el.map).setView(state.mapData.mapCenter, state.mapData.zoom);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    attribution: "Tiles &copy; Esri"
  }).addTo(state.map);
  state.map.on("click", (event) => {
    if (state.pinMode) {
      finishPinMode(event.latlng);
      return;
    }
    el.lat.value = event.latlng.lat.toFixed(6);
    el.lng.value = event.latlng.lng.toFixed(6);
  });
  el.use_center.addEventListener("click", useCenter);
  el.use_bounds.addEventListener("click", useBoundsAsCoverage);
  el.apply_coverage.addEventListener("click", applyCoverageGeoJson);
  el.search_boundaries.addEventListener("click", searchBoundaries);
  el.replace_boundaries.addEventListener("click", () => applySelectedBoundaries("replace"));
  el.add_boundaries.addEventListener("click", () => applySelectedBoundaries("add"));
  el.clear_coverage.addEventListener("click", clearCoverageGeoJson);
  el.edit_coverage_pins.addEventListener("click", editCoveragePins);
  el.add_coverage_pin.addEventListener("click", addCoveragePin);
  el.geocode.addEventListener("click", geocodeAddress);
  el.set_pin.addEventListener("click", beginPinMode);
  el.cancel_pin.addEventListener("click", () => finishPinMode());
  el.add.addEventListener("click", savePoint);
  el.add_unit.addEventListener("click", addUnit);
  el.cancel_unit_edit.addEventListener("click", cancelUnitEdit);
  el.new_station.addEventListener("click", () => startPointEdit("station"));
  el.new_hospital.addEventListener("click", () => startPointEdit("hospital"));
  el.new_poi.addEventListener("click", () => startPointEdit("poi"));
  el.add_support_component.addEventListener("click", () => startSupportGroupEdit());
  el.new_support_station.addEventListener("click", () => startPointEdit("supportStation"));
  el.edit_coverage.addEventListener("click", showCoverageForm);
  el.edit_weight_zones.addEventListener("click", showWeightForm);
  el.search_weight_boundaries.addEventListener("click", searchWeightBoundaries);
  el.add_weight_zones.addEventListener("click", addSelectedWeightZones);
  el.add_support_unit.addEventListener("click", addSupportUnit);
  el.support_kind.addEventListener("change", updateSupportComponent);
  el.support_transport_count.addEventListener("change", updateSupportTransportCount);
  el.cancel_support_unit_edit.addEventListener("click", cancelSupportUnitEdit);
  el.save_support.addEventListener("click", saveSupportGroup);
  el.osm_select_all_poi.addEventListener("click", () => setOsmPoiSelection(true));
  el.osm_clear_poi.addEventListener("click", () => setOsmPoiSelection(false));
  el.osm_only_roads.addEventListener("click", selectOnlyOsmRoads);
  el.poi_category_search.addEventListener("input", () => renderPoiCategorySelect());
  el.import_pois.addEventListener("click", importOsmPois);
  el.retry_osm_failed.addEventListener("click", retryFailedOsmTiles);
  el.pause_osm_import.addEventListener("click", () => {
    state.osmImportPauseAfterTile = true;
    el.pause_osm_import.textContent = "Pausiert nach Schritt...";
    el.pause_osm_import.disabled = true;
  });
  el.abort_osm_import.addEventListener("click", () => {
    state.osmImportAbort = true;
    el.abort_osm_import.textContent = "Bricht ab...";
    el.abort_osm_import.disabled = true;
  });
  el.apply_imported_pois.addEventListener("click", applyImportedPois);
  el.show_address_diagnostics.addEventListener("change", () => {
    state.showOsmAddressDiagnostics = el.show_address_diagnostics.checked;
    if (!state.showOsmAddressDiagnostics) {
      state.showAllRoadDiagnostics = false;
      el.show_all_road_diagnostics.checked = false;
    }
    render();
  });
  el.show_all_road_diagnostics.addEventListener("change", () => {
    state.showAllRoadDiagnostics = el.show_all_road_diagnostics.checked;
    if (state.showAllRoadDiagnostics) {
      state.showOsmAddressDiagnostics = true;
      el.show_address_diagnostics.checked = true;
    }
    render();
  });
  el.show_poi_markers.addEventListener("change", () => {
    state.showPoiMarkers = el.show_poi_markers.checked;
    render();
  });
  el.point_filter_stations.addEventListener("click", () => setPointListFilter("station"));
  el.point_filter_hospitals.addEventListener("click", () => setPointListFilter("hospital"));
  el.point_filter_poi.addEventListener("click", () => setPointListFilter("poi"));
  el.point_filter_support.addEventListener("click", () => setPointListFilter("support"));
  el.point_search.addEventListener("input", () => renderList(mapEditorPoints()));
  el.map_name.addEventListener("input", updateMapTitle);
  el.cancel_edit.addEventListener("click", closeWorkbench);
  el.cancel_coverage.addEventListener("click", closeWorkbench);
  el.cancel_weight.addEventListener("click", closeWorkbench);
  el.new.addEventListener("click", newMap);
  for (const button of document.querySelectorAll('dialog button[value="cancel"][type="submit"]')) {
    button.formNoValidate = true;
  }
  el.save.addEventListener("click", saveMapFile);
  el.tna_enabled.addEventListener("change", () => {
    if (!state.mapLoad && state.mapOsmReady) {
      setMapStatus("TNA-Einstellung geändert. Zum Übernehmen „Karte speichern“ wählen.");
    }
  });
  document.querySelector("#se-tab-settings").addEventListener("click", renderModScenarioEditor);
  el.type.addEventListener("change", updateVehicleInputs);
  el.foreign_point.addEventListener("change", updateVehicleInputs);
  el.unit_type.addEventListener("change", updateUnitAvailabilityInput);
  el.unit_weather_enabled.addEventListener("change", updateUnitAvailabilityInput);
  renderDepartmentChecks();
  renderOsmImportCategories();
  renderRateEditor();
  renderModScenarioEditor();
  void loadScenarioMods();
  useCenter();
  updateVehicleInputs();
  closeWorkbench();
  render();
  loadSavedMaps();
  new ResizeObserver(() => state.map.invalidateSize({ pan: false })).observe(el.map);
}

function defaultCallRates() {
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    emergency: hour >= 7 && hour <= 22 ? 0.9 : 0.35,
    transport: hour >= 7 && hour <= 18 ? 0.55 : 0.1,
    scheduled: hour >= 7 && hour <= 16 ? 0.25 : 0.02
  }));
}

function renderRateEditor() {
  const rates = normalizeCallRates(state.mapData.callRates);
  state.mapData.callRates = rates;
  el.rates.innerHTML = `
    <span>Std</span><span>112</span><span>19222</span><span>Planbar</span>
  `;
  rates.forEach((rate) => {
    [["hour", rate.hour], ["emergency", rate.emergency], ["transport", rate.transport], ["scheduled", rate.scheduled]].forEach(([key, value]) => {
      if (key === "hour") {
        const label = document.createElement("strong");
        label.textContent = `${String(value).padStart(2, "0")}:00`;
        el.rates.append(label);
        return;
      }
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "0.1";
      input.value = value;
      input.dataset.hour = rate.hour;
      input.dataset.type = key;
      input.addEventListener("input", updateRateFromInput);
      el.rates.append(input);
    });
  });
}

async function loadScenarioMods() {
  try {
    const [response, renderer] = await Promise.all([
      fetch("/api/mods", { signal: AbortSignal.timeout(3000) }), import("./mod-editor.mjs")
    ]);
    if (!response.ok) return;
    const data = await response.json();
    if (Array.isArray(data.mods)) state.scenarioMods = data.mods;
    state.createModEditorFields = renderer.createModEditorFields;
    renderModScenarioEditor();
  } catch {
    // Der Karteneditor kann Mod-Einstellungen auch ohne installiertes Paket bearbeiten.
  }
}

function renderModScenarioEditor() {
  const configured = state.mapData.modScenarios;
  state.modMapEditors = [];
  el.mod_scenarios.replaceChildren(...modScenarioOptions(state.scenarioMods, configured).map((mod) => {
    const section = document.createElement("fieldset");
    section.className = "map-radio-settings";
    const title = document.createElement("legend");
    title.textContent = mod.name;
    const config = normalizeModScenarioConfig(configured?.[mod.id]);
    const save = () => {
      state.mapData.modScenarios = { ...state.mapData.modScenarios, [mod.id]: config };
    };
    const toggleLabel = document.createElement("label");
    toggleLabel.className = "check-row";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = config.enabled;
    toggleLabel.append(checkbox, document.createTextNode(` ${mod.name} für diese ILS aktivieren`));
    const rates = document.createElement("div");
    rates.className = "form-grid two";
    const hint = document.createElement("small");
    hint.className = "inline-hint";
    hint.textContent = mod.installed
      ? (mod.id === "manv" ? "Chance pro Stunde im jeweiligen Sechs-Stunden-Block." : "Chance auf einen Einsatz pro Zeitblock.")
      : "Mod fehlt. Die Einstellungen werden gespeichert und sind bis zur Installation inaktiv.";
    const inputs = modScenarioWindows.map((window, index) => {
      const label = document.createElement("label");
      label.textContent = `${mod.name} ${window} (${mod.id === "manv" ? "% pro Stunde" : "%"})`;
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.max = "100";
      input.step = "0.01";
      input.value = config.chanceByBlock[index];
      input.disabled = !config.enabled;
      input.addEventListener("input", () => {
        config.chanceByBlock[index] = Math.max(0, Math.min(100, Number(input.value) || 0));
        save();
      });
      label.append(input);
      rates.append(label);
      return input;
    });
    checkbox.addEventListener("change", () => {
      config.enabled = checkbox.checked;
      inputs.forEach((input) => { input.disabled = !config.enabled; });
      save();
    });
    section.append(title, toggleLabel, hint, rates);
    const fields = state.scenarioMods.find((entry) => entry.id === mod.id)?.editor?.map;
    if (fields?.length && state.createModEditorFields) {
      const sources = {
        hospitals: [...new Map(state.mapData.hospitals.filter((hospital) => hospital.id)
          .map((hospital) => [hospital.id, { value: hospital.id, label: hospital.label || hospital.id }])).values()],
        departments: (window.departmentCatalog || []).map(({ key, label }) => ({ value: key, label }))
      };
      let edited = false;
      const fieldEditor = state.createModEditorFields(fields, config.data, sources, (data) => {
        edited = true;
        config.data = data;
        save();
      });
      state.modMapEditors.push(() => {
        if (!config.enabled && !edited) return true;
        if (!fieldEditor.validate()) return false;
        config.data = fieldEditor.read();
        save();
        return true;
      });
      section.append(fieldEditor.container);
    }
    return section;
  }));
}

function normalizeCallRates(rates) {
  const fallback = defaultCallRates();
  if (!Array.isArray(rates)) return fallback;
  return fallback.map((base) => ({ ...base, ...(rates.find((item) => Number(item.hour) === base.hour) || {}) }));
}

function updateRateFromInput(event) {
  const hour = Number(event.target.dataset.hour);
  const type = event.target.dataset.type;
  const rate = state.mapData.callRates.find((item) => item.hour === hour);
  if (rate) rate[type] = Math.max(0, Number(event.target.value) || 0);
}

function useBoundsAsCoverage() {
  const bounds = state.map.getBounds();
  const west = bounds.getWest();
  const east = bounds.getEast();
  const north = bounds.getNorth();
  const south = bounds.getSouth();
  state.mapData.coverageGeoJson = {
    type: "Feature",
    properties: { name: `${state.mapData.name} Einsatzgebiet` },
    geometry: {
      type: "Polygon",
      coordinates: [[[west, north], [east, north], [east, south], [west, south], [west, north]]]
    }
  };
  el.coverage.value = JSON.stringify(state.mapData.coverageGeoJson, null, 2);
  clearCoverageMarkers();
  render();
}

function applyCoverageGeoJson() {
  try {
    const parsed = JSON.parse(el.coverage.value);
    state.mapData.coverageGeoJson = parsed;
    render();
  } catch {
    alert("GeoJSON konnte nicht gelesen werden.");
  }
}

async function searchBoundaries() {
  const query = el.boundary_query.value.trim();
  if (query.length < 3) {
    setBoundaryStatus("Bitte mindestens drei Zeichen eingeben.", true);
    return;
  }
  el.search_boundaries.disabled = true;
  el.search_boundaries.textContent = "Suche...";
  el.replace_boundaries.disabled = true;
  el.add_boundaries.disabled = true;
  setBoundaryStatus("OSM-Grenzen werden gesucht...");
  try {
    const response = await fetch("/api/boundary-search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Grenzsuche fehlgeschlagen");
    state.boundaryResults = Array.isArray(data.boundaries) ? data.boundaries : [];
    renderBoundaryResults();
    const hasResults = state.boundaryResults.length > 0;
    el.replace_boundaries.disabled = !hasResults;
    el.add_boundaries.disabled = !hasResults;
    setBoundaryStatus(hasResults ? `${state.boundaryResults.length} Grenze(n) gefunden.` : "Keine passenden Grenzen gefunden.", !hasResults);
  } catch (error) {
    state.boundaryResults = [];
    renderBoundaryResults();
    setBoundaryStatus(error.message || "Grenzsuche fehlgeschlagen.", true);
  } finally {
    el.search_boundaries.disabled = false;
    el.search_boundaries.textContent = "Grenzen suchen";
  }
}

function renderBoundaryResults() {
  el.boundary_results.innerHTML = "";
  if (!state.boundaryResults.length) {
    el.boundary_results.className = "editor-point-list boundary-result-list empty-state";
    el.boundary_results.textContent = "Noch keine Treffer.";
    return;
  }
  el.boundary_results.className = "editor-point-list boundary-result-list";
  state.boundaryResults.forEach((result) => {
    const row = document.createElement("label");
    row.className = "editor-point boundary-result";
    row.innerHTML = `
      <input type="checkbox" value="${escapeHtml(result.id)}" checked>
      <div>
        <h3>${escapeHtml(result.label || "OSM-Grenze")}</h3>
        <p>${escapeHtml(result.displayName || result.type || "Verwaltungsgrenze")}</p>
      </div>
    `;
    el.boundary_results.append(row);
  });
}

function applySelectedBoundaries(mode) {
  const selectedIds = new Set([...el.boundary_results.querySelectorAll("input:checked")].map((input) => input.value));
  const selectedFeatures = state.boundaryResults
    .filter((result) => selectedIds.has(result.id))
    .map((result) => result.geoJson)
    .filter(Boolean);
  if (!selectedFeatures.length) {
    setBoundaryStatus("Bitte mindestens eine Grenze auswählen.", true);
    return;
  }
  const features = mode === "add"
    ? [...coverageFeatures(state.mapData.coverageGeoJson), ...selectedFeatures]
    : selectedFeatures;
  state.mapData.coverageGeoJson = coverageFromFeatures(features);
  el.coverage.value = JSON.stringify(state.mapData.coverageGeoJson, null, 2);
  clearCoverageMarkers();
  render();
  if (state.coverageLayer) {
    state.map.fitBounds(state.coverageLayer.getBounds(), { padding: [20, 20] });
  }
  setBoundaryStatus(`${selectedFeatures.length} Grenze(n) ${mode === "add" ? "hinzugefügt" : "übernommen"}.`);
}

function clearCoverageGeoJson() {
  state.mapData.coverageGeoJson = null;
  el.coverage.value = "";
  clearCoverageMarkers();
  render();
  setBoundaryStatus("Einsatzgebiet gelöscht. Ohne Einsatzgebiet nutzt die Simulation den Kartenausschnitt/Fallback.");
}

function coverageFeatures(geoJson) {
  if (!geoJson) return [];
  if (geoJson.type === "FeatureCollection") return (geoJson.features || []).filter((feature) => feature?.geometry);
  if (geoJson.type === "Feature") return geoJson.geometry ? [geoJson] : [];
  if (["Polygon", "MultiPolygon", "GeometryCollection"].includes(geoJson.type)) {
    return [{ type: "Feature", properties: { name: "Einsatzgebiet" }, geometry: geoJson }];
  }
  return [];
}

function coverageFromFeatures(features) {
  const clean = features.filter((feature) => feature?.geometry);
  if (clean.length === 1) return clean[0];
  return {
    type: "FeatureCollection",
    features: clean
  };
}

function setBoundaryStatus(text, isError = false) {
  el.boundary_status.textContent = text;
  el.boundary_status.classList.toggle("error-text", Boolean(isError));
}

async function searchWeightBoundaries() {
  const query = el.weight_query.value.trim();
  if (query.length < 3) {
    setWeightStatus("Bitte mindestens drei Zeichen eingeben.", true);
    return;
  }
  el.search_weight_boundaries.disabled = true;
  el.add_weight_zones.disabled = true;
  el.search_weight_boundaries.textContent = "Suche...";
  setWeightStatus("Grenzen fuer Gewichtungszone werden gesucht...");
  try {
    const response = await fetch("/api/boundary-search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Zonensuche fehlgeschlagen");
    state.weightBoundaryResults = Array.isArray(data.boundaries) ? data.boundaries : [];
    renderWeightBoundaryResults();
    el.add_weight_zones.disabled = !state.weightBoundaryResults.length;
    setWeightStatus(state.weightBoundaryResults.length ? `${state.weightBoundaryResults.length} Zone(n) gefunden.` : "Keine passenden Grenzen gefunden.", !state.weightBoundaryResults.length);
  } catch (error) {
    state.weightBoundaryResults = [];
    renderWeightBoundaryResults();
    setWeightStatus(error.message || "Zonensuche fehlgeschlagen.", true);
  } finally {
    el.search_weight_boundaries.disabled = false;
    el.search_weight_boundaries.textContent = "Zonen suchen";
  }
}

function renderWeightBoundaryResults() {
  el.weight_results.innerHTML = "";
  if (!state.weightBoundaryResults.length) {
    el.weight_results.className = "editor-point-list boundary-result-list empty-state";
    el.weight_results.textContent = "Noch keine Treffer.";
    return;
  }
  el.weight_results.className = "editor-point-list boundary-result-list";
  state.weightBoundaryResults.forEach((result) => {
    const row = document.createElement("label");
    row.className = "editor-point boundary-result";
    row.innerHTML = `
      <input type="checkbox" value="${escapeHtml(result.id)}" checked>
      <div>
        <h3>${escapeHtml(result.label || "Gewichtungszone")}</h3>
        <p>${escapeHtml(result.displayName || result.type || "Verwaltungsgrenze")}</p>
      </div>
    `;
    el.weight_results.append(row);
  });
}

function addSelectedWeightZones() {
  const selectedIds = new Set([...el.weight_results.querySelectorAll("input:checked")].map((input) => input.value));
  const factor = Math.max(0.1, Number(String(el.weight_factor.value).replace(",", ".")) || 1);
  const selected = state.weightBoundaryResults.filter((result) => selectedIds.has(result.id) && result.geoJson);
  if (!selected.length) {
    setWeightStatus("Bitte mindestens eine Zone auswählen.", true);
    return;
  }
  state.mapData.weightZones ||= [];
  selected.forEach((result) => {
    const existing = state.mapData.weightZones.find((zone) => zone.id === result.id);
    const zone = {
      id: result.id,
      label: result.label || "Gewichtungszone",
      weight: factor,
      geoJson: result.geoJson
    };
    if (existing) Object.assign(existing, zone);
    else state.mapData.weightZones.push(zone);
  });
  setWeightStatus(`${selected.length} Gewichtungszone(n) hinzugefügt.`);
  renderWeightZoneList();
  render();
}

function renderWeightZoneList() {
  state.mapData.weightZones ||= [];
  el.weight_zone_list.innerHTML = "";
  if (!state.mapData.weightZones.length) {
    el.weight_zone_list.className = "editor-point-list weight-zone-list empty-state";
    el.weight_zone_list.textContent = "Noch keine Gewichtungszonen.";
    return;
  }
  el.weight_zone_list.className = "editor-point-list weight-zone-list";
  state.mapData.weightZones.forEach((zone) => {
    const row = document.createElement("article");
    row.className = "editor-point weight-zone-row";
    const inputId = `weight-${zone.id}`;
    row.innerHTML = `
      <div>
        <h3>${escapeHtml(zone.label || "Gewichtungszone")}</h3>
        <p>Faktor <input id="${escapeHtml(inputId)}" type="number" min="0.1" step="0.1" value="${escapeHtml(zone.weight || 1)}"></p>
      </div>
    `;
    const input = row.querySelector("input");
    input.addEventListener("input", () => {
      zone.weight = Math.max(0.1, Number(String(input.value).replace(",", ".")) || 1);
      render();
    });
    const actions = document.createElement("div");
    actions.className = "row-actions";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Löschen";
    remove.addEventListener("click", () => {
      state.mapData.weightZones = state.mapData.weightZones.filter((item) => item.id !== zone.id);
      renderWeightZoneList();
      render();
    });
    actions.append(remove);
    row.append(actions);
    el.weight_zone_list.append(row);
  });
}

function setWeightStatus(text, isError = false) {
  el.weight_status.textContent = text;
  el.weight_status.classList.toggle("error-text", Boolean(isError));
}

function useCenter() {
  const center = state.map.getCenter();
  setPointCoordinates(center);
}

function setPointCoordinates(latlng) {
  el.lat.value = latlng.lat.toFixed(6);
  el.lng.value = latlng.lng.toFixed(6);
}

function beginPinMode() {
  state.pinMode = true;
  el.map_mode.hidden = false;
  state.map.getContainer().classList.add("pin-mode");
  el.point_dialog.close();
  el.map_mode.scrollIntoView({ block: "nearest" });
  el.cancel_pin.focus({ preventScroll: true });
}

function finishPinMode(latlng) {
  if (latlng) setPointCoordinates(latlng);
  state.pinMode = false;
  state.map.getContainer().classList.remove("pin-mode");
  el.map_mode.hidden = true;
  showDialog(el.point_dialog);
}

function startPointEdit(type, point = null) {
  state.editingId = point?.id || null;
  el.coverage_form.hidden = true;
  el.type.value = type;
  state.editingSupportComponents = type === "supportStation" && point
    ? (state.mapData.supportGroups || []).filter((group) => group.supportStationId === point.id)
    : [];
  const titles = {
    hospital: ["Neue Klinik", "Klinik bearbeiten"],
    poi: ["Neuer POI", "POI bearbeiten"],
    station: ["Neue Rettungswache", "Rettungswache bearbeiten"],
    supportStation: ["Neue UGRD-/SEG-Wache", "UGRD-/SEG-Wache bearbeiten"]
  };
  el.form_title.textContent = titles[type][point ? 1 : 0];
  if (point) fillPointForm(point);
  else {
    clearPointFields();
    useCenter();
  }
  updateVehicleInputs();
  showDialog(el.point_dialog);
}

function showCoverageForm() {
  state.editingId = null;
  el.coverage_form.hidden = false;
  el.weight_form.hidden = true;
  el.coverage_form.querySelector("input")?.focus();
}

function showWeightForm() {
  state.editingId = null;
  el.coverage_form.hidden = true;
  el.weight_form.hidden = false;
  el.weight_form.querySelector("input")?.focus();
  renderWeightZoneList();
}

function closeWorkbench() {
  state.editingId = null;
  el.coverage_form.hidden = true;
  el.weight_form.hidden = true;
  state.pinMode = false;
  state.map?.getContainer().classList.remove("pin-mode");
  el.map_mode.hidden = true;
  if (el.point_dialog.open) el.point_dialog.close();
  clearPointFields();
}

async function geocodeAddress() {
  const query = [el.address.value.trim(), "Regensburg"].filter(Boolean).join(", ");
  if (!query.trim()) return;
  el.geocode.disabled = true;
  el.geocode.textContent = "Suche...";
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("geocoding failed");
    const result = (await response.json())[0];
    if (!result) throw new Error("no result");
    el.lat.value = Number(result.lat).toFixed(6);
    el.lng.value = Number(result.lon).toFixed(6);
    state.map.setView([Number(result.lat), Number(result.lon)], 16);
  } catch {
    alert("Adresse konnte nicht gefunden werden. Bitte Koordinaten setzen oder später erneut versuchen.");
  } finally {
    el.geocode.disabled = false;
    el.geocode.textContent = "Adresse suchen";
  }
}

function supportsStationUnits(type) {
  return type === "station" || type === "supportStation";
}

function isResponderUnitType(type) {
  return ["HVO", "FR"].includes(String(type).toUpperCase());
}

function stationUnitProbability(unit) {
  if (el.type.value === "supportStation") {
    return unit.ugrdAvailabilityProbability ?? unit.responderAvailabilityProbability ?? unit.availabilityProbability;
  }
  if (isResponderUnitType(unit.type)) return unit.responderAvailabilityProbability;
  return el.foreign_point.checked ? unit.availabilityProbability : undefined;
}

function addUnit() {
  if (!supportsStationUnits(el.type.value) || !el.unit_responder_availability.reportValidity() || !el.unit_turnout.reportValidity()) return false;
  if (!el.unit_weather_name.reportValidity() || !el.unit_weather_short.reportValidity()) return false;
  const unit = unitFromForm();
  if (state.editingUnitId) {
    state.editingUnits = state.editingUnits.map((item) => {
      if (item.id !== state.editingUnitId) return item;
      return { ...item, ...unit };
    });
  } else {
    state.editingUnits.push(unit);
  }
  resetUnitForm();
  renderUnits();
  return true;
}

function unitFromForm() {
  const type = el.unit_type.value;
  const name = el.unit_name.value.trim() || `${type} ${state.editingUnits.length + 1}`;
  const availability = el.unit_responder_availability.value === ""
    ? undefined
    : availabilityPercentToProbability(el.unit_responder_availability.value);
  return {
    id: state.editingUnitId || makeId(`${type}-${name}-${Date.now()}`),
    type,
    name,
    fullName: name,
    shortName: el.unit_short.value.trim() || name,
    shift: el.unit_shift.value.trim(),
    weatherFallbackNef: !el.unit_weather_fallback.hidden && el.unit_weather_enabled.checked ? {
      name: el.unit_weather_name.value.trim(),
      shortName: el.unit_weather_short.value.trim()
    } : undefined,
    ...(el.type.value === "supportStation" ? {
      ugrdAvailabilityProbability: availability ?? 1,
      ugrdTurnoutMinutes: el.unit_turnout.value === "" ? undefined : el.unit_turnout.valueAsNumber
    } : {
      responderAvailabilityProbability: isResponderUnitType(type) ? availability : undefined,
      ...(el.foreign_point.checked && !isResponderUnitType(type) ? { availabilityProbability: availability } : {})
    })
  };
}

function startUnitEdit(unitId) {
  const unit = state.editingUnits.find((item) => item.id === unitId);
  if (!unit) return;
  state.editingUnitId = unit.id;
  el.unit_type.value = String(unit.type || "RTW").toUpperCase();
  el.unit_name.value = unit.name || unit.fullName || "";
  el.unit_short.value = unit.shortName || "";
  el.unit_shift.value = unit.shift || "";
  el.unit_weather_enabled.checked = Boolean(unit.weatherFallbackNef);
  el.unit_weather_name.value = unit.weatherFallbackNef?.name || "";
  el.unit_weather_short.value = unit.weatherFallbackNef?.shortName || "";
  const availability = stationUnitProbability(unit);
  el.unit_responder_availability.value = availability === undefined ? "" : probabilityToPercent(availability);
  el.unit_turnout.value = unit.ugrdTurnoutMinutes ?? "";
  el.add_unit.textContent = "Fahrzeug speichern";
  el.cancel_unit_edit.hidden = false;
  updateUnitAvailabilityInput();
  renderUnits();
}

function cancelUnitEdit() {
  resetUnitForm();
  renderUnits();
}

function resetUnitForm() {
  state.editingUnitId = null;
  el.unit_name.value = "";
  el.unit_short.value = "";
  el.unit_shift.value = "";
  el.unit_weather_enabled.checked = false;
  el.unit_weather_name.value = "";
  el.unit_weather_short.value = "";
  el.unit_responder_availability.value = "";
  el.unit_turnout.value = "";
  el.add_unit.textContent = "Fahrzeug hinzufügen";
  el.cancel_unit_edit.hidden = true;
  updateUnitAvailabilityInput();
}

function renderUnits() {
  el.units_list.innerHTML = "";
  if (!supportsStationUnits(el.type.value)) return;
  if (!state.editingUnits.length) {
    el.units_list.textContent = el.type.value === "supportStation"
      ? "Noch keine UGRD-Einzelfahrzeuge angelegt."
      : "Noch keine Fahrzeuge angelegt.";
    return;
  }
  state.editingUnits.forEach((unit) => {
    const row = document.createElement("article");
    row.className = `unit-row${state.editingUnitId === unit.id ? " editing" : ""}`;
    const probability = stationUnitProbability(unit);
    const availability = probability === undefined ? "" : ` | ${probabilityToPercent(probability)} %`;
    const turnout = el.type.value === "supportStation" && Number.isFinite(unit.ugrdTurnoutMinutes)
      ? ` | ${unit.ugrdTurnoutMinutes} min Ausrückezeit` : "";
    row.innerHTML = `<div><strong>${escapeHtml(unit.shortName)}</strong><span>${escapeHtml(unit.name)} | ${escapeHtml(unit.type)}${unit.shift ? ` | ${escapeHtml(unit.shift)}` : ""}${availability}${turnout}</span></div>`;
    const actions = document.createElement("div");
    actions.className = "unit-row-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Bearbeiten";
    editButton.addEventListener("click", () => startUnitEdit(unit.id));
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Entfernen";
    removeButton.addEventListener("click", () => {
      if (state.editingUnitId === unit.id) resetUnitForm();
      state.editingUnits = state.editingUnits.filter((item) => item.id !== unit.id);
      renderUnits();
    });
    actions.append(editButton, removeButton);
    row.append(actions);
    el.units_list.append(row);
  });
}

function renderSupportComponents() {
  el.support_components_list.replaceChildren();
  if (!state.editingSupportComponents.length) {
    el.support_components_list.textContent = "Keine Komponenten an dieser Wache.";
    return;
  }
  for (const component of state.editingSupportComponents) {
    const row = document.createElement("article");
    row.className = "unit-row";
    const names = supportGroupUnits(component).map((unit) => unit.shortName || unit.name || unit.type);
    const label = document.createElement("span");
    label.textContent = [supportGroupDisplayName(component), ...names].join(" · ");
    row.append(label);
    const actions = document.createElement("div");
    actions.className = "unit-row-actions";
    for (const [label, action] of [
      ["Bearbeiten", () => startSupportGroupEdit(component)],
      ["Entfernen", () => {
        state.editingSupportComponents = state.editingSupportComponents.filter((entry) => entry.id !== component.id);
        renderSupportComponents();
      }]
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", action);
      actions.append(button);
    }
    row.append(actions);
    el.support_components_list.append(row);
  }
}

function startSupportGroupEdit(group = null) {
  state.editingSupportGroupId = group?.id || null;
  state.editingSupportUnits = (group?.units || []).map((unit) => ({ ...unit }));
  el.support_title.textContent = group ? "Komponente bearbeiten" : "Neue Komponente";
  el.support_name.value = group?.label || "";
  const kind = group ? supportGroupKind(group) : "transport";
  el.support_kind.querySelector('[value="ugrd"]').hidden = kind !== "ugrd";
  el.support_kind.value = kind;
  el.support_availability.value = probabilityToPercent(group?.availabilityProbability ?? 0.75);
  const { min, max } = supportGroupResponseWindow(group || {});
  el.support_min.value = min;
  el.support_max.value = max;
  updateSupportComponent();
  showDialog(el.support_dialog);
}

function updateSupportComponent() {
  const kind = el.support_kind.value;
  const previous = state.editingSupportUnits;
  state.editingSupportUnits = supportGroupUnits({ kind, units: previous }).map((unit) =>
    previous.includes(unit) ? unit : { ...unit, name: "" });
  el.support_transport_count_field.hidden = kind !== "transport";
  el.support_transport_count.value = kind === "transport" ? state.editingSupportUnits.length : 2;
  el.support_availability_label.textContent = kind === "ugrd" ? "Verfügbarkeit je Fahrzeug (%)" : "Ausrückwahrscheinlichkeit der Komponente (%)";
  el.legacy_support_unit_form.hidden = kind !== "ugrd";
  resetSupportUnitForm();
  renderSupportUnits();
}

function updateSupportTransportCount() {
  const count = Number(el.support_transport_count.value);
  for (let index = state.editingSupportUnits.length; index < count; index++) {
    state.editingSupportUnits.push({ id: `transport-${crypto.randomUUID()}`, type: "KTW", name: "" });
  }
  renderSupportUnits();
}

function addSupportUnit() {
  const unit = supportUnitFromForm();
  if (state.editingSupportUnitId) {
    state.editingSupportUnits = state.editingSupportUnits.map((item) => item.id === state.editingSupportUnitId ? { ...unit, id: item.id } : item);
  } else {
    state.editingSupportUnits.push(unit);
  }
  resetSupportUnitForm();
  renderSupportUnits();
}

function supportUnitFromForm() {
  const type = el.support_unit_type.value || "RTW";
  const name = el.support_unit_name.value.trim() || `${type} Hintergrund`;
  return {
    id: state.editingSupportUnitId || makeId(`${type}-${name}-${Date.now()}`),
    type,
    name,
    fullName: name,
    shortName: el.support_unit_short.value.trim() || name,
    availabilityProbability: el.support_kind.value !== "ugrd" || el.support_unit_availability.value === ""
      ? undefined : availabilityPercentToProbability(el.support_unit_availability.value)
  };
}

function startSupportUnitEdit(unitId) {
  const unit = state.editingSupportUnits.find((item) => item.id === unitId);
  if (!unit) return;
  state.editingSupportUnitId = unit.id;
  el.support_unit_type.value = unit.type || "RTW";
  el.support_unit_name.value = unit.name || unit.fullName || "";
  el.support_unit_short.value = unit.shortName || "";
  el.support_unit_availability.value = unit.availabilityProbability === undefined ? "" : probabilityToPercent(unit.availabilityProbability);
  el.add_support_unit.textContent = "Fahrzeug speichern";
  el.cancel_support_unit_edit.hidden = false;
  renderSupportUnits();
}

function cancelSupportUnitEdit() {
  resetSupportUnitForm();
  renderSupportUnits();
}

function resetSupportUnitForm() {
  state.editingSupportUnitId = null;
  el.support_unit_type.value = { treatment: "GW-SAN", transport: "KTW" }[el.support_kind.value] || "RTW";
  el.support_unit_name.value = "";
  el.support_unit_short.value = "";
  el.support_unit_availability.value = "";
  el.add_support_unit.textContent = "Fahrzeug hinzufügen";
  el.cancel_support_unit_edit.hidden = true;
}

function renderSupportUnits() {
  el.support_units_list.replaceChildren();
  if (el.support_kind.value !== "ugrd") {
    const units = el.support_kind.value === "transport"
      ? state.editingSupportUnits.slice(0, Number(el.support_transport_count.value)) : state.editingSupportUnits;
    units.forEach((unit, index) => {
      const row = document.createElement("div");
      row.className = "form-grid two";
      for (const [label, field, required] of [
        [`${unit.type} ${index + 1} · Funkrufname`, "name", true],
        ["Funkrufname kurz", "shortName", false]
      ]) {
        const wrapper = document.createElement("label");
        const input = document.createElement("input");
        input.required = required;
        input.value = unit[field] || (field === "name" ? unit.fullName || "" : "");
        input.addEventListener("input", () => {
          unit[field] = input.value.trim();
          if (field === "name") {
            unit.fullName = unit.name;
            input.setCustomValidity(input.value && !unit.name ? "Bitte einen Funkrufnamen eingeben." : "");
          }
        });
        wrapper.append(label, input);
        row.append(wrapper);
      }
      el.support_units_list.append(row);
    });
    return;
  }
  if (!state.editingSupportUnits.length) {
    el.support_units_list.textContent = "Noch keine Hintergrundfahrzeuge angelegt.";
    return;
  }
  state.editingSupportUnits.forEach((unit) => {
    const row = document.createElement("article");
    row.className = `unit-row${state.editingSupportUnitId === unit.id ? " editing" : ""}`;
    row.innerHTML = `<span>${escapeHtml(unit.type)} | ${escapeHtml(unit.name)}${unit.availabilityProbability !== undefined ? ` | ${probabilityToPercent(unit.availabilityProbability)}%` : ""}</span>`;
    const actions = document.createElement("div");
    actions.className = "unit-row-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Bearbeiten";
    editButton.addEventListener("click", () => startSupportUnitEdit(unit.id));
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Entfernen";
    removeButton.addEventListener("click", () => {
      if (state.editingSupportUnitId === unit.id) resetSupportUnitForm();
      state.editingSupportUnits = state.editingSupportUnits.filter((item) => item.id !== unit.id);
      renderSupportUnits();
    });
    actions.append(editButton, removeButton);
    row.append(actions);
    el.support_units_list.append(row);
  });
}

function saveSupportGroup() {
  if (!el.support_min.reportValidity() || !el.support_max.reportValidity()) return;
  if (![...el.support_units_list.querySelectorAll("input")].every((input) => input.reportValidity())) return;
  const kind = el.support_kind.value;
  const label = el.support_name.value.trim() || SUPPORT_COMPONENT_LABELS[kind];
  const original = state.editingSupportComponents.find((group) => group.id === state.editingSupportGroupId);
  const configured = kind === "transport"
    ? state.editingSupportUnits.slice(0, Number(el.support_transport_count.value)) : state.editingSupportUnits;
  const units = configured.map((unit) => unit.id === state.editingSupportUnitId
    ? { ...unit, ...supportUnitFromForm() } : { ...unit });
  const { min, max } = supportGroupResponseWindow({
    minResponseMinutes: el.support_min.valueAsNumber,
    maxResponseMinutes: el.support_max.valueAsNumber
  });
  const group = {
    ...original,
    id: state.editingSupportGroupId || makeId(`seg-${label}-${crypto.randomUUID()}`),
    label,
    kind,
    availabilityProbability: availabilityPercentToProbability(el.support_availability.value),
    minResponseMinutes: min,
    maxResponseMinutes: max,
    units: units.map(({ stationId, ...unit }) => ({
      ...unit, fullName: unit.name || unit.fullName, shortName: unit.shortName || unit.name || unit.fullName
    }))
  };
  upsert(state.editingSupportComponents, group);
  el.support_dialog.close();
  renderSupportComponents();
}

function savePoint() {
  const type = el.type.value;
  state.mapData.poi ||= [];
  const lat = Number(el.lat.value.replace(",", "."));
  const lng = Number(el.lng.value.replace(",", "."));
  if (!el.name.value.trim() || Number.isNaN(lat) || Number.isNaN(lng)) return;
  const collections = { station: state.mapData.stations, hospital: state.mapData.hospitals,
    supportStation: state.mapData.supportStations ||= [], poi: state.mapData.poi };
  const points = collections[type];
  const previous = points.find((point) => point.id === state.editingId);
  const point = {
    ...previous,
    id: state.editingId || makeId(type === "supportStation" ? `seg-wache-${el.name.value}` : el.name.value),
    label: el.name.value.trim(),
    address: el.address.value.trim() || (type === "hospital" ? "" : "eigener Kartenpunkt"),
    lat,
    lng,
    foreign: type !== "supportStation" && Boolean(el.foreign_point.checked)
  };
  if (type === "station") {
    if (state.editingUnitId && !addUnit()) return;
    point.units = state.editingUnits.map((unit) => ({ ...unit }));
    point.vehicles = point.units.reduce((counts, unit) => {
      counts[unit.type] = (counts[unit.type] || 0) + 1;
      return counts;
    }, {});
    point.foreignAvailabilityProbability = availabilityPercentToProbability(el.foreign_availability.value);
    upsert(state.mapData.stations, point);
    state.mapData.hospitals = state.mapData.hospitals.filter((item) => item.id !== point.id);
    state.mapData.poi = (state.mapData.poi || []).filter((item) => item.id !== point.id);
  } else if (type === "supportStation") {
    if (state.editingUnitId && !addUnit()) return;
    point.units = state.editingUnits.map((unit) => ({ ...unit }));
    upsert(points, point);
    state.mapData.supportGroups = (state.mapData.supportGroups || []).filter((group) => group.supportStationId !== point.id);
    state.mapData.supportGroups.push(...state.editingSupportComponents.map((group) => ({
      ...group, supportStationId: point.id, lat: point.lat, lng: point.lng
    })));
    state.pointListFilter = "support";
  } else if (type === "poi") {
    point.categories = selectedPoiCategories();
    upsert(state.mapData.poi, point);
    state.mapData.stations = state.mapData.stations.filter((item) => item.id !== point.id);
    state.mapData.hospitals = state.mapData.hospitals.filter((item) => item.id !== point.id);
  } else {
    point.departments = selectedDepartments();
    point.pediatricOnly = el.pediatric_only.checked;
    point.unavailableProbability = availabilityPercentToProbability(el.hospital_unavailable_probability.value, 0);
    upsert(state.mapData.hospitals, point);
    state.mapData.stations = state.mapData.stations.filter((item) => item.id !== point.id);
    state.mapData.poi = (state.mapData.poi || []).filter((item) => item.id !== point.id);
  }
  state.editingId = null;
  el.add.textContent = "Punkt übernehmen";
  closeWorkbench();
  render();
  setMapStatus("Punkt im Entwurf übernommen. Zum Übernehmen „Karte speichern“ wählen.");
}

function availabilityPercentToProbability(value, fallback = 0.5) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(100, number)) / 100;
}

function probabilityToPercent(value, fallback = 50) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  const normalized = number > 1 ? number / 100 : number;
  return Math.round(Math.max(0, Math.min(1, normalized)) * 100);
}

function updateUnitAvailabilityInput() {
  el.unit_weather_fallback.hidden = el.type.value !== "station" || !["RTH", "ITH"].includes(el.unit_type.value);
  const weatherNamesNeeded = !el.unit_weather_fallback.hidden && el.unit_weather_enabled.checked;
  for (const field of [el.unit_weather_name, el.unit_weather_short]) {
    field.closest("label").hidden = !weatherNamesNeeded;
    field.disabled = !weatherNamesNeeded;
    field.required = weatherNamesNeeded;
    field.pattern = ".*\\S.*";
  }
  const responder = isResponderUnitType(el.unit_type.value);
  const support = el.type.value === "supportStation";
  el.unit_availability_row.hidden = !support && (el.type.value !== "station" || (!responder && !el.foreign_point.checked));
  el.unit_responder_availability.disabled = el.unit_availability_row.hidden;
  el.unit_responder_availability.placeholder = support || responder ? "100" : "Verfügbarkeit der Wache";
  el.unit_availability_label.textContent = support || responder ? "Ausrückwahrscheinlichkeit (%)" : "Verfügbarkeit bei Fremdwache (%)";
}

function updateVehicleInputs() {
  const supportStation = el.type.value === "supportStation";
  const disabled = !supportsStationUnits(el.type.value);
  el.unit_section.hidden = disabled;
  el.unit_section_title.textContent = supportStation ? "Reguläre UGRD-Einzelfahrzeuge" : "Fahrzeuge";
  el.unit_section_hint.hidden = !supportStation;
  el.support_components_section.hidden = !supportStation;
  if (supportStation) renderSupportComponents();
  el.hospital_section.hidden = el.type.value !== "hospital";
  el.address_label.textContent = el.type.value === "hospital" ? "Adresse zur Standortsuche" : "Adresse";
  el.poi_section.hidden = el.type.value !== "poi";
  el.foreign_point.disabled = el.type.value === "poi" || el.type.value === "supportStation";
  el.foreign_point.closest("label").hidden = el.type.value === "supportStation";
  const foreignStation = el.type.value === "station" && el.foreign_point.checked;
  el.foreign_availability_row.hidden = !foreignStation;
  el.foreign_availability.disabled = !foreignStation;
  updateUnitAvailabilityInput();
  el.unit_turnout_row.hidden = !supportStation;
  el.unit_turnout.disabled = !supportStation;
  [el.unit_type, el.unit_name, el.unit_short, el.unit_shift, el.add_unit, el.cancel_unit_edit].forEach((input) => {
    input.disabled = disabled;
  });
  el.hospital_section.open = el.type.value === "hospital";
  el.departments.querySelectorAll("input").forEach((input) => {
    input.disabled = el.type.value !== "hospital";
  });
  el.pediatric_only.disabled = el.type.value !== "hospital";
  el.hospital_unavailable_probability.disabled = el.type.value !== "hospital";
  el.poi_category_search.disabled = el.type.value !== "poi";
  renderUnits();
}

function render() {
  state.layers.forEach((layer) => layer.remove());
  state.layers = [];
  state.coverageLayer = null;
  if (state.mapData.coverageGeoJson) {
    const layer = L.geoJSON(state.mapData.coverageGeoJson, {
      style: { color: "#2d75b8", weight: 2, fillColor: "#2d75b8", fillOpacity: .08 }
    }).addTo(state.map);
    state.coverageLayer = layer;
    state.layers.push(layer);
  }
  if (!(state.showOsmAddressDiagnostics || el.show_address_diagnostics?.checked || state.osmImportRunning)) [...(state.mapData.weightZones || [])]
    .sort((a, b) => weightZoneWeight(a) - weightZoneWeight(b))
    .forEach((zone) => {
    const baseStyle = weightZoneStyle(zone);
    const layer = L.geoJSON(zone.geoJson, {
      style: baseStyle
    }).bindPopup(`<strong>${escapeHtml(zone.label || "Gewichtungszone")}</strong><br>Faktor ${escapeHtml(weightZoneWeight(zone))}`)
      .bindTooltip(`${zone.label || "Gewichtungszone"}: Faktor ${weightZoneWeight(zone)}`, {
        sticky: true,
        direction: "top",
        className: "weight-zone-tooltip"
      })
      .addTo(state.map);
    layer.on("mouseover", () => layer.setStyle({
      ...baseStyle,
      weight: baseStyle.weight + 2,
      fillOpacity: Math.min(0.78, baseStyle.fillOpacity + 0.18)
    }));
    layer.on("mouseout", () => layer.setStyle(baseStyle));
    state.layers.push(layer);
  });
  const points = mapEditorPoints();
  for (const point of points) {
    if (point.type === "hospital") continue;
    if (point.type === "poi" && !state.showPoiMarkers) continue;
    if (point.lat == null || point.lng == null || !Number.isFinite(Number(point.lat)) || !Number.isFinite(Number(point.lng))) continue;
    renderEditorPointMarker([point]);
  }
  groupHospitalsByLocation(points.filter((point) => point.type === "hospital")).forEach(renderEditorPointMarker);
  renderOsmAddressTileOverlay();
  renderList(points);
}

function renderEditorPointMarker(entries) {
  const [point] = entries;
  const grouped = entries.length > 1;
  const isStation = point.type === "station";
  const kind = isStation ? "station station-available" : point.type === "supportStation" ? "support" : point.type;
  const foreign = entries.every(isForeignMapPoint);
  const label = isStation ? stationMapSymbol(point) : { hospital: "+", poi: "POI", supportStation: "SEG" }[point.type];
  const title = grouped ? hospitalMapMarkerTitle(entries) : point.label || point.stationLabel || label;
  const classes = `${kind}${foreign ? " foreign-map-point" : ""}`;
  const icon = createMapPointIcon(label, classes, grouped ? entries.length : undefined);
  const marker = L.marker([point.lat, point.lng], { icon, title }).addTo(state.map);
  marker.getElement()?.setAttribute("aria-label", title);
  if (grouped) {
    const popup = document.createElement("div");
    popup.className = "map-popup-actions";
    for (const entry of entries) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = entry.label || "Klinik";
      button.addEventListener("click", () => {
        marker.closePopup();
        editPoint(entry);
      });
      popup.append(button);
    }
    marker.bindPopup(popup);
  } else {
    marker.bindPopup(escapeHtml(title));
  }
  marker.on("click", () => {
    if (state.pinMode) {
      marker.closePopup();
      finishPinMode(marker.getLatLng());
    } else if (!grouped) {
      editPoint(point);
    }
  });
  state.layers.push(marker);
}

function mapEditorPoints() {
  const supportStations = state.mapData.supportStations || [];
  return [
    ...state.mapData.stations.map((point) => ({ ...point, type: "station" })),
    ...state.mapData.hospitals.map((point) => ({ ...point, type: "hospital" })),
    ...(state.mapData.poi || []).map((point) => ({ ...point, type: "poi" })),
    ...supportStations.map((point) => ({ ...point, type: "supportStation" }))
  ];
}

function renderList(points) {
  el.points.innerHTML = "";
  updatePointListTabs();
  const query = el.point_search.value.trim().toLocaleLowerCase("de");
  const filtered = points.filter((point) => (point.type === state.pointListFilter
    || (state.pointListFilter === "support" && point.type === "supportStation")) &&
    (!query || `${point.label || ""} ${point.address || ""}`.toLocaleLowerCase("de").includes(query)));
  if (!filtered.length) {
    el.points.className = "editor-point-list empty-state";
    el.points.textContent = query ? "Keine passenden Objekte." : emptyPointListText(state.pointListFilter);
    return;
  }
  el.points.className = "editor-point-list";
  filtered.forEach((point) => {
    const row = document.createElement("article");
    row.className = `editor-point${point.foreign ? " foreign-point" : ""}`;
    const extra = point.type === "station"
      ? stationListExtra(point)
      : point.type === "hospital"
        ? `${point.foreign ? " | Fremdkrankenhaus" : ""} | ${(point.departments || []).map(departmentLabel).join(", ") || "keine Fachrichtungen"}${point.pediatricOnly ? " | reine Kinderklinik" : ""} | Abmeldung ${probabilityToPercent(point.unavailableProbability, 0)}%`
        : point.type === "supportStation"
          ? ` | ${(point.units || []).length} Einzelfahrzeuge | ${(state.mapData.supportGroups || []).filter((group) => group.supportStationId === point.id).length} Komponenten`
          : ` | ${(point.categories || []).join(", ") || "keine Kategorien"}`;
    const detail = [point.type === "hospital" ? "" : point.address, ...extra.split(" | ").filter(Boolean)].filter(Boolean).join(" · ");
    row.innerHTML = `<div><h3>${escapeHtml(point.label)}</h3><p>${escapeHtml(detail)}</p></div>`;
    const actions = document.createElement("div");
    actions.className = "row-actions";
    const actionsForPoint = [["Bearbeiten", () => editPoint(point)]];
    if (Number.isFinite(point.lat) && Number.isFinite(point.lng)) actionsForPoint.push(["Auf Karte", () => {
      state.map.setView([point.lat, point.lng], Math.max(state.map.getZoom(), 15));
      el.map.scrollIntoView({ block: "nearest" });
    }]);
    actionsForPoint.push(["Löschen", () => deletePoint(point)]);
    actionsForPoint.forEach(([label, handler]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", handler);
      actions.append(button);
    });
    row.append(actions);
    el.points.append(row);
  });
}

function stationListExtra(point) {
  const unitText = point.units?.length
    ? ` | ${point.units.map((unit) => {
      const availability = unit.availabilityProbability !== undefined
        ? ` (${probabilityToPercent(unit.availabilityProbability)}%)`
        : "";
      return `${unit.name}${availability}`;
    }).join(", ")}`
    : "";
  if (!point.foreign) return unitText;
  const fallback = point.units?.length
    ? " | Fallback Wache"
    : " | Wache";
  return ` | Fremdwache${fallback} ${probabilityToPercent(point.foreignAvailabilityProbability)}%${unitText}`;
}

function setPointListFilter(filter) {
  state.pointListFilter = filter;
  renderList(mapEditorPoints());
}

function updatePointListTabs() {
  [
    [el.point_filter_stations, "station"],
    [el.point_filter_hospitals, "hospital"],
    [el.point_filter_poi, "poi"],
    [el.point_filter_support, "support"]
  ].forEach(([button, filter]) => {
    const active = state.pointListFilter === filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function emptyPointListText(filter) {
  if (filter === "station") return "Noch keine Wachen angelegt.";
  if (filter === "hospital") return "Noch keine Krankenhäuser angelegt.";
  if (filter === "support") return "Noch keine UGRD-/SEG-Wachen oder Komponenten angelegt.";
  return "Noch keine POI angelegt.";
}

function editPoint(point) {
  if (point.type === "poi") {
    state.showPoiMarkers = true;
    el.show_poi_markers.checked = true;
    render();
  }
  startPointEdit(point.type, point);
}

function fillPointForm(point) {
  el.name.value = point.label;
  el.address.value = point.address || "";
  el.lat.value = point.lat.toFixed(6);
  el.lng.value = point.lng.toFixed(6);
  el.foreign_point.checked = isForeignMapPoint(point);
  el.foreign_availability.value = probabilityToPercent(point.foreignAvailabilityProbability);
  state.editingUnits = el.type.value === "station" ? stationUnitsForEditing(point)
    : el.type.value === "supportStation" ? (point.units || []).map((unit) => ({ ...unit })) : [];
  resetUnitForm();
  renderDepartmentChecks(point.departments || []);
  el.pediatric_only.checked = Boolean(point.pediatricOnly);
  el.hospital_unavailable_probability.value = probabilityToPercent(point.unavailableProbability, 0);
  state.editingPoiCategories = new Set(point.categories || []);
  el.poi_category_search.value = "";
  renderPoiCategorySelect();
  el.add.textContent = "Änderungen speichern";
  renderUnits();
}

function stationUnitsForEditing(point) {
  const stationNumber = state.mapData.stations.findIndex((station) => station.id === point.id) + 1;
  if (Array.isArray(point.units) && point.units.length) {
    return point.units.map((unit, index) => {
      const type = unit.type || unit.name?.split(" ")[0]?.toUpperCase() || "RTW";
      const name = unit.fullName || unit.name || `${type} ${stationNumber}/${index + 1}`;
      return { ...unit, id: unit.id || `${type}-${stationNumber}-${index + 1}`, type, name, fullName: name, shortName: unit.shortName || unit.short || name, shift: unit.shift || "" };
    });
  }
  return Object.entries(point.vehicles || { RTW: 1 }).flatMap(([type, count]) => {
    const length = Number.isFinite(Number(count)) ? Math.ceil(Number(count)) : 0;
    return Array.from({ length }, (_, index) => {
      const name = `${type} ${stationNumber}/${index + 1}`;
      return { id: `${type}-${stationNumber}-${index + 1}`, type, name, fullName: name, shortName: name, shift: "" };
    });
  });
}

function deletePoint(point) {
  if (point.type === "supportStation") {
    state.mapData.supportGroups = (state.mapData.supportGroups || []).filter((group) => group.supportStationId !== point.id);
    state.mapData.supportStations = state.mapData.supportStations.filter((station) => station.id !== point.id);
    render();
    return;
  }
  state.mapData.stations = state.mapData.stations.filter((item) => item.id !== point.id);
  state.mapData.hospitals = state.mapData.hospitals.filter((item) => item.id !== point.id);
  state.mapData.poi = (state.mapData.poi || []).filter((item) => item.id !== point.id);
  state.mapData.supportGroups = (state.mapData.supportGroups || []).filter((item) => item.id !== point.id);
  render();
}

async function saveMapFile() {
  if (state.mapLoad || !state.mapOsmReady || state.mapSaving || state.osmImportRunning) return;
  if (!el.manv_seg_transport_count.validity.valid) {
    document.querySelector("#se-tab-settings").click();
    el.manv_seg_transport_count.reportValidity();
    return;
  }
  if (!state.modMapEditors.every((collect) => collect())) {
    document.querySelector("#se-tab-settings").click();
    setMapStatus("Bitte die Mod-Einstellungen prüfen.", true);
    return;
  }
  state.mapSaving = true;
  updateMapControls();
  setMapStatus("Karte wird gespeichert …");
  const name = el.map_name.value.trim() || "Neue Karte";
  const id = state.mapData.id !== "new-map" && state.mapData.name === name ? state.mapData.id : makeId(name);
  const mapSettings = {
    id,
    name,
    creator: el.map_creator.value.trim().slice(0, 100),
    callRates: normalizeCallRates(state.mapData.callRates),
    status3Radio: normalizeStatus3Radio({ signal: el.status3_signal.value, normal: el.status3_normal.value }),
    tnaEnabled: el.tna_enabled.checked,
    tnaFailureProbability: availabilityPercentToProbability(el.tna_failure.value, .05),
    manvSegTransportCount: el.manv_seg_transport_count.value === "" ? undefined : el.manv_seg_transport_count.valueAsNumber,
    mapCenter: [state.map.getCenter().lat, state.map.getCenter().lng],
    zoom: state.map.getZoom()
  };
  try {
    const response = await fetch("/api/maps?summary=1", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...state.mapData, ...mapSettings })
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Speichern fehlgeschlagen (${response.status})`);
    }
    Object.assign(state.mapData, mapSettings);
    setMapStatus("Karte gespeichert.");
    loadSavedMaps();
  } catch (error) {
    setMapStatus(`Karte konnte nicht gespeichert werden: ${error.message || error}`, true);
  } finally {
    state.mapSaving = false;
    updateMapControls();
  }
}

async function loadSavedMaps() {
  try {
    const response = await fetch("/api/maps");
    if (!response.ok) throw new Error("api unavailable");
    const maps = await response.json();
    el.saved.innerHTML = "";
    maps.forEach((map) => {
      const row = document.createElement("article");
      row.className = "editor-point";
      row.innerHTML = `<div><h3>${escapeHtml(map.name)}</h3><p>${map.stations} Wachen | ${map.hospitals} Kliniken | ${map.supportGroups || 0} UGRD/SEG</p></div>`;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Laden";
      button.addEventListener("click", () => loadMap(map.id));
      const download = document.createElement("button");
      download.type = "button";
      download.textContent = "JSON herunterladen";
      download.addEventListener("click", () => downloadSavedMap(map, download));
      const actions = document.createElement("div");
      actions.className = "row-actions";
      actions.append(button, download);
      row.append(actions);
      el.saved.append(row);
    });
  } catch {
    el.saved.textContent = "Server-Speicherung nicht verfügbar.";
  }
}

async function downloadSavedMap(map, button) {
  button.disabled = true;
  try {
    const response = await fetch(`/api/maps/${encodeURIComponent(map.id)}`);
    if (!response.ok) throw new Error("Die Leitstelle konnte nicht heruntergeladen werden.");
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = `${map.id}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    setMapStatus("Die Leitstelle konnte nicht heruntergeladen werden.", true);
  } finally {
    button.disabled = false;
  }
}

async function loadMap(id) {
  if (state.mapSaving || state.osmImportRunning) return;
  state.mapLoad?.abort();
  const controller = new AbortController();
  state.mapLoad = controller;
  el.map_library.open = false;
  updateMapControls();
  setMapStatus("Karte wird geladen …");
  try {
    const overview = await fetchMapOverview(id, { signal: controller.signal });
    if (state.mapLoad !== controller) return;
    state.mapOsmReady = !overview.osmRevision;
    showMapData(overview.map);
    if (overview.osmRevision) {
      setMapStatus("Karte geöffnet. OSM-Daten werden im Hintergrund geladen …");
      const osmData = await fetchMapOsmData(overview, { signal: controller.signal });
      if (state.mapLoad !== controller) return;
      state.mapData.osmData = osmData;
      state.mapOsmReady = true;
      updateAddressDiagnosticsToggle();
    }
    setMapStatus("Karte geladen.");
  } catch (error) {
    if (state.mapLoad === controller) setMapStatus(error.message || "Karte konnte nicht geladen werden.", true);
  } finally {
    if (state.mapLoad === controller) {
      state.mapLoad = null;
      updateMapControls();
    }
  }
}

function showMapData(map) {
  state.mapData = map;
  state.mapData.poi ||= [];
  state.mapData.osmData ||= emptyImportedOsmData();
  state.mapData.supportGroups ||= [];
  attachLegacySupportGroups(state.mapData);
  state.mapData.weightZones ||= [];
  state.mapData.callRates = normalizeCallRates(state.mapData.callRates);
  const status3Radio = normalizeStatus3Radio(state.mapData.status3Radio);
  el.status3_signal.value = status3Radio.signal;
  el.status3_normal.value = status3Radio.normal;
  el.tna_enabled.checked = state.mapData.tnaEnabled === true;
  el.manv_seg_transport_count.value = state.mapData.manvSegTransportCount ?? "";
  el.tna_failure.value = Math.round(Math.max(0, Math.min(1, Number(state.mapData.tnaFailureProbability ?? .05))) * 100);
  el.map_name.value = state.mapData.name;
  el.map_creator.value = typeof state.mapData.creator === "string" ? state.mapData.creator : "";
  updateMapTitle();
  el.point_search.value = "";
  state.importedPoiResults = [];
  state.importedOsmData = null;
  state.failedOsmTiles = [];
  el.retry_osm_failed.disabled = true;
  el.apply_imported_pois.disabled = true;
  setOsmImportStatus("Keine Suche gestartet.");
  renderOsmImportPreview();
  el.coverage.value = state.mapData.coverageGeoJson ? JSON.stringify(state.mapData.coverageGeoJson, null, 2) : "";
  state.editingId = null;
  state.editingUnits = [];
  state.showOsmAddressDiagnostics = false;
  state.showAllRoadDiagnostics = false;
  el.show_address_diagnostics.checked = false;
  el.show_all_road_diagnostics.checked = false;
  updateAddressDiagnosticsToggle();
  closeWorkbench();
  state.map.setView(state.mapData.mapCenter, state.mapData.zoom);
  renderRateEditor();
  renderModScenarioEditor();
  render();
}

function newMap() {
  if (state.mapSaving || state.osmImportRunning) return;
  state.mapLoad?.abort();
  state.mapLoad = null;
  state.mapOsmReady = true;
  showMapData({ id: "new-map", name: "Neue Karte", weather: "", mapCenter: [49.00761514468197, 12.09749221801758], zoom: 14, stations: [], hospitals: [], poi: [], supportGroups: [], coverageGeoJson: null, weightZones: [], callRates: defaultCallRates() });
  el.map_library.open = false;
  updateMapControls();
  setMapStatus("");
}

function updateMapTitle() {
  el.map_title.textContent = el.map_name.value.trim() || "Neue Karte";
}

function setMapStatus(message, error = false) {
  el.map_status.textContent = message;
  el.map_status.classList.toggle("error-text", error);
}

function updateMapControls() {
  const busy = state.mapSaving || state.osmImportRunning;
  el.save.disabled = busy || Boolean(state.mapLoad) || !state.mapOsmReady;
  el.new.disabled = busy;
  el.import_pois.disabled = busy || Boolean(state.mapLoad) || !state.mapOsmReady;
}

function editCoveragePins() {
  clearCoverageMarkers();
  const ring = primaryCoverageRing(state.mapData.coverageGeoJson);
  const points = Array.isArray(ring) && ring.length > 3
    ? ring.slice(0, -1).slice(0, 25).map(([lng, lat]) => ({ lat, lng }))
    : boundsToCoveragePoints();
  points.forEach(addCoverageMarker);
  syncCoverageFromMarkers();
}

function boundsToCoveragePoints() {
  const bounds = state.map.getBounds();
  const center = bounds.getCenter();
  const latRadius = Math.max(.005, (bounds.getNorth() - bounds.getSouth()) * .42);
  const lngRadius = Math.max(.005, (bounds.getEast() - bounds.getWest()) * .42);
  return Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / 10);
    return {
      lat: center.lat + Math.sin(angle) * latRadius,
      lng: center.lng + Math.cos(angle) * lngRadius
    };
  });
}

function addCoveragePin() {
  if (state.coverageMarkers.length >= 25) {
    alert("Maximal 25 Grenzpunkte sind vorgesehen.");
    return;
  }
  addCoverageMarker(state.map.getCenter());
  syncCoverageFromMarkers();
}

function addCoverageMarker(point) {
  const icon = createMapPointIcon("◆", "coverage");
  const marker = L.marker([point.lat, point.lng], { icon, title: "Grenzpunkt verschieben", draggable: true }).addTo(state.map);
  marker.on("drag", syncCoverageFromMarkers);
  marker.on("dragend", syncCoverageFromMarkers);
  state.coverageMarkers.push(marker);
}

function syncCoverageFromMarkers() {
  if (state.coverageMarkers.length < 3) return;
  const coordinates = state.coverageMarkers.map((marker) => {
    const position = marker.getLatLng();
    return [position.lng, position.lat];
  });
  coordinates.push([...coordinates[0]]);
  state.mapData.coverageGeoJson = {
    type: "Feature",
    properties: { name: `${state.mapData.name} Einsatzgebiet` },
    geometry: { type: "Polygon", coordinates: [coordinates] }
  };
  el.coverage.value = JSON.stringify(state.mapData.coverageGeoJson, null, 2);
  renderCoverageLayerOnly();
}

function renderCoverageLayerOnly() {
  if (state.coverageLayer) state.coverageLayer.remove();
  state.layers = state.layers.filter((layer) => layer !== state.coverageLayer);
  state.coverageLayer = null;
  if (state.mapData.coverageGeoJson) {
    const layer = L.geoJSON(state.mapData.coverageGeoJson, {
      style: { color: "#2d75b8", weight: 2, fillColor: "#2d75b8", fillOpacity: .08 }
    }).addTo(state.map);
    state.coverageLayer = layer;
    state.layers.push(layer);
  }
}

function clearCoverageMarkers() {
  state.coverageMarkers.forEach((marker) => marker.remove());
  state.coverageMarkers = [];
}

function clearPointFields() {
  el.name.value = "";
  el.address.value = "";
  el.foreign_point.checked = false;
  el.foreign_availability.value = 50;
  el.hospital_unavailable_probability.value = 0;
  state.editingUnits = [];
  el.unit_type.value = "RTW";
  resetUnitForm();
  renderDepartmentChecks();
  el.pediatric_only.checked = false;
  state.editingPoiCategories = new Set();
  el.poi_category_search.value = "";
  renderPoiCategorySelect();
  renderUnits();
}

function renderDepartmentChecks(selected = []) {
  const selectedSet = new Set(selected);
  el.departments.innerHTML = "";
  (window.departmentCatalog || []).forEach((department) => {
    if (department.key === "none") return;
    const label = document.createElement("label");
    label.innerHTML = `<input type="checkbox" value="${escapeHtml(department.key)}"> ${escapeHtml(department.label)}`;
    const input = label.querySelector("input");
    input.checked = selectedSet.has(department.key) || (!selected.length && department.key === "internal");
    el.departments.append(label);
  });
}

function selectedDepartments() {
  return [...el.departments.querySelectorAll("input:checked")].map((input) => input.value);
}

function renderPoiCategorySelect() {
  const query = normalizeSearch(el.poi_category_search?.value || "");
  el.poi_categories.innerHTML = "";
  (window.poiCategoryCatalog || [])
    .filter((category) => !query || normalizeSearch(`${category.id || category.key} ${category.label}`).includes(query))
    .forEach((category) => {
      const key = category.id || category.key;
      const label = document.createElement("label");
      label.className = "check-row";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = state.editingPoiCategories.has(key);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) state.editingPoiCategories.add(key);
        else state.editingPoiCategories.delete(key);
      });
      label.append(checkbox, category.label);
      el.poi_categories.append(label);
    });
  if (!el.poi_categories.childElementCount) el.poi_categories.textContent = "Keine passenden Kategorien.";
}

function selectedPoiCategories() {
  return [...state.editingPoiCategories];
}

function renderOsmImportCategories() {
  if (!el.osm_poi_categories) return;
  el.osm_poi_categories.innerHTML = "";
  (window.poiCategoryCatalog || [])
    .filter((category) => category.importable)
    .forEach((category) => {
      const label = document.createElement("label");
      label.className = "check-row";
      label.innerHTML = `<input type="checkbox" value="${escapeHtml(category.key)}" checked> ${escapeHtml(category.label)}`;
      el.osm_poi_categories.append(label);
    });
}

function setOsmPoiSelection(checked) {
  el.osm_poi_categories.querySelectorAll("input[type='checkbox']").forEach((input) => {
    input.checked = checked;
  });
}

function selectOnlyOsmRoads() {
  el.import_roads.checked = true;
  el.import_outdoor.checked = false;
  setOsmPoiSelection(false);
}

function selectedOsmImportCategories() {
  return [...el.osm_poi_categories.querySelectorAll("input:checked")].map((input) => input.value);
}

async function importOsmPois() {
  if (state.mapLoad || !state.mapOsmReady || state.mapSaving) return;
  const categories = selectedOsmImportCategories();
  const layers = selectedOsmImportLayers();
  if (!categories.length && !layers.length) {
    setOsmImportStatus("Bitte mindestens eine POI-Kategorie oder einen Standort-Pool auswählen.", true);
    return;
  }
  const payload = {
    categories,
    layers,
    polygons: coveragePolygonsForImport(),
    bounds: boundsForImport()
  };
  el.import_pois.disabled = true;
  el.pause_osm_import.disabled = false;
  el.abort_osm_import.disabled = false;
  el.pause_osm_import.textContent = "Nach Schritt pausieren";
  el.abort_osm_import.textContent = "Abbrechen";
  el.apply_imported_pois.disabled = true;
  el.import_pois.textContent = "Suche...";
  state.osmImportRunning = true;
  updateMapControls();
  state.osmImportPauseAfterTile = false;
  state.osmImportAbort = false;
  state.failedOsmTiles = [];
  state.importedPoiResults = [];
  state.importedOsmData = emptyImportedOsmData();
  updateRetryFailedOsmButton();
  setOsmImportStatus("OSM wird abgefragt...");
  try {
    const poisById = new Map();
    const osmData = emptyImportedOsmData();
    const warnings = [];
    for (const layer of layers) {
      if (state.osmImportAbort) break;
      await importOsmDataLayerWithProgress(layer, payload, osmData, warnings);
      if (state.osmImportAbort || state.osmImportPauseAfterTile) break;
    }
    const categoryChunks = chunkArray(categories, 4);
    for (let index = 0; index < categoryChunks.length; index += 1) {
      if (state.osmImportAbort || state.osmImportPauseAfterTile) break;
      const chunk = categoryChunks[index];
      setOsmImportStatus(`OSM wird abgefragt: POI ${index + 1}/${categoryChunks.length} (${poisById.size} POI bisher)...`);
      const response = await fetch("/api/osm-pois", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload, categories: chunk, layers: [] })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) warnings.push(`POI ${chunk.join(", ")}: ${data.error || "fehlgeschlagen"}`);
      else {
        for (const poi of Array.isArray(data.poi) ? data.poi : []) {
          const key = poi.id || `${poi.lat},${poi.lng},${poi.label}`;
          const previous = poisById.get(key);
          const categories = [...new Set([...(previous?.categories || []), ...(poi.categories || [])])];
          poisById.set(key, { ...previous, ...poi, categories });
        }
        warnings.push(...(data.warnings || []));
      }
      state.importedPoiResults = [...poisById.values()];
      renderOsmImportPreview();
      await pauseOsmImportStep();
    }
    state.importedOsmData = {
      roads: uniqueByImportId(osmData.roads),
      outdoorAreas: uniqueByImportId(osmData.outdoorAreas)
    };
    updateAddressDiagnosticsToggle();
    renderOsmImportPreview();
    if (!osmImportHasResults() && warnings.length) throw new Error(warnings[0] || "OSM-Import fehlgeschlagen");
    const endLabel = state.osmImportAbort
      ? "abgebrochen"
      : state.osmImportPauseAfterTile
        ? "pausiert"
        : "gefunden";
    setOsmImportStatus(warnings.length
      ? `${osmImportStatusText(endLabel)} Teilweise fehlgeschlagen: ${warnings.slice(0, 2).join(" | ")}`
      : osmImportStatusText(endLabel), Boolean(warnings.length));
  } catch (error) {
    renderOsmImportPreview();
    setOsmImportStatus(error.message || "OSM-Import fehlgeschlagen.", true);
  } finally {
    state.osmImportRunning = false;
    el.apply_imported_pois.disabled = !osmImportHasResults();
    updateMapControls();
    updateRetryFailedOsmButton();
    el.pause_osm_import.disabled = true;
    el.abort_osm_import.disabled = true;
    el.pause_osm_import.textContent = "Nach Schritt pausieren";
    el.abort_osm_import.textContent = "Abbrechen";
    el.import_pois.textContent = "Import starten";
  }
}

async function importOsmDataLayerWithProgress(layer, payload, osmData, warnings) {
  const tiles = osmDataProgressTiles(payload);
  const layerLabel = osmLayerLabel(layer);
  if (!tiles.length) {
    setOsmImportStatus(`OSM wird abgefragt: ${layerLabel}...`);
    const response = await fetch("/api/osm-data", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload, layers: [layer], categories: [] })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) warnings.push(`${layerLabel}: ${data.error || "fehlgeschlagen"}`);
    else mergeOsmDataLayerResponse(data, osmData, warnings);
    updateOsmDataProgressPreview(osmData);
    return;
  }

  let failedTiles = 0;
  for (let index = 0; index < tiles.length; index += 1) {
    if (state.osmImportAbort || state.osmImportPauseAfterTile) break;
    const tile = tiles[index];
    setOsmImportStatus(`${layerLabel}: Kachel ${index + 1}/${tiles.length}, ${osmDataProgressText(osmData)}...`);
    const response = await fetch("/api/osm-data", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...payload,
        layers: [layer],
        categories: [],
        bounds: tile,
        forceBoundsSelector: true
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      failedTiles += 1;
      state.failedOsmTiles.push({ layer, layerLabel, tile, index, total: tiles.length, payload });
      warnings.push(`${layerLabel} Kachel ${index + 1}/${tiles.length}: ${data.error || "fehlgeschlagen"}`);
    } else {
      mergeOsmDataLayerResponse(data, osmData, warnings);
    }
    updateOsmDataProgressPreview(osmData);
    updateRetryFailedOsmButton();
    setOsmImportStatus(`${layerLabel}: Kachel ${index + 1}/${tiles.length} fertig, ${osmDataProgressText(osmData)}${failedTiles ? `, ${failedTiles} fehlgeschlagen` : ""}.`);
    await pauseOsmImportStep(1000);
  }
}

async function retryFailedOsmTiles() {
  if (state.mapLoad || !state.mapOsmReady || state.mapSaving) return;
  if (!state.failedOsmTiles.length || state.osmImportRunning) return;
  state.osmImportRunning = true;
  el.apply_imported_pois.disabled = true;
  state.osmImportPauseAfterTile = false;
  state.osmImportAbort = false;
  el.import_pois.disabled = true;
  updateMapControls();
  el.retry_osm_failed.disabled = true;
  el.pause_osm_import.disabled = false;
  el.abort_osm_import.disabled = false;
  el.pause_osm_import.textContent = "Nach Schritt pausieren";
  el.abort_osm_import.textContent = "Abbrechen";
  const osmData = normalizeImportedOsmData(state.importedOsmData);
  const warnings = [];
  const retryTiles = [...state.failedOsmTiles];
  state.failedOsmTiles = [];
  try {
    for (let index = 0; index < retryTiles.length; index += 1) {
      if (state.osmImportAbort || state.osmImportPauseAfterTile) {
        state.failedOsmTiles.push(...retryTiles.slice(index));
        break;
      }
      const item = retryTiles[index];
      setOsmImportStatus(`${item.layerLabel}: Retry ${index + 1}/${retryTiles.length} (urspr. Kachel ${item.index + 1}/${item.total}), ${osmDataProgressText(osmData)}...`);
      const response = await fetch("/api/osm-data", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...item.payload,
          layers: [item.layer],
          categories: [],
          bounds: item.tile,
          forceBoundsSelector: true
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        state.failedOsmTiles.push(item);
        warnings.push(`${item.layerLabel} Retry ${index + 1}/${retryTiles.length}: ${data.error || "fehlgeschlagen"}`);
      } else {
        mergeOsmDataLayerResponse(data, osmData, warnings);
      }
      updateOsmDataProgressPreview(osmData);
      updateRetryFailedOsmButton();
      setOsmImportStatus(`${item.layerLabel}: Retry ${index + 1}/${retryTiles.length} fertig, ${osmDataProgressText(osmData)}${state.failedOsmTiles.length ? `, ${state.failedOsmTiles.length} weiter fehlgeschlagen` : ""}.`);
      await pauseOsmImportStep(1000);
    }
    const label = state.osmImportAbort
      ? "Retry abgebrochen"
      : state.osmImportPauseAfterTile
        ? "Retry pausiert"
        : "Retry abgeschlossen";
    setOsmImportStatus(warnings.length
      ? `${label}: ${osmImportStatusText("gefunden")} Noch fehlgeschlagen: ${state.failedOsmTiles.length}.`
      : `${label}: ${osmImportStatusText("gefunden")}`);
  } catch (error) {
    setOsmImportStatus(error.message || "Retry fehlgeschlagen.", true);
  } finally {
    state.osmImportRunning = false;
    el.apply_imported_pois.disabled = !osmImportHasResults();
    updateMapControls();
    el.pause_osm_import.disabled = true;
    el.abort_osm_import.disabled = true;
    el.pause_osm_import.textContent = "Nach Schritt pausieren";
    el.abort_osm_import.textContent = "Abbrechen";
    updateRetryFailedOsmButton();
  }
}

function updateRetryFailedOsmButton() {
  if (!el.retry_osm_failed) return;
  const count = state.failedOsmTiles.length;
  el.retry_osm_failed.disabled = state.osmImportRunning || count === 0;
  el.retry_osm_failed.textContent = count ? `Fehlgeschlagene erneut (${count})` : "Fehlgeschlagene erneut";
}

function mergeOsmDataLayerResponse(data, osmData, warnings) {
  const normalized = normalizeImportedOsmData(data);
  osmData.roads.push(...normalized.roads);
  osmData.outdoorAreas.push(...normalized.outdoorAreas);
  warnings.push(...(data.warnings || []));
}

function updateOsmDataProgressPreview(osmData) {
  state.importedOsmData = {
    roads: uniqueByImportId(osmData.roads),
    outdoorAreas: uniqueByImportId(osmData.outdoorAreas)
  };
  updateAddressDiagnosticsToggle();
  renderOsmImportPreview();
  renderOsmAddressTileOverlay();
}

function osmDataProgressText(osmData) {
  const roads = uniqueByImportId(osmData.roads).length;
  const outdoor = uniqueByImportId(osmData.outdoorAreas).length;
  return `${roads} Straßen, ${outdoor} Outdoor-Flächen`;
}

function osmDataProgressTiles(payload) {
  const bounds = importBoundsForTiles(payload);
  if (!bounds) return [];
  const polygons = Array.isArray(payload.polygons) ? payload.polygons : [];
  const tiles = tileBoundsForOsmProgress(bounds, 0.18, 0.18);
  const filtered = polygons.length ? tiles.filter((tile) => tileIntersectsAnyPolygon(tile, polygons)) : tiles;
  return filtered.length > 1 ? filtered : [];
}

function tileBoundsForOsmProgress(bounds, latStep, lngStep) {
  const south = Number(bounds?.south);
  const west = Number(bounds?.west);
  const north = Number(bounds?.north);
  const east = Number(bounds?.east);
  if (![south, west, north, east].every(Number.isFinite) || south >= north || west >= east) return [];
  const tiles = [];
  for (let tileSouth = south; tileSouth < north; tileSouth += latStep) {
    for (let tileWest = west; tileWest < east; tileWest += lngStep) {
      tiles.push({
        south: roundImportCoord(tileSouth),
        west: roundImportCoord(tileWest),
        north: roundImportCoord(Math.min(north, tileSouth + latStep)),
        east: roundImportCoord(Math.min(east, tileWest + lngStep))
      });
    }
  }
  return tiles;
}

function osmLayerLabel(layer) {
  return { roads: "Straßen", outdoor: "Outdoor-Flächen" }[layer] || layer;
}

function pauseOsmImportStep(ms = 350) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function chunkArray(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) chunks.push(items.slice(index, index + size));
  return chunks;
}

function uniqueByImportId(items) {
  return [...new Map((items || []).map((item) => [item.id || `${item.lat},${item.lng},${item.label}`, item])).values()];
}

function selectedOsmImportLayers() {
  return [
    el.import_roads?.checked ? "roads" : "",
    el.import_outdoor?.checked ? "outdoor" : ""
  ].filter(Boolean);
}

function importBoundsForTiles(payload) {
  const polygonPoints = (payload.polygons || []).flat();
  const valid = polygonPoints
    .map((point) => ({ lat: Number(point.lat), lng: Number(point.lng) }))
    .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));
  if (valid.length) {
    return {
      south: Math.min(...valid.map((point) => point.lat)),
      west: Math.min(...valid.map((point) => point.lng)),
      north: Math.max(...valid.map((point) => point.lat)),
      east: Math.max(...valid.map((point) => point.lng))
    };
  }
  return payload.bounds;
}

function tileIntersectsAnyPolygon(tile, polygons) {
  return polygons.some((polygon) => tileIntersectsPolygon(tile, polygon));
}

function tileIntersectsPolygon(tile, polygon) {
  if (!Array.isArray(polygon) || polygon.length < 3) return true;
  const probes = [
    { lat: (tile.south + tile.north) / 2, lng: (tile.west + tile.east) / 2 },
    { lat: tile.south, lng: tile.west },
    { lat: tile.south, lng: tile.east },
    { lat: tile.north, lng: tile.west },
    { lat: tile.north, lng: tile.east }
  ];
  if (probes.some((point) => pointInsidePolygon(point.lat, point.lng, polygon))) return true;
  return polygon.some((point) => pointInsideTile(point, tile));
}

function pointInsideTile(point, tile) {
  const lat = Number(point?.lat);
  const lng = Number(point?.lng);
  return Number.isFinite(lat)
    && Number.isFinite(lng)
    && lat >= tile.south
    && lat <= tile.north
    && lng >= tile.west
    && lng <= tile.east;
}

function pointInsidePolygon(lat, lng, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;
    const intersects = ((yi > lat) !== (yj > lat)) && (lng < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-12) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

function roundImportCoord(value) {
  return Math.round(Number(value) * 1_000_000) / 1_000_000;
}

function applyImportedPois() {
  if (state.mapLoad || !state.mapOsmReady || state.mapSaving || state.osmImportRunning || !osmImportHasResults()) return;
  state.mapData.osmData ||= emptyImportedOsmData();
  const imported = normalizeImportedOsmData(state.importedOsmData);
  mergeOsmDataList("roads", imported.roads);
  mergeOsmDataList("outdoorAreas", imported.outdoorAreas);
  state.showOsmAddressDiagnostics = Boolean((state.mapData.osmData.roads || []).length);
  el.show_address_diagnostics.checked = state.showOsmAddressDiagnostics;
  updateAddressDiagnosticsToggle();
  state.mapData.poi ||= [];
  const byId = new Map(state.mapData.poi.map((poi) => [poi.id, poi]));
  state.importedPoiResults.forEach((poi) => {
    const existing = byId.get(poi.id);
    if (existing) {
      existing.label = existing.label || poi.label;
      existing.address = existing.address || poi.address;
      existing.lat = Number.isFinite(existing.lat) ? existing.lat : poi.lat;
      existing.lng = Number.isFinite(existing.lng) ? existing.lng : poi.lng;
      existing.categories = [...new Set([...(existing.categories || []), ...(poi.categories || [])])];
      existing.source = existing.source || poi.source;
      existing.osmType = existing.osmType || poi.osmType;
      existing.osmId = existing.osmId || poi.osmId;
    } else {
      byId.set(poi.id, { ...poi });
      state.mapData.poi.push({ ...poi });
    }
  });
  setOsmImportStatus(osmImportStatusText("übernommen"));
  state.importedPoiResults = [];
  state.importedOsmData = null;
  state.pointListFilter = "poi";
  el.apply_imported_pois.disabled = true;
  renderOsmImportPreview();
  render();
}

function updateAddressDiagnosticsToggle() {
  if (!el.show_address_diagnostics) return;
  const count = availableAddressDiagnosticCount();
  const label = el.show_address_diagnostics.closest("label");
  if (label) {
    const suffix = count ? ` (${count} Straßen)` : " (keine Straßen übernommen)";
    [...label.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .forEach((node) => node.textContent = ` Straßenpool anzeigen${suffix}`);
  }
  if (!count) {
    el.show_address_diagnostics.checked = false;
    el.show_all_road_diagnostics.checked = false;
    state.showOsmAddressDiagnostics = false;
    state.showAllRoadDiagnostics = false;
  }
}

function availableAddressDiagnosticCount() {
  const imported = normalizeImportedOsmData(state.importedOsmData);
  const current = normalizeImportedOsmData(state.mapData?.osmData);
  return imported.roads.length || current.roads.length || 0;
}

function mergeOsmDataList(key, items) {
  if (!items?.length) return;
  state.mapData.osmData ||= emptyImportedOsmData();
  state.mapData.osmData[key] ||= [];
  const byId = new Map(state.mapData.osmData[key].map((item) => [item.id, item]));
  items.forEach((item) => byId.set(item.id, { ...(byId.get(item.id) || {}), ...item }));
  state.mapData.osmData[key] = [...byId.values()];
}

function renderOsmImportPreview() {
  el.osm_poi_preview.innerHTML = "";
  if (!osmImportHasResults()) {
    el.osm_poi_preview.className = "editor-point-list osm-poi-preview empty-state";
    el.osm_poi_preview.textContent = "Keine Treffer in der Vorschau.";
    return;
  }
  el.osm_poi_preview.className = "editor-point-list osm-poi-preview";
  const osmData = normalizeImportedOsmData(state.importedOsmData);
  const summary = document.createElement("article");
  summary.className = "editor-point osm-poi-result";
  summary.innerHTML = `<div><h3>Standort-Pools</h3><p>${escapeHtml(osmImportStatusText("gefunden"))}</p></div>`;
  el.osm_poi_preview.append(summary);
  const visible = state.importedPoiResults.slice(0, 80);
  visible.forEach((poi) => {
    const row = document.createElement("article");
    row.className = "editor-point osm-poi-result";
    const categories = (poi.categories || []).map(poiCategoryLabel).join(", ") || "POI";
    row.innerHTML = `<div><h3>${escapeHtml(poi.label)}</h3><p>${escapeHtml(categories)} | ${escapeHtml(poi.address || "OSM")}</p></div>`;
    el.osm_poi_preview.append(row);
  });
  if (state.importedPoiResults.length > visible.length) {
    const note = document.createElement("p");
    note.className = "inline-hint";
    note.textContent = `${state.importedPoiResults.length - visible.length} weitere Treffer werden beim Übernehmen ebenfalls importiert.`;
    el.osm_poi_preview.append(note);
  }
  const samples = [
    ...osmData.roads.slice(0, 8).map((item) => ({ label: item.label, type: "Straße" })),
    ...osmData.outdoorAreas.slice(0, 8).map((item) => ({ label: item.label, type: "Outdoor" }))
  ];
  samples.forEach((item) => {
    const row = document.createElement("article");
    row.className = "editor-point osm-poi-result";
    row.innerHTML = `<div><h3>${escapeHtml(item.label)}</h3><p>${escapeHtml(item.type)}</p></div>`;
    el.osm_poi_preview.append(row);
  });
}

function renderOsmAddressTileOverlay() {
  if (!state.map || typeof L === "undefined") return;
  state.osmRoadPoolLayers.forEach((layer) => layer.remove());
  state.osmRoadPoolLayers = [];
  const diagnosticsEnabled = state.showOsmAddressDiagnostics || el.show_address_diagnostics?.checked || state.osmImportRunning;
  if (!diagnosticsEnabled) return;
  const roads = roadPoolForOverlay();
  if (!roads.length) {
    setOsmImportStatus("Keine Straßendaten für die Poolanzeige vorhanden.", true);
    return;
  }
  const visibleRoads = state.showAllRoadDiagnostics ? roads : roads.slice(0, 7000);
  visibleRoads.forEach((road) => {
    const geometry = (road.geometry || []).map((point) => [point[1], point[0]]);
    if (geometry.length < 2) return;
    const group = roadPoolGroup(road);
    const layer = L.polyline(geometry, {
      color: roadPoolColor(group),
      opacity: group === "other" ? 0.35 : 0.82,
      weight: group === "motorway" ? 3.4 : group === "rural" ? 2.5 : 2,
      interactive: true
    }).bindTooltip(roadPoolTooltip(road, group), {
      sticky: true,
      direction: "top"
    }).addTo(state.map);
    state.layers.push(layer);
    state.osmRoadPoolLayers.push(layer);
  });
}

function roadPoolForOverlay() {
  const imported = normalizeImportedOsmData(state.importedOsmData);
  const current = normalizeImportedOsmData(state.mapData?.osmData);
  return imported.roads.length ? imported.roads : current.roads;
}

function roadPoolGroup(road) {
  const officialGroup = officialRoadPoolGroup(road);
  if (officialGroup) return officialGroup;
  const cls = String(road?.roadClass || "");
  if (/motorway|trunk/.test(cls)) return "motorway";
  if (/primary|secondary|unclassified/.test(cls)) return "rural";
  if (cls === "tertiary") return "urban";
  if (/residential|living_street/.test(cls)) return "urban";
  return "other";
}

function officialRoadPoolGroup(road) {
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

function roadPoolTooltip(road, group) {
  const routeRefs = Array.isArray(road?.routeRefs) && road.routeRefs.length ? ` | Route: ${road.routeRefs.join(", ")}` : "";
  const routeNetworks = Array.isArray(road?.routeNetworks) && road.routeNetworks.length ? ` | Netz: ${road.routeNetworks.join(", ")}` : "";
  const official = road?.officialRoadClass ? ` | ${road.officialRoadClass}` : "";
  return `${roadPoolLabel(group)}: ${road.label || road.name || road.roadClass}${official}${routeRefs}${routeNetworks}`;
}

function roadPoolColor(group) {
  return { urban: "#16a34a", rural: "#f97316", motorway: "#dc2626", other: "#64748b" }[group] || "#64748b";
}

function roadPoolLabel(group) {
  return { urban: "Innerorts/Wohnstraße", rural: "Außerorts/Landstraße", motorway: "Autobahn/Schnellstraße", other: "Sonstige Straße" }[group] || "Straße";
}

function emptyImportedOsmData() {
  return { roads: [], outdoorAreas: [] };
}

function normalizeImportedOsmData(data) {
  return {
    roads: Array.isArray(data?.roads) ? data.roads : [],
    outdoorAreas: Array.isArray(data?.outdoorAreas) ? data.outdoorAreas : []
  };
}

function osmImportHasResults() {
  const data = normalizeImportedOsmData(state.importedOsmData);
  return Boolean(state.importedPoiResults.length || data.roads.length || data.outdoorAreas.length);
}

function osmImportStatusText(action) {
  const data = normalizeImportedOsmData(state.importedOsmData);
  return `${state.importedPoiResults.length} POI, ${data.roads.length} Straßen, ${data.outdoorAreas.length} Outdoor-Flächen ${action}.`;
}

function coveragePolygonsForImport() {
  return coverageOuterRings(state.mapData.coverageGeoJson)
    .map((ring) => ringToLatLngPoints(ring))
    .filter((polygon) => polygon.length >= 3);
}

function weightZoneStyle(zone) {
  const weight = weightZoneWeight(zone);
  const colors = weightZoneColors(weight);
  const opacity = Math.max(0.16, Math.min(0.68, 0.13 + Math.sqrt(weight) * 0.2));
  return {
    color: colors.stroke,
    weight: weight >= 1.5 ? 2.5 : 1.6,
    fillColor: colors.fill,
    fillOpacity: opacity
  };
}

function weightZoneWeight(zone) {
  return Math.max(0.1, Number(String(zone?.weight ?? 1).replace(",", ".")) || 1);
}

function weightZoneColors(weight) {
  if (weight < 0.5) return { fill: "#2563eb", stroke: "#1e3a8a" };
  if (weight < 0.9) return { fill: "#0891b2", stroke: "#155e75" };
  if (weight < 1.2) return { fill: "#f59e0b", stroke: "#92400e" };
  if (weight < 1.6) return { fill: "#f97316", stroke: "#9a3412" };
  if (weight < 2.4) return { fill: "#dc2626", stroke: "#7f1d1d" };
  return { fill: "#7c3aed", stroke: "#4c1d95" };
}

function ringToLatLngPoints(ring) {
  if (!Array.isArray(ring) || ring.length < 4) return [];
  return ring.slice(0, -1).map(([lng, lat]) => ({ lat: Number(lat), lng: Number(lng) }))
    .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));
}

function coverageOuterRings(geoJson) {
  const rings = [];
  coverageFeatures(geoJson).forEach((feature) => {
    const geometry = feature.geometry;
    if (geometry?.type === "Polygon" && Array.isArray(geometry.coordinates?.[0])) {
      rings.push(geometry.coordinates[0]);
    }
    if (geometry?.type === "MultiPolygon") {
      (geometry.coordinates || []).forEach((polygon) => {
        if (Array.isArray(polygon?.[0])) rings.push(polygon[0]);
      });
    }
  });
  return rings;
}

function primaryCoverageRing(geoJson) {
  return coverageOuterRings(geoJson)[0] || null;
}

function boundsForImport() {
  const bounds = state.map.getBounds();
  return {
    south: bounds.getSouth(),
    west: bounds.getWest(),
    north: bounds.getNorth(),
    east: bounds.getEast()
  };
}

function setOsmImportStatus(text, isError = false) {
  el.osm_poi_status.textContent = text;
  el.osm_poi_status.classList.toggle("error-text", Boolean(isError));
}

function poiCategoryLabel(key) {
  return (window.poiCategoryCatalog || []).find((category) => category.key === key)?.label || key;
}

function departmentLabel(key) {
  return (window.departmentCatalog || []).find((item) => item.key === key)?.label || key;
}

function upsert(list, point) {
  const index = list.findIndex((item) => item.id === point.id);
  if (index >= 0) list[index] = point;
  else list.push(point);
}

function makeId(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `map-${Date.now()}`;
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function normalizeSearch(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function showDialog(dialog) {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}
