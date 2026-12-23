import "~/styles/index.css";
import L from "leaflet";
import { addProtocol } from "maplibre-gl";
import { ThemeProvider, useThemeMode } from "flowbite-react";
import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Pane, useMap } from "react-leaflet";
import { type AirportMapLayer, AirportLocationMap } from "~/features/airport/components/Overview/AirportLocationMap";
import { AirportGround } from "~/features/flight/components/Map/Element/AirportGround";
import { AirportBuildings } from "~/features/flight/components/Map/Element/AirportBuildings";
import { AreaNames } from "~/features/flight/components/Map/Element/AreaNames";
import { DeicingPads } from "~/features/flight/components/Map/Element/DeicingPads";
import { GateNames } from "~/features/flight/components/Map/Element/GateNames";
import { GateMarkers } from "~/features/flight/components/Map/Element/GateMarkers";
import { ParkingPositionMarkers } from "~/features/flight/components/Map/Element/ParkingPositionMarkers";
import { JetBridges } from "~/features/flight/components/Map/Element/JetBridges";
import { HoldingPointLines } from "~/features/flight/components/Map/Element/HoldingPointLines";
import { StandLines } from "~/features/flight/components/Map/Element/StandLines";
import { TerminalNames } from "~/features/flight/components/Map/Element/TerminalNames";
import { ConstructionSites } from "~/features/flight/components/Map/Element/ConstructionSites";
import { DisusedTaxiways } from "~/features/flight/components/Map/Element/DisusedTaxiways";
import { NavaidMarkers } from "~/features/flight/components/Map/Element/NavaidMarkers";
import { OnewayArrows } from "~/features/flight/components/Map/Element/OnewayArrows";
import { Stopways } from "~/features/flight/components/Map/Element/Stopways";
import { AirportFarLabel } from "~/features/flight/components/Map/Element/AirportFarLabel";
import { AirportZoomStages } from "~/features/flight/components/Map/Element/AirportZoomStages";
import { IlsApproach } from "~/features/flight/components/Map/Element/IlsApproach";
import { ilsFeather } from "~/features/runway/model/calculation/ilsFeather.calculation";
import { runwayCourse } from "~/features/runway/model/mapper/runwayCourse.mapper";
import type { RunwayThreshold } from "~/features/runway/model/runwayMarkings.model";
import { WindsockMarkers } from "~/features/flight/components/Map/Element/WindsockMarkers";
import { StandNames } from "~/features/flight/components/Map/Element/StandNames";
import { TaxiwayLines } from "~/features/flight/components/Map/Element/TaxiwayLines";
import { ApproachLights } from "~/features/flight/components/Map/Element/ApproachLights";
import { PapiLights } from "~/features/flight/components/Map/Element/PapiLights";
import type { ReservedName, StandName } from "~/features/taxiway/model/calculation/standNames.calculation";
import type { HoldingPoint, Taxiway } from "~/features/taxiway/model/taxiway.model";
import { restyleTaxiways } from "~/shared/lib/leafletVectorBasemap";
import theme from "~/styles/theme";
import { AIRPORTS, type AirportChart, type AirportCode, loadChart, warsaw } from "./airports";

const loadJson = (file: string): Promise<Record<string, string>> => fetch(file).then((response) => response.json());
const tileFiles: Record<string, Promise<Record<string, string>>> = {};
const tilesFrom = (file: string) => (tileFiles[file] ??= loadJson(file));
const glyphs = loadJson("./glyphs.json");
const bytes = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

const TILE_FILES: Record<AirportCode, [string, string]> = {
  EPWA: ["tiles", "far-epwa"],
  EDDF: ["tiles-eddf", "far-eddf"],
  VHHH: ["tiles-vhhh", "far-vhhh"],
};
let shownAirport: AirportCode = "EPWA";

addProtocol("epwa", async ({ url }) => {
  const [kind, ...rest] = url.replace("epwa://", "").split("/");
  if (kind === "glyph") {
    const glyph = (await glyphs)[rest[rest.length - 1]];
    return { data: glyph ? bytes(glyph).buffer : new ArrayBuffer(0) };
  }
  const [near, far] = TILE_FILES[shownAirport];
  const key = rest.join("/");
  const tile = (await tilesFrom(`./${near}.json`))[key] ?? (Number(rest[0]) <= FAR_TILES_TO_ZOOM ? (await tilesFrom(`./${far}.json`))[key] : undefined);
  if (!tile) return { data: new ArrayBuffer(0) };
  const stream = new Blob([bytes(tile)]).stream().pipeThrough(new DecompressionStream("gzip"));
  return { data: await new Response(stream).arrayBuffer() };
});

const FAR_TILES_TO_ZOOM = 12;
const MIN_ZOOM = 8;
const NO_NAMES: StandName[] = [];
const NO_TAXIWAYS: Taxiway[] = [];
const NO_RESERVED_NAMES: ReservedName[] = [];
L.Renderer.mergeOptions({ padding: 0.5 });
const NO_HOLDING_POINTS: HoldingPoint[] = [];

const LAYERS: AirportMapLayer[] = ["shape", "terminals", "runways"];

type Mode = "today" | "basemap" | "layer";

const MODES: { key: Mode; label: string; note: string }[] = [
  {
    key: "today",
    label: "Today",
    note: "The map as the app draws it now. The basemap already paints taxiways from zoom 14, in grey on grey and without their letters.",
  },
  {
    key: "basemap",
    label: "Restyled basemap",
    note: "Same tiles, new style: darker taxiways, and the letters the tiles already carry. No download, no API, every airport at once.",
  },
  {
    key: "layer",
    label: "Own layer",
    note: "Taxiways, stands, stop bars and lights downloaded from OpenStreetMap, drawn as a new layer in the app's airport map. Click a letter to pick that taxiway out.",
  },
];

function byName(names: StandName[]): StandName[] {
  return [...names].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
}

type CameraProps = {
  chart: AirportChart;
  landing: RunwayThreshold | null;
  selectedRef: string | null;
  found: StandName | null;
};

function Camera({ chart, landing, selectedRef, found }: CameraProps) {
  const map = useMap();
  useEffect(() => {
    map.setMinZoom(MIN_ZOOM);
  }, [map]);
  useEffect(() => {
    if (landing === null) return;
    const { shaded, open } = ilsFeather(landing);
    const frame = requestAnimationFrame(() =>
      map.fitBounds(L.latLngBounds([...shaded, ...open, ...chart.outline]), { padding: [40, 40], animate: false }),
    );
    return () => cancelAnimationFrame(frame);
  }, [map, chart, landing]);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      map.setView(chart.center, map.getSize().x < 600 ? chart.zoom - 1 : chart.zoom, { animate: false }),
    );
    return () => cancelAnimationFrame(frame);
  }, [map, chart]);
  useEffect(() => {
    if (selectedRef === null) return;
    const points = chart.taxiways.filter(({ ref }) => ref === selectedRef).flatMap(({ path }) => path);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = requestAnimationFrame(() =>
      map.fitBounds(L.latLngBounds(points), { padding: [90, 90], maxZoom: 16, animate: !reduced }),
    );
    return () => cancelAnimationFrame(frame);
  }, [map, chart, selectedRef]);
  useEffect(() => {
    if (found === null) return;
    const frame = requestAnimationFrame(() => map.setView(found.position, 17, { animate: false }));
    return () => cancelAnimationFrame(frame);
  }, [map, found]);
  return null;
}

type ToggleProps = {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

function Toggle({ id, label, checked, disabled = false, onChange }: ToggleProps) {
  return (
    <label
      htmlFor={id}
      className={`flex min-h-11 items-center gap-2 text-sm font-medium ${disabled ? "opacity-40" : "cursor-pointer"}`}
    >
      <input
        id={id}
        type="checkbox"
        className="size-4 accent-indigo-600"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

function ViewerTheme() {
  const { setMode } = useThemeMode();
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const chosen = document.documentElement.dataset.theme;
      const next = chosen === "dark" || chosen === "light" ? chosen : media.matches ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      document.documentElement.style.colorScheme = next;
      setMode(next);
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    media.addEventListener("change", apply);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", apply);
    };
  }, [setMode]);
  return null;
}

function Page() {
  const [requested, setRequested] = useState<AirportCode>("EPWA");
  const [chart, setChart] = useState<AirportChart>(warsaw);
  const [found, setFound] = useState<StandName | null>(null);
  const [mode, setMode] = useState<Mode>("layer");
  const [buildingsShown, setBuildingsShown] = useState(true);
  const [deicingShown, setDeicingShown] = useState(true);
  const [approachShown, setApproachShown] = useState(true);
  const [bridgesShown, setBridgesShown] = useState(true);
  const [stopwaysShown, setStopwaysShown] = useState(true);
  const [onewayShown, setOnewayShown] = useState(true);
  const [limitsShown, setLimitsShown] = useState(true);
  const [disusedShown, setDisusedShown] = useState(true);
  const [navaidsShown, setNavaidsShown] = useState(true);
  const [constructionShown, setConstructionShown] = useState(true);
  const [names, setNames] = useState(true);
  const [smooth, setSmooth] = useState(true);
  const [holds, setHolds] = useState(true);
  const [gatesShown, setGatesShown] = useState(true);
  const [windsocksShown, setWindsocksShown] = useState(true);
  const [papisShown, setPapisShown] = useState(true);
  const [apronsShown, setApronsShown] = useState(true);
  const [standsShown, setStandsShown] = useState(true);
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [landingRunway, setLandingRunway] = useState<string | null>(null);
  const landing = useMemo(
    () => chart.ilsThresholds.find(({ designator }) => designator === landingRunway) ?? null,
    [chart, landingRunway],
  );
  const landingEnd = chart.runways.find(({ designator }) => designator === landingRunway);
  const clearFound = () => {
    setLandingRunway(null);
    setSelectedRef(null);
    setFound(null);
  };
  const reserved = useMemo(
    () => [
      ...(deicingShown ? chart.deicingPads.map(({ name, center }) => ({ name, position: center })) : []),
      ...chart.terminalNames.map(({ name, positions }) => ({ name, position: positions[0] })),
    ],
    [chart, deicingShown],
  );
  useEffect(() => {
    let isCurrent = true;
    loadChart(requested).then((loaded) => {
      if (!isCurrent) return;
      shownAirport = requested;
      setChart(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [requested]);
  const findableStands = useMemo(() => byName(chart.smoothedStandNames), [chart]);
  const findableGates = useMemo(() => byName(chart.gateNames), [chart]);
  const isLayer = mode === "layer";
  const drawnStandLines = smooth ? chart.smoothedStandLines : chart.standLines;
  const active = MODES.find(({ key }) => key === mode) ?? MODES[0];

  useEffect(() => restyleTaxiways(mode === "basemap"), [mode]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{chart.airport.name} taxiways from OpenStreetMap</h1>
      <p className="mt-1 max-w-[70ch] text-base">
        Drawn in the app's own airport map, on production's terminals, stands and gates. {chart.corrections}
      </p>

      <fieldset className="mt-4 flex flex-wrap gap-2">
        <legend className="sr-only">Airport</legend>
        {AIRPORTS.map(({ code: option, label }) => (
          <button
            key={option}
            id={`airport-${option}`}
            type="button"
            aria-pressed={requested === option}
            onPointerEnter={() => loadChart(option)}
            onClick={() => {
              clearFound();
              setRequested(option);
            }}
            className={`min-h-11 cursor-pointer rounded-lg border px-4 text-sm font-semibold ${
              requested === option
                ? "border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300"
                : "border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-300"
            }`}
          >
            {label}
          </button>
        ))}
      </fieldset>

      <fieldset className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-gray-200 p-1 dark:bg-gray-800">
        <legend className="sr-only">How taxiways are drawn</legend>
        {MODES.map(({ key, label }) => (
          <button
            key={key}
            id={`mode-${key}`}
            type="button"
            aria-pressed={mode === key}
            onClick={() => setMode(key)}
            className={`min-h-11 cursor-pointer rounded-md px-2 text-sm font-semibold ${
              mode === key
                ? "bg-white text-indigo-700 shadow-sm dark:bg-gray-950 dark:text-indigo-300"
                : "text-gray-600 dark:text-gray-300"
            }`}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <p className="mt-2 min-h-12 max-w-[80ch] text-sm" aria-live="polite">
        {active.note}
      </p>

      <div className="flex flex-wrap items-center gap-x-5">
        <Toggle id="names" label="Names" checked={names} disabled={!isLayer} onChange={setNames} />
        <Toggle id="smooth" label="Smooth curves" checked={smooth} disabled={!isLayer} onChange={setSmooth} />
        <Toggle id="holds" label="Stop bars" checked={holds} disabled={!isLayer} onChange={setHolds} />
        <Toggle id="papis" label="PAPI" checked={papisShown} disabled={!isLayer} onChange={setPapisShown} />
        <Toggle
          id="approach"
          label={chart.approachLights.length === 0 ? "Approach lights (none mapped)" : "Approach lights"}
          checked={approachShown && chart.approachLights.length > 0}
          disabled={!isLayer || chart.approachLights.length === 0}
          onChange={setApproachShown}
        />
        <Toggle id="windsocks" label="Windsock" checked={windsocksShown} disabled={!isLayer} onChange={setWindsocksShown} />
        <Toggle id="aprons" label="Aprons" checked={apronsShown} disabled={!isLayer} onChange={setApronsShown} />
        <Toggle id="buildings" label="Buildings" checked={buildingsShown} disabled={!isLayer} onChange={setBuildingsShown} />
        <Toggle
          id="deicing"
          label={chart.deicingPads.length === 0 ? "De-icing pads (none mapped)" : "De-icing pads"}
          checked={deicingShown && chart.deicingPads.length > 0}
          disabled={!isLayer || chart.deicingPads.length === 0}
          onChange={setDeicingShown}
        />
        <Toggle
          id="bridges"
          label={chart.jetBridges.length === 0 ? "Jet bridges (none mapped)" : "Jet bridges"}
          checked={bridgesShown && chart.jetBridges.length > 0}
          disabled={!isLayer || chart.jetBridges.length === 0}
          onChange={setBridgesShown}
        />
        <Toggle
          id="stopways"
          label={chart.stopways.length > 0 ? "Stopways" : "Stopways (none mapped)"}
          checked={stopwaysShown && chart.stopways.length > 0}
          disabled={!isLayer || chart.stopways.length === 0}
          onChange={setStopwaysShown}
        />
        <Toggle
          id="oneway"
          label={chart.onewayTaxiways.length > 0 ? "One-way" : "One-way (none mapped)"}
          checked={onewayShown && chart.onewayTaxiways.length > 0}
          disabled={!isLayer || chart.onewayTaxiways.length === 0}
          onChange={setOnewayShown}
        />
        <Toggle
          id="limits"
          label={chart.hasLimits ? "Wingspan limits" : "Wingspan limits (none mapped)"}
          checked={limitsShown && chart.hasLimits}
          disabled={!isLayer || !chart.hasLimits}
          onChange={setLimitsShown}
        />
        <Toggle
          id="disused"
          label={chart.disusedTaxiways.length > 0 ? "Disused taxiways" : "Disused taxiways (none mapped)"}
          checked={disusedShown && chart.disusedTaxiways.length > 0}
          disabled={!isLayer || chart.disusedTaxiways.length === 0}
          onChange={setDisusedShown}
        />
        <Toggle
          id="construction"
          label={chart.construction.length > 0 ? "Under construction" : "Under construction (none mapped)"}
          checked={constructionShown && chart.construction.length > 0}
          disabled={!isLayer || chart.construction.length === 0}
          onChange={setConstructionShown}
        />
        <Toggle id="navaids" label="ILS and VOR" checked={navaidsShown} disabled={!isLayer} onChange={setNavaidsShown} />
        <Toggle id="stands" label="Stands" checked={standsShown} onChange={setStandsShown} />
        <Toggle id="gates" label="Gates" checked={gatesShown} onChange={setGatesShown} />
        <label htmlFor="find" className="flex min-h-11 items-center gap-2 text-sm font-medium">
          Find
          <select
            id="find"
            className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 text-base dark:border-gray-600 dark:bg-gray-800"
            value={found?.id ?? selectedRef ?? ""}
            onChange={(event) => {
              setMode("layer");
              const { value } = event.target;
              const stand = findableStands.find(({ id }) => id === value);
              const gate = findableGates.find(({ id }) => id === value);
              const beacon = chart.beacons.find(({ id }) => id === value);
              if (beacon !== undefined) setNavaidsShown(true);
              if (stand !== undefined) setStandsShown(true);
              if (gate !== undefined) setGatesShown(true);
              setFound(stand ?? gate ?? beacon ?? null);
              setSelectedRef(value === "" || stand !== undefined || gate !== undefined || beacon !== undefined ? null : value);
            }}
          >
            <option value="">None</option>
            <optgroup label="Taxiways">
              {chart.refs.map((ref) => (
                <option key={ref}>{ref}</option>
              ))}
            </optgroup>
            <optgroup label="VOR">
              {chart.beacons.map(({ id, name }) => (
                <option key={id} value={id}>{`VOR ${name}`}</option>
              ))}
            </optgroup>
            <optgroup label="Stands">
              {findableStands.map(({ id, name }) => (
                <option key={id} value={id}>{`Stand ${name}`}</option>
              ))}
            </optgroup>
            <optgroup label="Gates">
              {findableGates.map(({ id, name }) => (
                <option key={id} value={id}>{`Gate ${name}`}</option>
              ))}
            </optgroup>
          </select>
        </label>
      </div>

      <label className="mt-3 inline-flex items-center gap-2 text-sm font-medium">
        Landing runway
        <select
          id="landing"
          value={landingRunway ?? ""}
          disabled={!isLayer}
          onChange={({ target }) => setLandingRunway(target.value === "" ? null : target.value)}
          className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 text-base disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800"
        >
          <option value="">None</option>
          {chart.ilsThresholds.map(({ id, designator }) => (
            <option key={id}>{designator}</option>
          ))}
        </select>
      </label>

      <div className={`${isLayer ? "airport-chart " : ""}mt-2 h-[64vh] min-h-96 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700`}>
        <AirportLocationMap
          airport={chart.airport}
          runways={chart.runways}
          drawnRunways={isLayer ? chart.runways : chart.productionRunways}
          terminals={chart.terminals}
          drawnTerminals={isLayer ? chart.drawnTerminals : chart.terminals}
          showTerminalNames={!isLayer}
          parkingPositions={chart.stands}
          gates={chart.gates}
          visibleLayers={LAYERS}
        >
          <Camera chart={chart} landing={landing} selectedRef={selectedRef} found={found} />
          {isLayer && (
            <TaxiwayLines
              key={smooth ? "smooth" : "raw"}
              ground={
                <>
                  <AirportGround
                    outline={chart.outline}
                    pavement={chart.pavement}
                    runways={chart.runways}
                    aprons={apronsShown ? chart.aprons : []}
                  />
                  <DisusedTaxiways taxiways={disusedShown ? chart.disusedTaxiways : NO_TAXIWAYS} />
                </>
              }
              taxiways={smooth ? chart.smoothedTaxiways : chart.taxiways}
              pavement={smooth ? chart.pavement : null}
              holdingPoints={holds ? chart.holdingPoints : NO_HOLDING_POINTS}
              runways={chart.runwayStrips}
              reserved={reserved}
              showNames={names}
              showLimits={limitsShown}
              selectedRef={selectedRef}
              onSelect={(ref) => {
                setFound(null);
                setSelectedRef((current) => (current === ref ? null : ref));
              }}
            />
          )}
          {isLayer && standsShown && <StandLines lines={drawnStandLines} />}
          {isLayer && bridgesShown && chart.jetBridges.length > 0 && <JetBridges bridges={chart.jetBridges} />}
          {isLayer && <TerminalNames names={chart.terminalNames} gates={gatesShown ? chart.gateNames : NO_NAMES} stands={standsShown ? (smooth ? chart.smoothedStandNames : chart.standNames) : NO_NAMES} />}
          {isLayer && <AirportZoomStages />}
          {isLayer && <AirportFarLabel airport={chart.airport} isAbove={landing !== null && Math.cos((landing.outbound * Math.PI) / 180) < 0} />}
          {isLayer && landing !== null && landingEnd !== undefined && (
            <IlsApproach
              threshold={landing}
              course={runwayCourse(landingEnd)}
              localizer={chart.navaids.find(({ kind, runway }) => kind === "localizer" && runway === landingRunway) ?? null}
            />
          )}
          {isLayer && constructionShown && <ConstructionSites sites={chart.construction} />}
          {isLayer && stopwaysShown && <Stopways stopways={chart.stopways} />}
          {isLayer && onewayShown && (
            <OnewayArrows taxiways={chart.onewayTaxiways} holdingPoints={chart.holdingPoints} runways={chart.runwayStrips} />
          )}
          {isLayer && navaidsShown && <NavaidMarkers navaids={chart.navaids} />}
          {isLayer && windsocksShown && <WindsockMarkers windsocks={chart.windsocks} />}
          {isLayer && deicingShown && <DeicingPads pads={chart.deicingPads} />}
          {isLayer && approachShown && <ApproachLights lights={chart.approachLights} />}
          {isLayer && papisShown && <PapiLights papis={chart.papis} />}
          {isLayer && holds && <HoldingPointLines holdingPoints={chart.holdingPoints} />}
          {isLayer && buildingsShown && <AirportBuildings buildings={chart.buildings} towers={chart.towers} />}
          <Pane name="test-aprons" style={{ zIndex: 401 }}>
            {isLayer && apronsShown && <AreaNames names={chart.apronNames} className="map-apron-name" fromZoom={16} />}
          </Pane>
          <Pane name="test-stands" style={{ zIndex: 402 }}>
            {standsShown && isLayer && <StandNames names={smooth ? chart.smoothedStandNames : chart.standNames} gates={gatesShown ? chart.gateNames : NO_NAMES}
                aprons={apronsShown ? chart.reservedApronNames : NO_RESERVED_NAMES} terminals={chart.terminalNames} activeId={found?.id ?? null} />}
            {standsShown && !isLayer && <ParkingPositionMarkers parkingPositions={chart.stands} />}
            {gatesShown && isLayer && <GateNames names={chart.gateNames} activeId={found?.id ?? null} />}
            {gatesShown && !isLayer && <GateMarkers gates={chart.gates} />}
          </Pane>
        </AirportLocationMap>
      </div>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, tiles
        by VersaTiles. Downloaded 22 and 23 December 2026. The map behind covers only the area around the airport.
      </p>

      <section className="mt-8 grid gap-x-10 gap-y-6 border-t border-gray-200 pt-6 sm:grid-cols-3 dark:border-gray-700">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{chart.refs.length} named taxiways</h2>
          <p className="mt-1 text-base">
            They cover {chart.namedKilometers} of {chart.totalKilometers} km. The other {chart.unnamedPieces} pieces have no letter and are drawn narrower here.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Widths assumed, bends rounded</h2>
          <p className="mt-1 text-base">
            Width is almost never given in OpenStreetMap. Lettered taxiways are drawn 23 m wide and connectors 15 m. Inside corners get an assumed 18 m radius.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{chart.holdingPoints.length} holding points</h2>
          <p className="mt-1 text-base">
            Two yellow lines hold short of a runway, or all four painted lines close up. Single dashed lines are intermediate. They and the aprons are not in the basemap
            tiles, so only the own layer can show them.
          </p>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <ThemeProvider theme={theme()}>
    <ViewerTheme />
    <Page />
  </ThemeProvider>,
);
