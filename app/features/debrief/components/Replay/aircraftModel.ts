import {
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShapeUtils,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
} from "three";
import { planOutlines } from "~/features/debrief/model/calculation/replay.calculation";
import type { PlanOutline } from "~/features/debrief/model/replay.model";
import {
  AIRCRAFT_PLANS,
  type AircraftPlan,
  type StandAircraft,
} from "~/features/parking-position/model/standAircraft.model";
import { lerp } from "~/shared/lib/easing";

const MAIN_GEAR_STATION = 0.525;
const NOSE_GEAR_STATION = 0.115;
const RING_SEGMENTS = 28;
const DIHEDRAL = 0.095;
const TAIL_DIHEDRAL = 0.11;
const FIN_HEIGHT = 0.165;
const FIN_IMAGE_FOOT = 0.03;
const UPPER_DECK_RISE = 0.5;

export type AircraftModel = {
  root: Group;
  gear: Group;
  dispose: () => void;
};

type Bounds = {
  left: number;
  right: number;
  front: number;
  rear: number;
};

type Section = {
  station: number;
  radius: number;
};

function boundsOf(outline: PlanOutline): Bounds {
  const across = outline.map(([x]) => x);
  const stations = outline.map(([, y]) => y);

  return {
    left: Math.min(...across),
    right: Math.max(...across),
    front: Math.min(...stations),
    rear: Math.max(...stations),
  };
}

function meshOf(positions: number[], indices: number[], material: Material): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return new Mesh(geometry, material);
}

function fuselageSections(outline: PlanOutline): Section[] {
  return outline
    .filter(([across]) => across >= 0)
    .map(([radius, station]) => ({ station, radius }))
    .sort((a, b) => a.station - b.station)
    .filter(({ station }, index, all) => index === 0 || station > all[index - 1].station + 0.01);
}

function fuselage(sections: Section[], widest: number, material: Material): Mesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const middle = sections[sections.length - 1].station / 2;

  for (const { station, radius } of sections) {
    const slack = widest - radius;
    const centre = station > middle ? slack * 0.72 : -slack * 0.34;

    for (let segment = 0; segment <= RING_SEGMENTS; segment += 1) {
      const angle = (segment / RING_SEGMENTS) * Math.PI * 2;
      positions.push(-station, centre + Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
  }

  const ring = RING_SEGMENTS + 1;

  for (let section = 0; section < sections.length - 1; section += 1) {
    for (let segment = 0; segment < RING_SEGMENTS; segment += 1) {
      const at = section * ring + segment;
      indices.push(at, at + 1, at + ring, at + 1, at + ring + 1, at + ring);
    }
  }

  return meshOf(positions, indices, material);
}

function surface(outline: PlanOutline, height: number, rise: number, thickness: number, material: Material): Mesh {
  const contour = outline.map(([x, y]) => new Vector2(x, y));
  const faces = ShapeUtils.triangulateShape(contour, []);
  const reach = Math.max(...outline.map(([x]) => Math.abs(x)));
  const positions: number[] = [];
  const indices: number[] = [];
  const level = (x: number, side: number) =>
    height + Math.abs(x) * rise + side * thickness * lerp(0.5, 0.12, Math.abs(x) / reach);

  for (const side of [1, -1]) {
    const first = positions.length / 3;
    for (const [x, y] of outline) positions.push(-y, level(x, side), x);
    for (const [a, b, c] of faces) indices.push(first + a, first + b, first + c);
  }

  const rim = positions.length / 3;
  outline.forEach(([x, y]) => {
    positions.push(-y, level(x, 1), x, -y, level(x, -1), x);
  });
  outline.forEach((_, index) => {
    const [a, b] = [rim + index * 2, rim + ((index + 1) % outline.length) * 2];
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  });

  const mesh = meshOf(positions, indices, material);
  mesh.geometry = mesh.geometry.toNonIndexed();
  mesh.geometry.computeVertexNormals();

  return mesh;
}

function nacelle({ left, right, front, rear }: Bounds, height: number, shell: Material, intake: Material): Group {
  const radius = (right - left) / 2;
  const length = rear - front;
  const group = new Group();
  const profile = [
    new Vector2(radius * 0.84, 0),
    new Vector2(radius * 0.97, length * 0.05),
    new Vector2(radius, length * 0.28),
    new Vector2(radius * 0.88, length * 0.72),
    new Vector2(radius * 0.56, length),
    new Vector2(0, length * 1.04),
  ];
  const body = new Mesh(new LatheGeometry(profile, RING_SEGMENTS), shell);
  const face = new Mesh(new CylinderGeometry(radius * 0.84, radius * 0.84, 0.02, RING_SEGMENTS), intake);
  face.position.y = length * 0.02;
  group.add(body, face);
  group.rotation.z = Math.PI / 2;
  group.position.set(-front, height, (left + right) / 2);

  return group;
}

function leg(
  x: number,
  across: number,
  top: number,
  wheel: number,
  pairs: number,
  gap: number,
  materials: Material[],
): Group {
  const [metal, rubber] = materials;
  const group = new Group();
  const strut = new Mesh(new CylinderGeometry(wheel * 0.22, wheel * 0.22, top - wheel, 10), metal);
  strut.position.set(x, (top + wheel) / 2, across);
  group.add(strut);

  for (let pair = 0; pair < pairs; pair += 1) {
    for (const side of [-1, 1]) {
      const tyre = new Mesh(new CylinderGeometry(wheel, wheel, wheel * 0.7, 18), rubber);
      tyre.rotation.x = Math.PI / 2;
      tyre.position.set(x + (pair - (pairs - 1) / 2) * wheel * 2.2, wheel, across + side * gap);
      group.add(tyre);
    }
  }

  return group;
}

function finOutline(plan: AircraftPlan): PlanOutline {
  const { front, rear } = boundsOf(planOutlines(plan.fin)[0]);
  const chord = rear - front;
  const height = plan.length * FIN_HEIGHT;

  return [
    [front - chord * 0.08, 0],
    [front + chord * 0.72, height],
    [rear + chord * 0.1, height],
    [rear - chord * 0.06, 0],
  ];
}

function plainFin(outline: PlanOutline, foot: number, material: Material): Mesh {
  const positions: number[] = [];

  for (const side of [-0.18, 0.18]) for (const [station, up] of outline) positions.push(-station, foot + up, side);

  return meshOf(
    positions,
    [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 1, 5, 6, 1, 6, 2, 0, 5, 1, 0, 4, 5, 3, 2, 6, 3, 6, 7],
    material,
  );
}

function paintedFin(outline: PlanOutline, foot: number, url: string, onLoad: () => void): Mesh[] {
  const texture = new TextureLoader().load(url, onLoad);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new MeshStandardMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.5,
    side: DoubleSide,
    roughness: 0.6,
  });
  const { left: front, right: rear, rear: height } = boundsOf(outline);
  const drop = height * FIN_IMAGE_FOOT;

  return [-0.24, 0.24].map((side) => {
    const mesh = meshOf(
      [-front, foot - drop, side, -rear, foot - drop, side, -rear, foot + height, side, -front, foot + height, side],
      [0, 1, 2, 0, 2, 3],
      material,
    );
    mesh.geometry.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));

    return mesh;
  });
}

function windows(plan: AircraftPlan, radius: number, material: Material): Mesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const up = radius * 0.2;
  const across = Math.sqrt(radius ** 2 - up ** 2) * 1.006;
  const pitch = 1.05;

  for (let station = plan.frontDoor[1] + 1.4; station < plan.rearDoor[1] + 2; station += pitch) {
    for (const side of [-1, 1]) {
      const first = positions.length / 3;
      positions.push(-station, up, side * across, -station - 0.42, up, side * across);
      positions.push(-station - 0.42, up + 0.5, side * across * 0.985, -station, up + 0.5, side * across * 0.985);
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }

  return meshOf(positions, indices, material);
}

function windscreen(sections: Section[], widest: number, material: Material): Mesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const cover = sections.filter(({ radius }) => radius > widest * 0.55 && radius < widest * 0.9).slice(0, 3);
  const steps = 12;

  cover.forEach(({ station, radius }) => {
    const centre = -(widest - radius) * 0.34;
    for (let step = 0; step <= steps; step += 1) {
      const angle = lerp(-0.98, 0.98, step / steps);
      positions.push(-station, centre + Math.cos(angle) * radius * 1.012, Math.sin(angle) * radius * 1.012);
    }
  });

  for (let section = 0; section < cover.length - 1; section += 1) {
    for (let step = 0; step < steps; step += 1) {
      const at = section * (steps + 1) + step;
      indices.push(at, at + 1, at + steps + 1, at + 1, at + steps + 2, at + steps + 1);
    }
  }

  return meshOf(positions, indices, material);
}

function navigationLight(x: number, y: number, z: number, colour: string, size: number): Mesh {
  const light = new Mesh(new SphereGeometry(size, 10, 8), new MeshBasicMaterial({ color: colour, fog: false }));
  light.position.set(x, y, z);

  return light;
}

export function aircraftModel(type: StandAircraft, finUrl: string | null, onLoad: () => void): AircraftModel {
  const plan = AIRCRAFT_PLANS[type];
  const paint = new MeshStandardMaterial({ color: "#f4f5fa", roughness: 0.55, side: DoubleSide });
  const wing = new MeshStandardMaterial({ color: "#c3c8d8", roughness: 0.65, side: DoubleSide, flatShading: true });
  const accent = new MeshStandardMaterial({ color: "#5850ec", roughness: 0.6, side: DoubleSide });
  const dark = new MeshStandardMaterial({ color: "#232738", roughness: 0.4, side: DoubleSide });
  const metal = new MeshStandardMaterial({ color: "#8d93a6", roughness: 0.5 });
  const rubber = new MeshStandardMaterial({ color: "#1c1e29", roughness: 0.9 });

  const sections = fuselageSections(planOutlines(plan.fuselage)[0]);
  const radius = Math.max(...sections.map((section) => section.radius));
  const engines = planOutlines(plan.engines).map(boundsOf);
  const engineRadius = Math.max(...engines.map(({ left, right }) => (right - left) / 2));
  const underWing = !plan.highWing && !plan.tTail;
  const wingHeight = plan.highWing ? radius * 0.92 : -radius * 0.62;
  const engineHeight = (across: number) => {
    if (plan.highWing) return radius * 0.7;
    if (plan.tTail) return radius * 0.35;

    return wingHeight + Math.abs(across) * DIHEDRAL - engineRadius * 1.02;
  };
  const lowestEngine = Math.min(...engines.map(({ left, right }) => engineHeight((left + right) / 2) - engineRadius));
  const stance = underWing ? Math.max(-lowestEngine + engineRadius * 0.55, radius * 1.55) : radius * 1.75;

  const body = new Group();
  body.add(fuselage(sections, radius, paint), windows(plan, radius, dark));

  if (plan.upperDeck === null) {
    body.add(windscreen(sections, radius, dark));
  } else {
    const deckSections = fuselageSections(planOutlines(plan.upperDeck)[0]);
    const deckRadius = Math.max(...deckSections.map((section) => section.radius));
    const deck = new Group();
    deck.add(fuselage(deckSections, deckRadius, paint), windscreen(deckSections, deckRadius, dark));
    deck.position.y = radius * UPPER_DECK_RISE;
    body.add(deck);
  }

  for (const outline of planOutlines(plan.wings)) {
    body.add(surface(outline, wingHeight, plan.highWing ? 0.01 : DIHEDRAL, radius * 0.42, wing));
  }

  const fin = finOutline(plan);
  const finFoot = radius * 0.72;
  const finTop = finFoot + plan.length * FIN_HEIGHT;

  for (const outline of planOutlines(plan.tailplane)) {
    body.add(
      surface(outline, plan.tTail ? finTop : radius * 0.45, plan.tTail ? 0 : TAIL_DIHEDRAL, radius * 0.16, wing),
    );
  }

  body.add(...(finUrl === null ? [plainFin(fin, finFoot, accent)] : paintedFin(fin, finFoot, finUrl, onLoad)));

  for (const engine of engines) {
    body.add(nacelle(engine, engineHeight((engine.left + engine.right) / 2), paint, dark));
  }

  const discs = new MeshBasicMaterial({ color: "#c3c8d8", transparent: true, opacity: 0.22, side: DoubleSide });
  for (const { x, y, radius: blade } of plan.propellers) {
    for (const side of [-1, 1]) {
      const disc = new Mesh(new CylinderGeometry(blade, blade, 0.05, 32), discs);
      disc.rotation.z = Math.PI / 2;
      disc.position.set(-y, engineHeight(x), side * x);
      body.add(disc);
    }
  }

  const tipHeight = wingHeight + plan.halfSpan * (plan.highWing ? 0.01 : DIHEDRAL);
  const light = plan.length * 0.0045;
  body.add(
    navigationLight(-plan.tipStation, tipHeight, plan.halfSpan, "#31c48d", light),
    navigationLight(-plan.tipStation, tipHeight, -plan.halfSpan, "#f05252", light),
    navigationLight(-plan.length, radius * 0.72, 0, "#ffffff", light),
  );

  const mainStation = plan.length * MAIN_GEAR_STATION;
  body.position.set(mainStation, stance, 0);

  const wheel = radius * 0.24;
  const gear = new Group();
  const pairs = plan.length > 50 ? 2 : 1;
  const legs = [metal, rubber];
  for (const side of [-1, 1]) {
    gear.add(leg(0, side * radius * 1.65, stance + wingHeight * 0.8, wheel, pairs, wheel * 0.8, legs));
  }
  gear.add(
    leg(
      plan.length * (MAIN_GEAR_STATION - NOSE_GEAR_STATION),
      0,
      stance - radius * 0.7,
      wheel * 0.85,
      1,
      wheel * 0.55,
      legs,
    ),
  );

  const root = new Group();
  root.add(body, gear);
  root.rotation.order = "YZX";
  root.traverse((object) => {
    object.castShadow = object instanceof Mesh && object.material !== discs;
  });

  const dispose = () => {
    root.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        const { material } = object;
        if (material instanceof MeshStandardMaterial) material.map?.dispose();
        material.dispose();
      }
    });
  };

  return { root, gear, dispose };
}
