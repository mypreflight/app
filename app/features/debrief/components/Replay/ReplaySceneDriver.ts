import {
  AmbientLight,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  ShapeUtils,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { type AircraftModel, aircraftModel } from "~/features/debrief/components/Replay/aircraftModel";
import { momentIndex, poseAt, runwayPaint } from "~/features/debrief/model/calculation/replay.calculation";
import type { CameraAngle, FlatPaint, ReplayPose, ReplayWorld } from "~/features/debrief/model/replay.model";
import { AIRCRAFT_PLANS } from "~/features/parking-position/model/standAircraft.model";
import { toRadians } from "~/shared/lib/greatCircle";
import type { SkyPhase } from "~/shared/lib/skyPhase";

type SkyColours = {
  zenith: string;
  horizon: string;
  ground: string;
  asphalt: string;
  paint: string;
  sun: number;
  ambient: number;
  stars: boolean;
  lit: boolean;
};

const SKIES: Record<SkyPhase, SkyColours> = {
  dawn: {
    zenith: "#6c7cc4",
    horizon: "#f6d3c4",
    ground: "#8c9484",
    asphalt: "#4b4d59",
    paint: "#eceaf0",
    sun: 1.7,
    ambient: 1.25,
    stars: false,
    lit: true,
  },
  day: {
    zenith: "#7fa9e6",
    horizon: "#e2ecf8",
    ground: "#a5b196",
    asphalt: "#575a66",
    paint: "#ffffff",
    sun: 2.4,
    ambient: 1.5,
    stars: false,
    lit: false,
  },
  dusk: {
    zenith: "#5a58a6",
    horizon: "#f0c6bd",
    ground: "#66667a",
    asphalt: "#3d3d4d",
    paint: "#dcd9ea",
    sun: 1.3,
    ambient: 1.1,
    stars: false,
    lit: true,
  },
  night: {
    zenith: "#12143a",
    horizon: "#33346f",
    ground: "#191a3a",
    asphalt: "#25263f",
    paint: "#a9adcf",
    sun: 1.05,
    ambient: 0.85,
    stars: true,
    lit: true,
  },
};

const FIELD_OF_VIEW = 32;
const WIDE_ASPECT = 1.7;
const FAR_M = 14_000;
const FOG_FROM_M = 350;
const FOG_TO_M = 4600;
const GROUND_M = 24_000;
const GROUND_TILE_M = 220;
const SKY_RADIUS_M = 12_000;
const STARS = 420;
const EDGE_LIGHT_EVERY_M = 60;
const LAST_LIGHTS_M = 600;
const THRESHOLD_LIGHTS = 14;
const LOWEST_CAMERA_M = 2.2;
const POST_EVERY_MS = 1000;
const TRAIL_LIFT_M = 0.25;
const DESIGNATOR_AT_M = 60;
const DESIGNATOR_SIZE_M = 22;
const SHADOW_REACH = 1.1;
const WRAPPED = [-256, 0, 256].flatMap((left) => [-256, 0, 256].map((top) => [left, top]));
const INDIGO = "#6875f5";

function flatGeometry(paint: FlatPaint[]): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  for (const outline of paint) {
    const first = positions.length / 3;
    const faces = ShapeUtils.triangulateShape(
      outline.map(([along, right]) => new Vector2(along, right)),
      [],
    );
    for (const [along, right] of outline) positions.push(along, 0, right);
    for (const face of faces) indices.push(...face.map((corner) => first + corner));
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);

  return geometry;
}

function flat(geometry: BufferGeometry, colour: string, order: number): Mesh {
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: colour, side: DoubleSide, depthWrite: false }));
  mesh.renderOrder = order;

  return mesh;
}

function seeded(seed: number): number {
  const value = Math.sin(seed * 127.1) * 43_758.5453;

  return value - Math.floor(value);
}

function canvasOf(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context !== null) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  return texture;
}

function groundTexture(): CanvasTexture {
  const texture = canvasOf(256, 256, (context) => {
    context.fillStyle = "#f4f4f4";
    context.fillRect(0, 0, 256, 256);
    for (let index = 0; index < 46; index += 1) {
      const [x, y] = [seeded(index + 400) * 256, seeded(index + 600) * 256];
      const reach = 22 + seeded(index + 200) * 48;
      const tone = index % 2 === 0 ? "255,255,255" : "206,206,206";
      for (const [left, top] of WRAPPED) {
        const blot = context.createRadialGradient(x + left, y + top, 0, x + left, y + top, reach);
        blot.addColorStop(0, `rgba(${tone},0.5)`);
        blot.addColorStop(1, `rgba(${tone},0)`);
        context.fillStyle = blot;
        context.fillRect(0, 0, 256, 256);
      }
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(GROUND_M / GROUND_TILE_M, GROUND_M / GROUND_TILE_M);
  texture.anisotropy = 4;

  return texture;
}

function lampTexture(): CanvasTexture {
  return canvasOf(32, 32, (context) => {
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.arc(16, 16, 13, 0, Math.PI * 2);
    context.fill();
  });
}

function designatorPaint(designator: string, along: number, inbound: 1 | -1, colour: string): Mesh {
  const [digits, side] = [designator.replace(/[LCR]$/, ""), designator.match(/[LCR]$/)?.[0]];
  const rows = side === undefined ? [digits] : [digits, side];
  const texture = canvasOf(256, 256 * rows.length, (context) => {
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 210px 'Roboto Mono', monospace";
    rows.forEach((row, index) => {
      context.fillText(row, 128, 128 + 256 * index, 236);
    });
  });
  const length = DESIGNATOR_SIZE_M * rows.length;
  const mesh = new Mesh(
    new PlaneGeometry(DESIGNATOR_SIZE_M, length),
    new MeshBasicMaterial({ map: texture, color: colour, transparent: true, depthWrite: false }),
  );
  mesh.rotation.order = "YXZ";
  mesh.rotation.y = -inbound * (Math.PI / 2);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(along + (inbound * length) / 2, 0, 0);
  mesh.renderOrder = 3;

  return mesh;
}

function lamps(positions: number[], colours: string[]): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute(
    "color",
    new Float32BufferAttribute(
      colours.flatMap((colour) => new Color(colour).toArray()),
      3,
    ),
  );
  const material = new PointsMaterial({
    size: 2.6,
    vertexColors: true,
    map: lampTexture(),
    alphaTest: 0.5,
    transparent: true,
    fog: false,
  });

  return new Points(geometry, material);
}

export class ReplaySceneDriver {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, FAR_M);
  private readonly sky: Mesh;
  private readonly sun = new DirectionalLight("#ffffff", 1);
  private readonly aircraft: AircraftModel;
  private readonly length: number;
  private readonly trail: Line2;
  private readonly curtain: Mesh;
  private readonly posts: LineSegments;
  private readonly postIndices: number[];
  private readonly key: Vector3;
  private latest: { at: number; angle: CameraAngle } | null = null;
  private disposed = false;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly world: ReplayWorld,
    private readonly label: HTMLElement | null,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.length = AIRCRAFT_PLANS[world.aircraft].length;

    const colours = SKIES[world.sky];
    this.scene.fog = new Fog(colours.horizon, FOG_FROM_M, FOG_TO_M);
    this.sky = this.skyDome(colours);
    this.scene.add(this.sky, this.ground(colours));
    this.addRunway(colours);

    this.scene.add(
      new HemisphereLight(colours.zenith, colours.ground, colours.ambient),
      new AmbientLight("#ffffff", colours.ambient * 0.55),
      this.sun,
      this.sun.target,
    );
    this.sun.intensity = colours.sun;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const reach = this.length * SHADOW_REACH;
    Object.assign(this.sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 1,
      far: 900,
    });

    const path = world.points.map(
      ({ along, right, height }) => new Vector3(along, height * 0.3048 + TRAIL_LIFT_M, right),
    );
    this.trail = this.trailLine(path);
    this.curtain = this.curtainUnder(path);
    const posts = this.postsUnder(path);
    this.posts = posts.lines;
    this.postIndices = posts.indices;
    this.scene.add(this.wayAhead(path), this.curtain, this.posts, this.trail);

    const key = poseAt(world.points, world.keyAt, world.frame.bearing);
    this.key = new Vector3(key.along, 0, key.right);
    const mark = flat(new RingGeometry(3.4, 4.4, 40), INDIGO, 5);
    mark.rotation.x = -Math.PI / 2;
    mark.position.copy(this.key);
    this.scene.add(mark);

    this.aircraft = aircraftModel(world.aircraft, world.finUrl, () => this.render());
    this.scene.add(this.aircraft.root);
  }

  resize(width: number, height: number): void {
    if (width === 0 || height === 0) {
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    (this.trail.material as LineMaterial).resolution.set(width, height);
    this.render();
  }

  show(at: number, angle: CameraAngle): void {
    this.latest = { at, angle };
    this.render();
  }

  dispose(): void {
    this.disposed = true;
    this.aircraft.dispose();
    this.scene.traverse((object) => {
      if (object instanceof Mesh || object instanceof Points || object instanceof Line) {
        object.geometry.dispose();
        const material = object.material as Material & { map?: CanvasTexture | null };
        material.map?.dispose();
        material.dispose();
      }
    });
    this.renderer.dispose();
  }

  private render(): void {
    if (this.latest === null || this.disposed) {
      return;
    }

    const { at, angle } = this.latest;
    const { points, frame } = this.world;
    const pose = poseAt(points, at, frame.bearing);
    const { root, gear } = this.aircraft;
    const position = new Vector3(pose.along, pose.up, pose.right);
    const index = momentIndex(points, at);

    root.position.copy(position);
    root.rotation.set(toRadians(pose.bank), -toRadians(pose.yaw), toRadians(pose.pitch));
    gear.visible = points[index].moment.gearDown !== false;

    this.trail.geometry.instanceCount = index;
    this.curtain.geometry.setDrawRange(0, index * 6);
    this.posts.geometry.setDrawRange(0, this.postIndices.filter((post) => post <= index).length * 2);

    this.sun.position.set(position.x - 60, position.y + 260, position.z + 90);
    this.sun.target.position.copy(position);
    this.placeCamera(pose, angle);
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    this.placeLabel();
  }

  private placeCamera(pose: ReplayPose, { azimuth, elevation, reach }: CameraAngle): void {
    const distance = this.length * reach * Math.max(1, WIDE_ASPECT / this.camera.aspect);
    const [around, up] = [toRadians(azimuth), toRadians(elevation)];
    const target = new Vector3(pose.along, pose.up + this.length * 0.07, pose.right);

    this.camera.position.set(
      target.x - Math.cos(around) * Math.cos(up) * distance,
      Math.max(LOWEST_CAMERA_M, target.y + Math.sin(up) * distance),
      target.z + Math.sin(around) * Math.cos(up) * distance,
    );
    this.camera.lookAt(target);
  }

  private placeLabel(): void {
    if (this.label === null) {
      return;
    }

    const { width, height } = this.renderer.getSize(new Vector2());
    const projected = this.key.clone().project(this.camera);
    const isInView = projected.z < 1 && Math.abs(projected.x) < 0.94 && Math.abs(projected.y) < 0.92;

    this.label.style.opacity = isInView ? "1" : "0";
    this.label.style.transform = `translate(${((projected.x + 1) / 2) * width}px, ${((1 - projected.y) / 2) * height}px)`;
  }

  private skyDome({ zenith, horizon, stars }: SkyColours): Mesh {
    const material = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { zenith: { value: new Color(zenith) }, horizon: { value: new Color(horizon) } },
      vertexShader:
        "varying vec3 vPlace; void main() { vPlace = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform vec3 zenith; uniform vec3 horizon; varying vec3 vPlace; void main() { float up = clamp(normalize(vPlace).y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, zenith, pow(up, 0.45)), 1.0);\n#include <colorspace_fragment>\n}",
    });
    const dome = new Mesh(new SphereGeometry(SKY_RADIUS_M, 32, 20), material);
    dome.renderOrder = -2;

    if (stars) {
      const positions = Array.from({ length: STARS }, (_, index) => {
        const around = seeded(index + 1) * Math.PI * 2;
        const up = 0.06 + seeded(index + 1000) * 0.9;
        const level = Math.sqrt(1 - up ** 2);
        const radius = SKY_RADIUS_M * 0.95;

        return [Math.cos(around) * level * radius, up * radius, Math.sin(around) * level * radius];
      }).flat();
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      const field = new Points(
        geometry,
        new PointsMaterial({ color: "#c9cdf5", size: 1.6, sizeAttenuation: false, fog: false, depthWrite: false }),
      );
      field.renderOrder = -1;
      dome.add(field);
    }

    return dome;
  }

  private ground({ ground }: SkyColours): Group {
    const group = new Group();
    const grass = new Mesh(
      new PlaneGeometry(GROUND_M, GROUND_M),
      new MeshBasicMaterial({ color: ground, map: groundTexture(), depthWrite: false }),
    );
    grass.rotation.x = -Math.PI / 2;
    grass.renderOrder = 0;
    const shade = new Mesh(
      new PlaneGeometry(GROUND_M, GROUND_M),
      new ShadowMaterial({ opacity: 0.34, depthWrite: false }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.receiveShadow = true;
    shade.renderOrder = 4;
    group.add(grass, shade);

    return group;
  }

  private addRunway({ asphalt, paint, lit }: SkyColours): void {
    const { frame } = this.world;
    const { runway, opposite, pavementStart, pavementEnd, width } = frame;

    if (runway === null) {
      return;
    }

    const half = width / 2;
    const pavement: FlatPaint = [
      [pavementStart, -half],
      [pavementEnd, -half],
      [pavementEnd, half],
      [pavementStart, half],
    ];
    this.scene.add(
      flat(flatGeometry([pavement]), asphalt, 1),
      flat(flatGeometry(runwayPaint(frame, runway)), paint, 2),
      designatorPaint(runway.designator, DESIGNATOR_AT_M, 1, paint),
    );

    if (opposite !== null) {
      const threshold = pavementEnd - (opposite.displace ?? 0);
      this.scene.add(designatorPaint(opposite.designator, threshold - DESIGNATOR_AT_M, -1, paint));
    }

    if (lit) {
      this.scene.add(this.runwayLights());
    }
  }

  private runwayLights(): Points {
    const { pavementStart, pavementEnd, width } = this.world.frame;
    const positions: number[] = [];
    const colours: string[] = [];
    const edge = width / 2 + 1.5;

    for (let along = pavementStart; along <= pavementEnd; along += EDGE_LIGHT_EVERY_M) {
      const colour = pavementEnd - along < LAST_LIGHTS_M ? "#fbd38d" : "#ffffff";
      positions.push(along, 0.4, -edge, along, 0.4, edge);
      colours.push(colour, colour);
    }

    for (let lamp = 0; lamp < THRESHOLD_LIGHTS; lamp += 1) {
      const right = ((lamp / (THRESHOLD_LIGHTS - 1)) * 2 - 1) * (width / 2);
      positions.push(0, 0.4, right, pavementEnd, 0.4, right);
      colours.push("#31c48d", "#f05252");
    }

    return lamps(positions, colours);
  }

  private trailLine(path: Vector3[]): Line2 {
    const geometry = new LineGeometry();
    geometry.setPositions(path.flatMap((point) => point.toArray()));

    return new Line2(geometry, new LineMaterial({ color: INDIGO, linewidth: 3 }));
  }

  private curtainUnder(path: Vector3[]): Mesh {
    const positions = path.flatMap(({ x, y, z }) => [x, y, z, x, 0, z]);
    const indices = path.slice(1).flatMap((_, index) => {
      const at = index * 2;

      return [at, at + 1, at + 2, at + 1, at + 3, at + 2];
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    const curtain = new Mesh(
      geometry,
      new MeshBasicMaterial({ color: INDIGO, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false }),
    );
    curtain.renderOrder = 6;
    curtain.frustumCulled = false;

    return curtain;
  }

  private postsUnder(path: Vector3[]): { lines: LineSegments; indices: number[] } {
    const { points, keyAt } = this.world;
    const second = (at: number) => Math.floor((at - keyAt) / POST_EVERY_MS);
    const indices = points.flatMap(({ at, height }, index) =>
      index > 0 && height > 0 && second(at) !== second(points[index - 1].at) ? [index] : [],
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new Float32BufferAttribute(
        indices.flatMap((index) => [...path[index].toArray(), path[index].x, 0, path[index].z]),
        3,
      ),
    );
    const lines = new LineSegments(
      geometry,
      new LineBasicMaterial({ color: INDIGO, transparent: true, opacity: 0.55 }),
    );
    lines.renderOrder = 7;
    lines.frustumCulled = false;

    return { lines, indices };
  }

  private wayAhead(path: Vector3[]): Line {
    const line = new Line(
      new BufferGeometry().setFromPoints(path),
      new LineBasicMaterial({ color: INDIGO, transparent: true, opacity: 0.45 }),
    );
    line.renderOrder = 6;

    return line;
  }
}
