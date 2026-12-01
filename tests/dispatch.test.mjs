import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const definition = (source, name) => source.match(new RegExp(`^function ${name}\\([\\s\\S]*?^}`, "m"))[0];

test("weather fallback shares one vehicle and cannot switch back during dispatch", () => {
  const vehicle = { id: "crew", type: "ITH", name: "Hubschrauber", status: 2, shift: "7-19",
    airVehicleIdentity: { type: "ITH", name: "Hubschrauber", shortName: "ITH" },
    weatherFallbackNef: { name: "Ersatz-NEF", shortName: "E NEF" } };
  const radio = [];
  const calls = [];
  const transport = read("app-transport.js");
  const switchVehicle = runInNewContext(
    definition(transport, "canSwitchWeatherVehicle") + "\n" + definition(transport, "notifyWeatherFlightStatus") + "\n" + definition(transport, "switchWeatherVehicle") + "\nswitchWeatherVehicle",
    { state: { vehicles: [vehicle] }, vehicleTypeLabel: (type) => type, renderAll() {}, logRadio: (message) => radio.push(message), queueNoticeCall: (call) => calls.push(call) }
  );
  switchVehicle(vehicle.id);
  assert.equal(vehicle.type, "NEF");
  assert.equal(vehicle.name, "Ersatz-NEF");
  assert.equal(vehicle.shift, "7-19");
  vehicle.nextIncidentId = "assigned";
  switchVehicle(vehicle.id);
  assert.equal(vehicle.type, "NEF");
  vehicle.nextIncidentId = null;
  vehicle.status = 3;
  switchVehicle(vehicle.id);
  assert.equal(vehicle.type, "NEF");
  vehicle.status = 2;
  switchVehicle(vehicle.id);
  assert.equal(vehicle.type, "ITH");
  assert.deepEqual(radio, ["Ersatz-NEF: Status 2 – Ersatz-NEF einsatzklar."]);
  assert.deepEqual(calls.map((call) => call.callerName), ["Hubschrauber", "Hubschrauber"]);
  assert.match(calls[0].callerText, /Ersatz-NEF/);
  assert.match(calls[1].callerText, /wieder einsatzklar/);
});

test("POI call text uses the selected place name literally", () => {
  const replace = runInNewContext(definition(read("app.js"), "replacePoiPlaceholder") + "\nreplacePoiPlaceholder");
  assert.equal(replace("Hier ist *POI*.", { label: "Kita Morgenstern" }), "Hier ist Kita Morgenstern.");
  assert.equal(replace("Hier ist *POI*."), "Hier ist eine Einrichtung vor Ort.");
});

test("simulated precipitation follows the lower rain and upper snow limits", () => {
  const code = read("app.js");
  const weather = runInNewContext(
    definition(code, "weatherTemperature") + "\n" + definition(code, "weatherForTemperature")
      + "\n({ temperature: weatherTemperature, condition: weatherForTemperature })"
  );
  assert.equal(weather.condition("Schnee", 3), "Regen");
  assert.equal(weather.condition("Schnee", 2), "Schnee");
  assert.equal(weather.condition("Regen", -2), "Regen");
  assert.equal(weather.condition("Regen", -3), "Schnee");
  const swing = (range) => weather.temperature(900, { mean: 10, range }) - weather.temperature(180, { mean: 10, range });
  assert(swing(7) > swing(2));
});

test("weather recovery does not release the helicopter while its fallback NEF is busy", () => {
  const vehicle = {
    id: "crew", type: "NEF", status: 3, weatherGrounded: true,
    airVehicleIdentity: { type: "RTH", name: "Hubschrauber" }
  };
  const code = read("app-transport.js");
  const update = runInNewContext(
    definition(code, "canSwitchWeatherVehicle") + "\n" + definition(code, "updateWeatherFlightAvailability")
      + "\nupdateWeatherFlightAvailability",
    { state: { vehicles: [vehicle] }, vehicleInShift: () => true, switchWeatherVehicle: () => { vehicle.type = "RTH"; } }
  );
  update("Klar", false);
  assert.equal(vehicle.type, "NEF");
  assert.equal(vehicle.weatherGrounded, true);
  vehicle.status = 2;
  update("Klar", false);
  assert.equal(vehicle.type, "RTH");
  assert.equal(vehicle.weatherGrounded, false);
});

test("fog grounds available air crews even between weather rolls", () => {
  const vehicle = { type: "RTH", status: 2 };
  const code = read("app-transport.js");
  const calls = [];
  const update = runInNewContext(
    definition(code, "updateWeatherFlightAvailability") + "\nupdateWeatherFlightAvailability",
    { state: { vehicles: [vehicle] }, vehicleInShift: () => true, isAirMedicalVehicle: () => true,
      renderAll() {}, notifyWeatherFlightStatus: (...args) => calls.push(args) }
  );
  update("Regen", false);
  assert.equal(vehicle.status, 2);
  update("Nebel", false);
  assert.equal(vehicle.status, 6);
  update("Nebel", false);
  assert.equal(calls.length, 1);
  update("Klar", false);
  assert.equal(vehicle.status, 2);
});

test("coverage rolls turnout only for special vehicles and locks failed departures", () => {
  const transport = read("app-transport.js");
  const tools = read("app-editor-tools.js");
  const timers = [];
  const messages = [];
  const schedule = runInNewContext([
    definition(transport, "lockVehicleAfterFailedTurnout"),
    definition(transport, "vehicleTurnoutLocked"),
    definition(tools, "scheduleCoverageDispatch"),
    "scheduleCoverageDispatch"
  ].join("\n"), {
    simMinuteNow: () => 20, randomInt: () => 40, renderAll() {}, driveVehicleTo() {}, triggerRadioStatus() {},
    isStabilizerVehicle: (type) => type === "FR", RESPONDER_TURNOUT_LIMIT_MINUTES: 5,
    turnoutDelayMinutes: () => 4, configuredUgrdTurnoutMinutes: () => 4, normalizeProbability: (value) => value,
    scheduleDispatchTimer: (vehicle, delay, callback) => timers.push({ vehicle, delay, callback }),
    logRadio: (message, kind) => messages.push({ message, kind })
  });
  const point = { id: "pin", label: "Ziel" };
  const ugrd = { name: "UGRD", type: "RTW", status: 2, ugrdAvailabilityProbability: 0 };
  const fr = { name: "FR", type: "FR", status: 2, responderAvailabilityProbability: 0 };
  const regular = { name: "RTW", type: "RTW", status: 2, responderAvailabilityProbability: 0 };
  [ugrd, fr, regular].forEach((vehicle) => schedule(vehicle, point));
  assert.deepEqual(timers.map(({ delay }) => delay), [6, 5, 4]);
  timers.forEach(({ callback }) => callback());
  assert.equal(ugrd.turnoutLockedUntil, 60);
  assert.equal(fr.turnoutLockedUntil, 60);
  assert.equal(regular.status, 3);
  assert.equal(messages.filter(({ kind }) => kind === "urgent").length, 2);
  schedule(ugrd, point);
  assert.equal(timers.length, 3);
});

test("a time-sensitive variant keeps a KTW-capable patient on the available RTW", () => {
  const app = read("app.js");
  const transport = read("app-transport.js");
  const state = { incidents: [], center: { mapCenter: [49, 12] } };
  const patient = { id: "patient", required: ["KTW"] };
  const radio = [];
  const { normalize, create, requestHandover } = runInNewContext([
    definition(app, "normalizeDynamicIncidentTemplate"),
    definition(app, "createIncident"),
    definition(app, "createServiceState"),
    definition(transport, "maybeRequestKtwHandover"),
    definition(transport, "patientRequiresOnlyKtw"),
    "({ normalize: normalizeDynamicIncidentTemplate, create: createIncident, requestHandover: maybeRequestKtwHandover })"
  ].join("\n"), {
    state, patientForVehicle: () => patient, triggerRadioStatus: (...args) => radio.push(args),
    weightedChoice: (variants) => variants[0], materializeDynamicPatient: (value) => value,
    keywordForCenter: (value) => value, defaultLocationLabel: () => "Testort",
    randomDelimitedText: (value) => value, applyDynamicIncidentPlaceholders: (value) => value,
    createPatientProfile: () => ({ requiredVehicles: ["KTW"] }), requiredExternalServices: () => [],
    clampProbability: () => 0, logRadio: () => {}
  });
  const createCase = (variant) => create(normalize({ id: "test", variants: [{ id: "variant", ...variant }] }));
  const urgent = createCase({ skipKtwHandover: true });
  assert.equal(urgent.skipKtwHandover, true);
  const urgentRtw = { id: "urgent-rtw", type: "RTW" };
  requestHandover(urgentRtw, urgent);
  assert.equal(urgentRtw.pendingKtwHandoverRequest, undefined);
  assert.equal(radio.length, 0);

  const routine = createCase({});
  assert.equal(routine.skipKtwHandover, false);
  const routineRtw = { id: "routine-rtw", type: "RTW" };
  requestHandover(routineRtw, routine);
  assert.equal(routineRtw.pendingKtwHandoverRequest.patientId, patient.id);
  assert.equal(radio[0][1], 5);
});

test("name placeholders are resolved in both placeholder orders", () => {
  const window = {};
  runInNewContext(read("names.js"), { window, Math: { floor: Math.floor, random: () => 0 } });
  const replace = window.applyDynamicNamePlaceholders;
  assert.equal(replace("*Vorname_F* · *Nachname_F* · *H_Vorname* · *H_Nachname*"),
    "Anna · Frau Abele · Anton · Herr Abele");
  const catalog = JSON.parse(read("incidents-dynamic.json"));
  const call = catalog.find(({ id }) => id === "schenkelhals").call.callerText.split("|")[1].trim();
  assert.match(replace(call), /vom Hausnotruf\. Frau Abele hat den Notrufknopf gedrückt/);
});

test("automatically booked transports fall one to six hours after creation", () => {
  const state = { absoluteMinute: 1410.5 };
  const random = Object.create(Math);
  let bookedTransport;
  const createBooking = runInNewContext([
    definition(read("app-scheduled.js"), "createScheduledIncidentFromRate"),
    definition(read("app-transport.js"), "randomInt"),
    "createScheduledIncidentFromRate"
  ].join("\n"), {
    Math: random, state,
    scheduledTransportPlan: () => ({ origin: {} }),
    makeId: () => "booking",
    createIncident: (call) => { bookedTransport = call.bookedTransportMinute; return {}; },
    reverseGeocodeScheduledIncidentOrigin: () => {},
    renderAll: () => {}
  });
  random.random = () => 0;
  assert.equal(createBooking(), true);
  assert.equal(bookedTransport, 1471);
  random.random = () => .999999;
  createBooking();
  assert.equal(bookedTransport, 1770);
});

test("planned transports enter the dispatch queue exactly 30 minutes before booking", () => {
  const incident = { type: "scheduled", bookedTransportMinute: 1450, assigned: [] };
  const state = { absoluteMinute: 1419.99 };
  const needsAttention = runInNewContext(definition(read("app-queue.js"), "incidentDispositionNeedsAttention")
    + "\nincidentDispositionNeedsAttention", { state, incidentHasDisposition: (item) => item.assigned.length > 0 });
  assert.equal(needsAttention(incident), false);
  state.absoluteMinute = 1420;
  assert.equal(needsAttention(incident), true);
  state.absoluteMinute = 1451;
  assert.equal(needsAttention(incident), true);
  incident.assigned.push("ktw");
  assert.equal(needsAttention(incident), false);
});

test("hospital assignment reports keep the clinical finding and omit prior physician requests", () => {
  const format = runInNewContext(definition(read("app-transport.js"), "transportDestinationReport")
    + "\ntransportDestinationReport");
  const finding = "Die Besucherin wird zunehmend benommen und der Blutdruck sinkt.";
  assert.equal(format(finding + " Notärztliche Unterstützung erforderlich."), finding);
  assert.equal(format("Benötige einen Notarzt. " + finding), finding);
  assert.equal(format("Der Notarzt begleitet den Transport."), "Der Notarzt begleitet den Transport.");
});

test("RD 0 promotes at centers without a local REF but keeps an off-duty REF in the fleet", () => {
  const state = {};
  const app = read("app.js");
  const keyword = { label: "RD 0 Sonstige - Hilfeleistung akut", required: ["REF"], signal: true };
  const api = runInNewContext(
    ["hasConfiguredLocalRef", "keywordForCenter", "isManvOnlyVehicleType", "requiredVehiclesForCenter",
      "dispositionKeywords", "findDispositionKeyword", "normalizeRequiredVehicles"].map((name) => definition(app, name)).join("\n")
      + "\n({ hasConfiguredLocalRef, findDispositionKeyword, requiredVehiclesForCenter })",
    { state, rdKeywords: [keyword] }
  );
  state.hasLocalRef = api.hasConfiguredLocalRef([{ type: "REF", foreign: false, status: 6 }]);
  assert.equal(api.findDispositionKeyword(keyword.label), keyword);
  state.hasLocalRef = api.hasConfiguredLocalRef([{ type: "REF", foreign: true, status: 2 }]);
  const converted = api.findDispositionKeyword(keyword.label);
  assert.equal(converted.label, "RD 1 Sonstige - Hilfeleistung akut");
  assert.equal(converted.required.join(), "RTW");
  assert.equal(api.requiredVehiclesForCenter(["REF", "NEF"]).join(), "RTW,NEF");
  assert.deepEqual(keyword.required, ["REF"]);
});

test("dispatch prompts show the keyword plan until an actual request comes in", () => {
  const incident = { id: "case", assigned: [], type: "transport", keyword: "RD KTP - Ambulanzfahrt", createdAtAbsoluteMinute: 0 };
  const state = { incidents: [incident], supportGroupStates: {} };
  const queue = runInNewContext(
    ["openReportedAssistanceNeeds", "incidentHasDisposition"].map((name) => definition(read("app-transport.js"), name)).join("\n") + "\n"
      + read("app-queue.js") + "\ndispatchQueueItems",
    {
      state,
      el: { callDispositionDialog: {}, incidentDialog: {} },
      pendingCallQueue: () => [],
      vehiclesWithRadioAlerts: () => [],
      tna: { requestTime: () => null },
      activeTransportRequests: () => [],
      findDispositionKeyword: () => ({ required: ["KTW"] }),
      requiredVehiclesForCenter: (types) => types,
      missingVehicleTypesForDispatch: () => ["RTW"],
      missingExternalServices: () => [],
      incidentListBucket: () => "transport",
      formatDisposition: (types) => types.join(", ")
    }
  );
  assert.equal(queue()[0].label, "Disposition offen");
  assert.match(queue()[0].detail, /KTW/);
  assert.doesNotMatch(queue()[0].detail, /RTW/);
  state.supportGroupStates.seg = { incidentId: incident.id };
  assert.equal(queue().length, 0);
  state.supportGroupStates.seg.incidentId = null;
  assert.equal(queue()[0].label, "Disposition offen");
  incident.assigned = ["ktw"];
  assert.equal(queue().length, 0);
  incident.assistanceDecision = { missing: ["RTW"], createdAtAbsoluteMinute: 0 };
  assert.equal(queue().length, 0, "A reported need cannot surface before the first arrival");
  incident.firstUnitOnSceneAtMinute = 0;
  incident.assistanceDecision = null;
  assert.equal(queue().length, 0, "Arrival by itself is not a request");
  incident.assistanceDecision = { missing: ["RTW"], createdAtAbsoluteMinute: 1 };
  assert.equal(queue()[0].label, "Nachforderung");
  assert.match(queue()[0].detail, /RTW/);
  Object.assign(incident, { assistanceDecision: null, modId: "manv", modAttention: ["1 RTW"], modClinicTargets: 2 });
  assert.equal(queue().find(({ key }) => key === "module-clinic-case").label, "2 Klinikziele offen");
  assert.equal(queue().find(({ key }) => key === "module-case").detail, "1 RTW");
  incident.modClinicTargets = 0;
  assert.equal(queue().some(({ key }) => key === "module-clinic-case"), false);
});

test("accepting KTW plus NEF keeps the remaining NEF request open", () => {
  const patient = { required: ["RTW", "NEF"] };
  const incident = {
    id: "case", keyword: "RD 1", required: patient.required,
    patient: { patients: [patient] }, firstUnitOnSceneAtMinute: 0,
    assistanceDecision: { missing: ["RTW", "NEF"], reason: "Starke Schmerzen" }
  };
  let nefAssigned = false;
  const missing = () => patient.required.filter((type) => type !== "KTW" && !(type === "NEF" && nefAssigned));
  const { accept, openNeeds } = runInNewContext([
    ...["applyAssistanceAlternative", "replaceRequirementInIncident", "replaceRequirementForPatient", "replaceRequirement"]
      .map((name) => definition(read("app-render.js"), name)),
    definition(read("app-transport.js"), "openReportedAssistanceNeeds"),
    "({ accept: applyAssistanceAlternative, openNeeds: openReportedAssistanceNeeds })"
  ].join("\n"), {
    state: { incidents: [incident], minute: 1 }, Math: { random: () => 0 },
    missingVehicleTypesForDispatch: missing, missingExternalServices: () => [],
    aggregateRequiredVehicles: (patients) => patients[0].required,
    simMinuteNow: () => 1, resetTreatmentCapsAfterRequirementChange() {},
    logRadio() {}, rescheduleSceneTreatment() {}, renderAll() {}
  });

  accept(incident.id, "without-rtw");
  assert.deepEqual([...patient.required], ["KTW", "NEF"]);
  assert.deepEqual([...openNeeds(incident)], ["NEF"]);
  assert.equal(incident.assistanceRequested, true);
  assert.equal(incident.assistanceDecision.reason, "Starke Schmerzen");
  nefAssigned = true;
  assert.deepEqual([...openNeeds(incident)], []);
});

test("helicopters report Anflug when starting a response", () => {
  const incident = { id: "case", keyword: "RD 1 Trauma" };
  const aircraftTypes = ["RTH", "ITH"];
  const vehicles = [...aircraftTypes, "RTW"].map((type) => ({
    id: type, type, nextIncidentId: incident.id, dispatchSignal: true
  }));
  const messages = [];
  const start = runInNewContext(definition(read("app-transport.js"), "startResponse") + "\nstartResponse", {
    state: { vehicles, incidents: [incident], center: {} },
    isAirMedicalVehicle: (type) => aircraftTypes.includes(type),
    responseStartRadioMode: () => "5",
    triggerRadioStatus: (vehicle, code, message) => messages.push(message),
    cancelVehicleRoute: () => {}, driveVehicleTo: () => {}, renderAll: () => {},
    tna: { routeDoctor: () => false }
  });
  vehicles.forEach((vehicle) => start(vehicle.id));
  assert.deepEqual(messages, [
    "Status 3, Anflug RD 1 Trauma.",
    "Status 3, Anflug RD 1 Trauma.",
    "Status 3, Anfahrt RD 1 Trauma mit SoSi."
  ]);
});

test("surplus vehicles automatically report free after a delay and are kept if needed again", () => {
  const transport = read("app-transport.js");
  const ktw = { id: "ktw", status: 4, incidentId: "event", type: "KTW" };
  const incident = { id: "event", assigned: [ktw.id], firstUnitOnSceneAtMinute: 0, patient: { patients: [{}] } };
  const timers = [];
  const radio = [];
  let needed = false;
  const vm = runInNewContext(
    ["scheduleSurplusVehicleClearances", "vehicleIsSurplus", "isElrdVehicle", "requestVehicleClearance"]
      .map((name) => definition(transport, name)).join("\n") + "\nscheduleSurplusVehicleClearances",
    {
      state: { vehicles: [ktw] }, vehicleClearBlockReason: () => "", incidentRequiresElrd: () => false,
      patientsNeedVehicleType: () => needed, vehicleStillRequiredForAssignedPatient: () => false,
      canRemoveAssignedVehicle: () => false, renderAll: () => {}, markSurplusRequirementsResolved: () => {},
      randomRange: (low, high) => (low + high) / 2, simulationDelay: (minutes) => minutes,
      scheduleTimeout: (callback, delay) => { const timer = { callback, delay }; timers.push(timer); return timer; },
      cancelScheduledTimeout: () => {}, triggerRadioStatus: (...args) => radio.push(args)
    }
  );
  vm(incident);
  vm(incident);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].delay, 9);
  needed = true;
  timers[0].callback();
  assert.deepEqual(radio, []);
  needed = false;
  vm(incident);
  timers[1].callback();
  assert.equal(radio[0][0], ktw);
  assert.equal(radio[0][1], 5);
  assert.equal(radio[0][3].displayMinutes, 1);
});
test("assistance reasons use authored findings, runtime escalation and a resource-specific fallback", () => {
  const patient = { required: ["RTW", "NEF"], conditionReport: "Der Patient wird zunehmend kreislaufinstabil." };
  const incident = { patient: { patients: [patient] } };
  const vehicle = { type: "KTW" };
  const app = read("app-transport.js");
  const api = runInNewContext(
    ["assistanceRequestReason", "assistanceRadioText"].map((name) => definition(app, name)).join("\n")
      + "\n({ assistanceRequestReason, assistanceRadioText })",
    {
      patientMissingTypes: (entry) => entry.required,
      isDoctorRequirement: (type) => type === "NEF",
      ROAD_TRANSPORT_REQUIREMENT_TYPES: ["RTW", "KTW", "ITW"],
      tna: { reason: (item) => item.tnaFailure }
    }
  );
  assert.match(api.assistanceRequestReason(vehicle, incident, ["RTW", "NEF"]), /kreislaufinstabil/);
  incident.patient.assistanceReason = "Weitere Versorgung nach deutlicher Verschlechterung.";
  const authored = api.assistanceRequestReason(vehicle, incident, ["RTW"]);
  assert.equal(authored, "Weitere Versorgung nach deutlicher Verschlechterung");
  assert.equal(api.assistanceRadioText(["RTW"], authored, incident.patient.assistanceReason), "Nachforderung: RTW.");
  patient.acuity = "reanimation";
  incident.tnaFailure = "TNA-System am RTW ausgefallen";
  assert.match(api.assistanceRequestReason(vehicle, incident, ["NEF"]), /Reanimation läuft.*TNA-System/);
  patient.acuity = "stable";
  patient.conditionReport = "";
  incident.patient.assistanceReason = "";
  assert.match(api.assistanceRequestReason(vehicle, incident, ["RTW"]), /KTW .* nicht übernehmen/);
});

test("mod-owned incidents use the explicit dispatch requirements and assignments", () => {
  const source = read("app-transport.js");
  const api = runInNewContext(
    ["missingVehicleTypesForDispatch", "incidentRequiresElrd", "patientForVehicle"]
      .map((name) => definition(source, name)).join("\n")
      + "\n({ missingVehicleTypesForDispatch, incidentRequiresElrd, patientForVehicle })",
    { missingVehicleTypes: (incident) => incident.required }
  );
  const patients = [{ id: "one" }, { id: "two" }];
  const incident = { modId: "example", required: ["RTW"], patient: { patients } };

  assert.deepEqual(api.missingVehicleTypesForDispatch(incident), ["RTW"]);
  assert.equal(api.incidentRequiresElrd(incident), false);
  assert.equal(api.patientForVehicle({}, incident), null);
  assert.equal(api.patientForVehicle({ patientId: "two" }, incident), patients[1]);
  delete incident.modId;
  assert.equal(api.incidentRequiresElrd(incident), true);
  assert.equal(api.patientForVehicle({}, incident), patients[0]);
});

test("only RD 4, RD 5 and MANV allow UGRD in automatic disposition with the ABeK group defaults", () => {
  const app = read("app.js");
  const el = { incidentKeyword: { value: "" } };
  const state = { manvAvailable: true };
  const api = runInNewContext("const window = {};" + read("keywords.js") + "\nconst { rdKeywords } = window;\n"
    + ["automaticDispositionPolicy", "dispositionDefaults", "findDispositionKeyword", "dispositionKeywords",
      "keywordForCenter", "requiredVehiclesForCenter", "normalizeRequiredVehicles", "isManvOnlyVehicleType"]
      .map((name) => definition(app, name)).join("\n")
    + "\n({ automaticDispositionPolicy, dispositionDefaults, rdKeywords })", { el, state });
  const policyFor = (source, label, transportCount) => api.automaticDispositionPolicy(source, label, transportCount, true);
  const rd4 = api.rdKeywords.find(({ label }) => label.startsWith("RD 4 "));
  const rd5 = api.rdKeywords.find(({ label }) => label.startsWith("RD 5 "));
  assert.deepEqual([rd4, rd5].map(({ required }) => [required.filter((type) => type === "RTW").length,
    required.filter((type) => type === "NEF").length]), [[4, 1], [5, 3]]);
  assert.equal(policyFor(null, "RD 3").allowUgrd, false);
  assert.equal(policyFor({ keyword: rd4.label }, "").allowUgrd, false);
  assert.equal(policyFor(null, rd4.label).allowUgrd, true);
  assert.equal(policyFor(null, rd4.label).components.transport, undefined);
  assert.equal(policyFor(null, rd5.label).allowUgrd, true);
  assert.equal(policyFor(null, rd5.label).components.transport, 1);
  assert.equal(policyFor(null, rd5.label).components.sanel, 1);
  assert.deepEqual(Object.entries(api.automaticDispositionPolicy(null, rd5.label, undefined, false).components), [["transport", 1]]);
  const manv = ["10-15", "16-25", "26-50", "51-100", "ab 100"];
  assert.deepEqual(manv.map((tier) => {
    const { transport, treatment } = policyFor(null, `RD MANV ${tier}`).components;
    return [transport, treatment];
  }), [[1, 0], [2, 1], [5, 2], [10, 3], [18, 3]]);
  assert.equal(policyFor(null, "RD MANV 26-50", 0).components.transport, 0);
  assert.deepEqual(Object.entries(api.automaticDispositionPolicy(null, "RD MANV 26-50", undefined, false).components), [["transport", 5]]);
  const school = { modId: "manv", keyword: "MANV-Schulübung", required: ["RTW", "RTW", "NEF", "NEF"],
    requiredServices: ["POL"], modScenario: { data: { count: 40, segTransport: 5, segTreatmentCount: 1, ug: false } } };
  assert.equal(api.dispositionDefaults(school), null);
  assert.equal(policyFor(school, "", 9).allowUgrd, false);
  const policy = policyFor(school, school.keyword, 9);
  assert.deepEqual([policy.components.transport, policy.components.treatment, policy.components.sanel], [5, 1, 0]);
  el.incidentKeyword.value = school.keyword;
  assert.equal(api.dispositionDefaults(school).required.join(), "RTW,RTW,NEF,NEF");
  el.incidentKeyword.value = rd5.label;
  assert.equal(api.dispositionDefaults(school).required.join(), rd5.required.join());
  assert.ok(api.dispositionDefaults(school).requiredServices.includes("POL"));
  assert.equal(policyFor(school, rd5.label, 9).components.transport, 1);
  assert.equal(policyFor(school, rd5.label, 9).components.sanel, 1);
  el.incidentKeyword.value = "RD MANV 26-50";
  assert.equal(api.dispositionDefaults(school).required.filter((type) => type === "RTW").length, 25);
});

test("without MANV, only ordinary UGRD vehicles and both SEG transport KTW remain available", () => {
  const state = { manvAvailable: false };
  const app = read("app.js");
  const api = runInNewContext(read("map-client.js") + "\n" +
    ["isManvOnlyVehicleType", "supportGroupsWithoutManv", "requiredVehiclesForCenter", "normalizeRequiredVehicles"]
      .map((name) => definition(app, name)).join("\n")
    + "\n({ supportGroupsWithoutManv, supportGroupUnits, requiredVehiclesForCenter })", { state });
  const groups = [
    { id: "transport", kind: "transport", units: [{ type: "KTW", name: "KTW 1" }, { type: "KTW", name: "KTW 2" }] },
    { id: "treatment", kind: "treatment" },
    { id: "sanel", kind: "sanel" },
    { id: "mixed", units: [{ type: "RTW" }, { type: "lna" }, { type: "GW-SAN" }] },
    { id: "leadership", units: [{ type: "ORGL" }] }
  ];
  const [transportGroup, mixedGroup] = api.supportGroupsWithoutManv(groups);
  assert.deepEqual(Array.from(api.supportGroupsWithoutManv(groups), ({ id }) => id), ["transport", "mixed"]);
  assert.equal(transportGroup, groups[0]);
  assert.deepEqual(Array.from(api.supportGroupUnits(transportGroup), ({ type }) => type), ["KTW", "KTW"]);
  assert.equal(mixedGroup.units.map(({ type }) => type).join(), "RTW");
  assert.equal(groups[3].units.length, 3);
  const required = ["RTW", "ELRD", "OrgL", "LNA", "UG-SANEL", "GW-SAN"];
  assert.equal(api.requiredVehiclesForCenter(required).join(), "RTW,ELRD");
  state.manvAvailable = true;
  assert.equal(api.requiredVehiclesForCenter(required).join(), "RTW,ELRD,ORGL,LNA,UG-SANEL,GW-SAN");
});

test("automatic vehicle selection compares free foreign vehicles and excludes UGRD outside major incidents", () => {
  const state = { vehicles: [
    { id: "component-unit", type: "RTW", status: 1, supportGroupId: "seg", distance: .1 },
    { id: "ugrd", type: "RTW", status: 2, ugrdAvailabilityProbability: .8, distance: .2 },
    { id: "foreign-unavailable", type: "RTW", foreign: true, status: 6, distance: .3 },
    { id: "foreign-free", type: "RTW", foreign: true, status: 2, distance: .4 },
    { id: "local", type: "RTW", status: 2, distance: .5 }
  ] };
  const nearest = runInNewContext(["automaticDispositionVehicle", "foreignVehicleAvailableForDisposition", "nearestFreeVehicleOfTypes"]
    .map((name) => definition(read("app-render.js"), name)).join("\n") + "\nnearestFreeVehicleOfTypes", {
    state, isAlarmable: (vehicle) => [1, 2].includes(vehicle.status) && !vehicle.nextIncidentId,
    distanceToCall: (vehicle) => vehicle.distance
  });
  assert.equal(nearest({}, ["RTW"], new Set()).id, "foreign-free");
  assert.equal(nearest({}, ["RTW"], new Set(), { allowUgrd: true }).id, "ugrd");
  state.vehicles.find((vehicle) => vehicle.id === "foreign-free").nextIncidentId = "assigned";
  assert.equal(nearest({}, ["RTW"], new Set()).id, "local");
});

test("a regular transport proposal skips vehicles already en route to another incident", () => {
  const state = { vehicles: [
    { id: "en-route", type: "KTW", status: 3, incidentId: "existing-ktp", routeMeta: { signal: false }, distance: .1 },
    { id: "at-station", type: "KTW", status: 2, distance: .8 },
    { id: "fallback", type: "RTW", status: 1, distance: 1 }
  ] };
  const app = read("app.js");
  const transport = read("app-transport.js");
  const render = read("app-render.js");
  const { suggest, quickSelect } = runInNewContext([
    ...["nearestDispositionVehicle", "nearestFreeOrRedispatchVehicleOfType", "nearestRedispatchableStatus3VehicleOfType"]
      .map((name) => definition(app, name)),
    ...["nearestFreeVehicleOfType", "nearestFreeVehicleOfTypes", "automaticDispositionVehicle", "foreignVehicleAvailableForDisposition"]
      .map((name) => definition(render, name)),
    definition(transport, "vehicleTurnoutLocked"), definition(transport, "isAlarmable"), definition(transport, "vehicleCanBeRedispatchedBeforeResponse"),
    "({ suggest: nearestDispositionVehicle, quickSelect: nearestFreeVehicleOfTypes })"
  ].join("\n"), {
    state, isDoctorVehicle: () => false, distanceToCall: (vehicle) => vehicle.distance
  });
  const denied = new Set();
  const transportOptions = { allowStatus3WithoutSignal: false };
  assert.equal(suggest({}, "KTW", denied, transportOptions).id, "at-station");
  assert.equal(quickSelect({}, ["KTW"], denied, transportOptions).id, "at-station");
  state.vehicles[1].status = 6;
  assert.equal(quickSelect({}, ["KTW"], denied, transportOptions), undefined);
  assert.equal(suggest({}, "KTW", denied, transportOptions).id, "fallback");
  state.vehicles[2].status = 6;
  assert.equal(suggest({}, "KTW", denied, transportOptions), null);
  assert.equal(suggest({}, "KTW", denied, { allowStatus3WithoutSignal: true }).id, "en-route");
});
