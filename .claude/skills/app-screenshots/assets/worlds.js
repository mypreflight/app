// The world behind an update slide: a background drawn from what the update delivered.
// Every function takes what the local API answers (SKILL.md, "Draw its world") and returns
// one layer. A slide's `world` returns its layers, bottom first; slides.html stacks them.
// A layer of class "detail" fades under the headline and the copy column (slides.html, .world).

window.worlds = (() => {
  const WIDTH = 1920;
  const HEIGHT = 1080;
  const CLOUD = `<circle cx="14" cy="16" r="8"/><circle cx="26" cy="10" r="10"/><circle cx="40" cy="14" r="8"/><circle cx="50" cy="18" r="6"/><rect x="6" y="16" width="50" height="10" rx="5"/>`;
  const PLANE = `<path d="M2 11C2 9.5 3.5 8.5 6 8.5H50C55 8.5 59 10 60 11.5C59 13 55 14 50 14H8C4.5 14 2 12.8 2 11Z"/><path d="M4 9 1 1H6L14 8.5Z"/><path d="M3 10.5 0 12H9Z"/><path d="M28 12H38L30 20H25Z"/><rect x="29" y="14.5" width="8" height="3.5" rx="1.75"/>`;
  const RADIANS = Math.PI / 180;

  const round = (value) => Math.round(value * 10) / 10;

  function layer(content, className = "") {
    return `<div class="${className}"><svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${content}</svg></div>`;
  }

  // The same key draws the same clouds and streaks, so a slide renders the same way twice.
  function seeded(key) {
    let state = 2166136261;
    for (const character of String(key)) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
    return () => {
      state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
      state ^= state >>> 13;
      return (state >>> 0) / 4294967296;
    };
  }

  const toPath = (points) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}`;

  // The app's sky phases (app/shared/lib/skyPhase.ts): the local hour at the airport.
  function phaseAt(timezone, at) {
    if (!timezone || !at) throw new Error("worlds.sky needs a phase, or an airport's timezone and the slide's clock");
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "numeric", hourCycle: "h23" }).format(new Date(at)),
    );
    if (hour >= 5 && hour < 8) return "dawn";
    if (hour >= 8 && hour < 17) return "day";
    if (hour >= 17 && hour < 21) return "dusk";
    return "night";
  }

  // The app's sky band, over the whole slide: its colours for the phase, its clouds and its plane.
  function sky({ phase, timezone, at, plane = { x: 1300, y: 92 } } = {}) {
    const resolved = phase ?? phaseAt(timezone, at);
    const random = seeded(`sky-${resolved}`);
    const cloud = (x, y, scale, className) =>
      `<g class="${className}" transform="translate(${round(x)} ${round(y)}) scale(${scale.toFixed(2)})">${CLOUD}</g>`;
    const far = Array.from({ length: 10 }, (_, index) =>
      cloud(index * 200 - 40 + random() * 120, 360 + random() * 380, 1.3 + random() * 0.9, "w-cloud-far"),
    );
    // The low clouds end above the footer's line of text.
    const near = Array.from({ length: 6 }, (_, index) =>
      cloud(index * 360 - 80 + random() * 160, 740 + random() * 100, 2.6 + random() * 0.8, "w-cloud-near"),
    );
    const stars =
      resolved === "night"
        ? Array.from(
            { length: 90 },
            () =>
              `<circle class="w-star" cx="${round(random() * WIDTH)}" cy="${round(random() * 720)}" r="${round(0.8 + random() * 1.3)}"/>`,
          )
        : [];
    const aircraft = plane
      ? `<g class="w-plane" transform="translate(${plane.x} ${plane.y}) rotate(-8) scale(2)">${PLANE}</g>`
      : "";
    // The clouds fade under the words like a detail layer, but leave the stage captions without a plate.
    return `<div class="w-sky" data-sky="${resolved}"><svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${stars.join("")}${aircraft}</svg></div>${layer(`${far.join("")}${near.join("")}`, "w-clouds")}`;
  }

  // The designator at the other end of a runway: 04L for 22R, 36 for 18.
  function reciprocal(designator) {
    const number = Number.parseInt(designator, 10);
    const side = designator.replace(/^\d+/, "");
    return `${String(((number + 17) % 36) + 1).padStart(2, "0")}${{ L: "R", R: "L" }[side] ?? side}`;
  }

  // Where a runway without its other end in the data ends: from its threshold along its heading.
  function runwayEnd({ coordinates: { latitude, longitude }, trueHeading, length }) {
    const heading = trueHeading * RADIANS;
    return {
      latitude: latitude + (length * Math.cos(heading)) / 110570,
      longitude: longitude + (length * Math.sin(heading)) / (111320 * Math.cos(latitude * RADIANS)),
    };
  }

  // A grid line's position in degrees and minutes, as charts print it: 42°21′N, 071°00.5′W.
  function minutes(value, positive, negative, width) {
    const total = Math.round(Math.abs(value) * 120) / 2;
    const degrees = Math.floor(total / 60);
    const rest = total - degrees * 60;
    const text = Number.isInteger(rest) ? String(rest).padStart(2, "0") : rest.toFixed(1).padStart(4, "0");
    return `${String(degrees).padStart(width, "0")}°${text}′${value >= 0 ? positive : negative}`;
  }

  // An airport chart: the airport's outline (GET airport/:id, `shape`), every runway from its
  // threshold to the threshold at its other end (GET airport/:id/runway), and the runways an ATIS
  // puts in use (a weather report's `arrivalRunways` and `departureRunways`, ids or designators).
  // The thresholds are drawn as they are, because a runway's heading and length don't always
  // agree with them.
  function airport({
    airport,
    runways = [],
    arrival = [],
    departure = [],
    box = { x: 640, y: 160, w: 1360, h: 960 },
    zoom = 1,
    grid = true,
  }) {
    const outline = airport.shape?.length ? airport.shape : [airport.location];
    const latitude = airport.location.latitude;
    const kmX = 111.32 * Math.cos(latitude * RADIANS);
    const kmY = 110.57;
    const toKm = (point) => [point.longitude * kmX, -point.latitude * kmY];
    const strips = runways.map((runway) => ({
      runway,
      from: runway.coordinates,
      to: runways.find((other) => other.designator === reciprocal(runway.designator))?.coordinates ?? runwayEnd(runway),
    }));
    const extent = [...outline, ...strips.flatMap(({ from, to }) => [from, to])].map(toKm);
    const xs = extent.map(([x]) => x);
    const ys = extent.map(([, y]) => y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min(box.w / Math.max(maxX - minX, 0.5), box.h / Math.max(maxY - minY, 0.5)) * zoom;
    const project = (point) => {
      const [x, y] = toKm(point);
      return [box.x + box.w / 2 + (x - (minX + maxX) / 2) * scale, box.y + box.h / 2 + (y - (minY + maxY) / 2) * scale];
    };
    const unproject = ([x, y]) => ({
      longitude: ((x - box.x - box.w / 2) / scale + (minX + maxX) / 2) / kmX,
      latitude: -((y - box.y - box.h / 2) / scale + (minY + maxY) / 2) / kmY,
    });

    const listed = (runway, list) => list.includes(runway.id) || list.includes(runway.designator);
    const strip = ({ runway, from, to }, className) => {
      const [x1, y1] = project(from);
      const [x2, y2] = project(to);
      const width = Math.max(6, ((runway.width ?? 45) / 1000) * scale);
      return `<path class="${className}" d="M${round(x1)} ${round(y1)}L${round(x2)} ${round(y2)}" stroke-width="${round(width)}"/>`;
    };
    const inUse = strips
      .map((item) => ({
        ...item,
        roles: [listed(item.runway, arrival) && "ARR", listed(item.runway, departure) && "DEP"].filter(Boolean),
      }))
      .filter(({ roles }) => roles.length > 0);
    // A label sits short of the threshold it names, on the approach side.
    const labels = inUse.map(({ runway, from, to, roles }) => {
      const [x, y] = project(from);
      const [farX, farY] = project(to);
      const length = Math.hypot(farX - x, farY - y) || 1;
      const caption = `${roles.join(" ")} ${runway.designator}`;
      const back = 34 + caption.length * 3;
      return {
        caption,
        x: x - ((farX - x) / length) * back,
        y: y - ((farY - y) / length) * back,
        half: caption.length * 6 + 12,
      };
    });
    // A grid label never sits on a runway label.
    const free = (x, y) =>
      labels.every((label) => Math.abs(label.x - x) > label.half + 70 || Math.abs(label.y - y) > 30);

    let lines = "";
    if (grid) {
      const step =
        [0.5, 1, 2, 5, 10, 15, 30, 60]
          .map((arcMinutes) => arcMinutes / 60)
          .find((candidate) => candidate * kmY * scale >= 150) ?? 1;
      const corner = unproject([0, HEIGHT]);
      const opposite = unproject([WIDTH, 0]);
      const parts = [];
      for (let index = Math.ceil(corner.latitude / step); index * step <= opposite.latitude; index += 1) {
        const [, y] = project({ latitude: index * step, longitude: corner.longitude });
        const clear = ((y > 150 && y < 960) || y > 1050) && free(WIDTH - 60, y - 14);
        parts.push(`<path class="w-grid" d="M0 ${round(y)}H${WIDTH}"/>`);
        if (clear)
          parts.push(
            `<text class="w-grid-label" x="${WIDTH - 16}" y="${round(y - 8)}" text-anchor="end">${minutes(index * step, "N", "S", 2)}</text>`,
          );
      }
      for (let index = Math.ceil(corner.longitude / step); index * step <= opposite.longitude; index += 1) {
        const [x] = project({ latitude: corner.latitude, longitude: index * step });
        parts.push(`<path class="w-grid" d="M${round(x)} 0V${HEIGHT}"/>`);
        if (free(x + 50, HEIGHT - 20))
          parts.push(
            `<text class="w-grid-label" x="${round(x + 8)}" y="${HEIGHT - 14}">${minutes(index * step, "E", "W", 3)}</text>`,
          );
      }
      lines = parts.join("");
    }

    const land = `<path class="w-land" d="${toPath(outline.map(project))}Z"/>`;
    const base = layer(`${land}${strips.map((item) => strip(item, "w-runway")).join("")}`);
    const detail = layer(
      `${lines}${inUse.map((item) => strip(item, item.roles.includes("ARR") ? "w-runway w-arrival" : "w-runway w-departure")).join("")}${labels
        .map(({ caption, x, y }) => `<text class="w-runway-label" x="${round(x)}" y="${round(y)}">${caption}</text>`)
        .join("")}`,
      "detail",
    );
    return base + detail;
  }

  // Streaks that run with the wind: a METAR's wind group (`21009KT`), or a direction and a speed.
  function wind({ metar, direction, speed }) {
    if (metar) {
      const group = /\b(\d{3}|VRB)(\d{2,3})(?:G\d{2,3})?KT\b/.exec(metar);
      if (!group || group[1] === "VRB") return "";
      direction = Number(group[1]);
      speed = Number(group[2]);
    }
    if (!speed) return "";
    const random = seeded(`wind-${direction}-${speed}`);
    const toward = (direction + 180) * RADIANS;
    const [dx, dy] = [Math.sin(toward), -Math.cos(toward)];
    const streaks = Array.from({ length: Math.min(220, 40 + speed * 9) }, () => {
      const x = random() * (WIDTH + 400) - 200;
      const y = random() * (HEIGHT + 400) - 200;
      const length = (30 + speed * 6) * (0.6 + random() * 0.8);
      return `M${round(x)} ${round(y)}l${round(dx * length)} ${round(dy * length)}`;
    });
    return layer(`<path class="w-streak" d="${streaks.join("")}"/>`, "detail");
  }

  function niceStep(span) {
    const raw = span / 5;
    const power = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((step) => step >= raw);
  }

  // A value along a planned route (GET flight/:id/route), across the whole slide by elapsed time:
  // fuel on board (`fix.fuel.plannedOnBoard`, with `floor` for the minimum), altitude, anything a fix
  // carries. `label` words the last fix; null leaves it out.
  function profile({
    route,
    value,
    floor,
    format = (amount) => String(Math.round(amount)),
    ticks = [],
    label = (fix) => `${format(value(fix))} at ${fix.ident}`,
  }) {
    const fixes = (route.fixes ?? route).filter((fix) => value(fix) !== null && value(fix) !== undefined);
    const end = fixes[fixes.length - 1];
    const values = fixes.flatMap((fix) => [value(fix), floor?.(fix)]).filter((amount) => typeof amount === "number");
    const step = niceStep(Math.max(...values));
    const top = Math.ceil(Math.max(...values) / step) * step;
    const x = (fix) => (fix.elapsedSeconds / end.elapsedSeconds) * WIDTH;
    const y = (amount) => 1030 - (amount / top) * 720;
    const line = (read) =>
      toPath(fixes.filter((fix) => typeof read(fix) === "number").map((fix) => [x(fix), y(read(fix))]));

    const grid = [];
    for (let amount = step; amount <= top; amount += step) {
      grid.push(
        `<path class="w-grid" d="M0 ${round(y(amount))}H${WIDTH}"/><text class="w-grid-label" x="${WIDTH - 16}" y="${round(y(amount) - 8)}" text-anchor="end">${format(amount)}</text>`,
      );
    }
    for (let hour = 1; hour * 3600 < end.elapsedSeconds; hour += 1) {
      const at = (hour * 3600 * WIDTH) / end.elapsedSeconds;
      grid.push(
        `<path class="w-grid" d="M${round(at)} 1048V${HEIGHT}"/><text class="w-grid-label" x="${round(at + 8)}" y="${HEIGHT - 12}">${hour}h</text>`,
      );
    }

    // A step climb starts at its fix, so a tick names the level the flight climbs to from there.
    const level = (fix, next) => `FL${Math.round(Math.max(fix.altitude, next?.altitude ?? 0) / 100)}`;
    const descending = (fix) => fix?.stage === "DSC" || fix?.stage === "DES";
    const toc =
      fixes.find((fix) => fix.ident === "TOC") ??
      fixes.find((fix, index) => fixes[index - 1]?.stage === "CLB" && fix.stage === "CRZ");
    const tod =
      fixes.find((fix) => fix.ident === "TOD") ??
      fixes.find((fix, index) => fix.stage === "CRZ" && descending(fixes[index + 1]));
    const marks = [toc && { fix: toc, text: `TOC ${level(toc)}` }, tod && { fix: tod, text: "TOD" }].filter(Boolean);
    fixes.forEach((fix, index) => {
      if (ticks.includes(fix.ident)) marks.push({ fix, text: `${fix.ident} ${level(fix, fixes[index + 1])}` });
    });
    const tickMarks = marks.map(
      ({ fix, text }) =>
        `<path class="w-tick" d="M${round(x(fix))} 0V44"/><text class="w-grid-label w-tick-label" x="${round(x(fix) + 8)}" y="28">${text}</text>`,
    );

    const area = `<path class="w-land" d="${line(value)}L${round(x(end))} ${HEIGHT}L${round(x(fixes[0]))} ${HEIGHT}Z"/>`;
    const caption = label?.(end);
    const right = x(end) - 32;
    const left = right - (caption ?? "").length * 12;
    const clearance = Math.min(...fixes.filter((fix) => x(fix) >= left - 40).map((fix) => y(value(fix))));
    const endLabel = caption
      ? `<circle class="w-end" cx="${round(x(end) - 12)}" cy="${round(y(value(end)))}" r="7"/><text class="w-end-label" x="${round(right)}" y="${round(clearance - 18)}" text-anchor="end">${caption}</text>`
      : "";
    return (
      layer(area) +
      layer(
        `${grid.join("")}${tickMarks.join("")}${floor ? `<path class="w-floor" d="${line(floor)}"/>` : ""}<path class="w-line" d="${line(value)}"/>${endLabel}`,
        "detail",
      )
    );
  }

  // The text a feature reads, as a teleprinter strip along the top edge, above the logo: an ATIS,
  // a NOTAM, an OFP line. `mark` lists the phrases that drew the update, such as the runways in use.
  function text({ text: source, mark = [], lines = 2, size = 17 }) {
    const plain = source.replace(/\s+/g, " ").trim();
    const marked = new Array(plain.length).fill(false);
    for (const phrase of mark) {
      for (let at = plain.indexOf(phrase); at >= 0; at = plain.indexOf(phrase, at + phrase.length))
        marked.fill(true, at, at + phrase.length);
    }
    const columns = Math.floor((WIDTH - 32) / (size * 0.6));
    const rows = [];
    let start = 0;
    while (start < plain.length && rows.length < lines) {
      let stop = Math.min(start + columns, plain.length);
      if (stop < plain.length) stop = plain.lastIndexOf(" ", stop) > start ? plain.lastIndexOf(" ", stop) : stop;
      rows.push([start, stop]);
      start = stop + 1;
    }
    const escapeXml = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const drawn = rows.map(([from, to], row) => {
      const runs = [];
      for (let at = from; at < to; at += 1) {
        const last = runs[runs.length - 1];
        if (last && last.marked === marked[at]) last.text += plain[at];
        else runs.push({ marked: marked[at], text: plain[at] });
      }
      if (row === rows.length - 1 && to < plain.length) runs.push({ marked: false, text: " …" });
      const spans = runs
        .map((run) => `<tspan${run.marked ? ' class="w-text-mark"' : ""}>${escapeXml(run.text)}</tspan>`)
        .join("");
      return `<text class="w-text" x="16" y="${round(10 + (row + 1) * size * 1.4)}" font-size="${size}" xml:space="preserve">${spans}</text>`;
    });
    return layer(drawn.join(""));
  }

  const LIBRARIES = {
    geo: "https://cdn.jsdelivr.net/npm/d3-geo@3.1.2/+esm",
    topojson: "https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm",
    land: "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json",
  };

  // The point on the night side straight below midnight, for an ISO time.
  function antisolar(time) {
    const date = new Date(time);
    const day = (date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000;
    const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10));
    const hours = date.getUTCHours() + date.getUTCMinutes() / 60;
    const longitude = (12 - hours) * 15 + 180;
    return [((longitude + 540) % 360) - 180, -declination];
  }

  // The globe: routes over the land, each `{ fixes }` from GET flight/:id/route or a flight from
  // GET user/me/flight-history with its `path`, `highlight` on the one the slide is about; the airports
  // at their ends; and, given the slide's clock as `night`, the night side.
  async function globe({ routes = [], airports = [], center, scale = 760, at = [1540, 780], night }) {
    const [geo, topojson, land] = await Promise.all([
      import(LIBRARIES.geo),
      import(LIBRARIES.topojson),
      fetch(LIBRARIES.land).then((response) => response.json()),
    ]);
    // A planned route's fixes carry latitude and longitude; a flight history path is [latitude, longitude]
    // pairs, and null for a flight with fewer than two reports, which draws nothing.
    const lines = routes
      .filter((route) => route.fixes ?? route.path)
      .map((route) => ({
        highlight: Boolean(route.highlight),
        coordinates: route.fixes
          ? route.fixes.map((fix) => [fix.longitude, fix.latitude])
          : route.path.map(([latitude, longitude]) => [longitude, latitude]),
      }));
    const focus = lines.find((line) => line.highlight) ?? lines[0];
    const middle =
      center ??
      (focus
        ? geo.geoInterpolate(focus.coordinates[0], focus.coordinates[focus.coordinates.length - 1])(0.5)
        : [0, 30]);
    const projection = geo.geoOrthographic().rotate([-middle[0], -middle[1]]).scale(scale).translate(at).precision(0.2);
    const path = geo.geoPath(projection);
    const sphere = path({ type: "Sphere" });
    const shade = night
      ? `<path class="w-night" d="${path(geo.geoCircle().center(antisolar(night)).radius(90)())}"/>`
      : "";
    const base = layer(
      `<path class="w-sea" d="${sphere}"/><path class="w-grid" d="${path(geo.geoGraticule10())}"/><path class="w-land w-globe-land" d="${path(topojson.feature(land, land.objects.land))}"/>${shade}<path class="w-rim" d="${sphere}"/>`,
    );
    const drawn = [...lines]
      .sort((left, right) => Number(left.highlight) - Number(right.highlight))
      .map(
        ({ coordinates, highlight }) =>
          `<path class="${highlight ? "w-line w-route-mark" : "w-route"}" d="${path({ type: "LineString", coordinates })}"/>`,
      );
    const ends = lines.flatMap(({ coordinates }) => [
      [coordinates[0], coordinates[1]],
      [coordinates[coordinates.length - 1], coordinates[coordinates.length - 2]],
    ]);
    // Each code goes on the side its route leaves from, else the other side, else nowhere, so no code
    // covers a dot or another code. The ends of the highlighted route choose first.
    const shown = airports
      .map((airport) => ({ airport, position: [airport.location.longitude, airport.location.latitude] }))
      .map((item) => ({ ...item, point: projection(item.position) }))
      .filter(({ position, point }) => point && geo.geoDistance(position, middle) < Math.PI / 2);
    const placed = shown.map(({ point }) => ({ left: point[0] - 9, right: point[0] + 9, y: point[1] }));
    const overlaps = (box) =>
      placed.some((other) => box.left < other.right && other.left < box.right && Math.abs(box.y - other.y) < 26);
    const onFocus = ({ position }) =>
      focus &&
      [focus.coordinates[0], focus.coordinates[focus.coordinates.length - 1]].some(
        (at) => geo.geoDistance(at, position) < 0.01,
      );
    const labels = [...shown]
      .sort((left, right) => Number(onFocus(right)) - Number(onFocus(left)))
      .map(({ airport, position, point }) => {
        const code = airport.iataCode ?? airport.icaoCode;
        const width = code.length * 12;
        const end = ends.find(([at, next]) => next && geo.geoDistance(at, position) < 0.01);
        const away = end ? projection(end[1])[0] > point[0] : false;
        const sides = away || point[0] > WIDTH - 90 ? ["left", "right"] : ["right", "left"];
        const boxes = sides.map((side) =>
          side === "right"
            ? { side, left: point[0] + 12, right: point[0] + 20 + width, y: point[1] }
            : { side, left: point[0] - 20 - width, right: point[0] - 12, y: point[1] },
        );
        const box = boxes.find((candidate) => !overlaps(candidate));
        if (!box) return "";
        placed.push(box);
        const right = box.side === "right";
        return `<text class="w-end-label" x="${round(point[0] + (right ? 16 : -16))}" y="${round(point[1] + 7)}" text-anchor="${right ? "start" : "end"}">${code}</text>`;
      });
    const dots =
      shown
        .map(({ point }) => `<circle class="w-end" cx="${round(point[0])}" cy="${round(point[1])}" r="7"/>`)
        .join("") + labels.join("");
    return base + layer(`${drawn.join("")}${dots}`, "detail");
  }

  return { sky, airport, wind, profile, text, globe };
})();
