"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import terrain from "@/data/hawaii-terrain.json";
import trailData from "@/data/hawaii-trails.json";
import islands from "@/data/hawaii-islands.json";
import { HAWAII_CHAPTERS, type HawaiiChapter } from "@/data/hawaii-chapters";
import { assetPath } from "@/lib/asset";
import type { Location } from "@/lib/content";

const ORIGIN = { lat: 20.55, lng: -157.55 };
const SCALE = 16;
const METERS_TO_WORLD = (SCALE / 111000) * 14;
const TRAIL_KINDS = new Set(["trail", "overlook"]);

type TrailRecord = { name: string; paths: number[][][] };

function toWorld(lat: number, lng: number) {
  return {
    x: (lng - ORIGIN.lng) * SCALE,
    z: -(lat - ORIGIN.lat) * SCALE,
  };
}

function terrainColor(meters: number) {
  if (meters <= 2) return new THREE.Color("#c4b078");
  if (meters < 500) return new THREE.Color("#b7a36a");
  if (meters < 1400) return new THREE.Color("#5d7a4e");
  if (meters < 2600) return new THREE.Color("#7a6248");
  if (meters < 3600) return new THREE.Color("#8d8174");
  return new THREE.Color("#d8d3cb");
}

function loadHeights() {
  return new Promise<Float32Array>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Could not read terrain"));
        return;
      }
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, image.width, image.height).data;
      const heights = new Float32Array(image.width * image.height);
      for (let i = 0; i < heights.length; i += 1) {
        heights[i] = pixels[i * 4] * 256 + pixels[i * 4 + 1];
      }
      resolve(heights);
    };
    image.onerror = () => reject(new Error("Could not load terrain"));
    image.src = assetPath("/data/hawaii-height.png");
  });
}

function sampleHeight(heights: Float32Array, lat: number, lng: number) {
  const u = (lng - terrain.minLng) / (terrain.maxLng - terrain.minLng);
  const v = (terrain.maxLat - lat) / (terrain.maxLat - terrain.minLat);
  const x = Math.min(terrain.width - 1, Math.max(0, u * (terrain.width - 1)));
  const y = Math.min(terrain.height - 1, Math.max(0, v * (terrain.height - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(terrain.width - 1, x0 + 1);
  const y1 = Math.min(terrain.height - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;
  const h00 = heights[y0 * terrain.width + x0];
  const h10 = heights[y0 * terrain.width + x1];
  const h01 = heights[y1 * terrain.width + x0];
  const h11 = heights[y1 * terrain.width + x1];
  return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
}

function makeTerrainMesh(heights: Float32Array) {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row < terrain.height; row += 1) {
    const lat = terrain.maxLat - (row / (terrain.height - 1)) * (terrain.maxLat - terrain.minLat);
    for (let col = 0; col < terrain.width; col += 1) {
      const lng = terrain.minLng + (col / (terrain.width - 1)) * (terrain.maxLng - terrain.minLng);
      const meters = heights[row * terrain.width + col];
      const point = toWorld(lat, lng);
      positions.push(point.x, meters * METERS_TO_WORLD, point.z);
      const color = terrainColor(meters);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let row = 0; row < terrain.height - 1; row += 1) {
    for (let col = 0; col < terrain.width - 1; col += 1) {
      const i = row * terrain.width + col;
      const a = heights[i];
      const b = heights[i + 1];
      const c = heights[i + terrain.width];
      const d = heights[i + terrain.width + 1];
      if (a <= 0 && b <= 0 && c <= 0 && d <= 0) continue;
      indices.push(i, i + terrain.width, i + 1);
      indices.push(i + 1, i + terrain.width, i + terrain.width + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
      flatShading: false,
    }),
  );
}

function trailPoints(record: TrailRecord, heights: Float32Array) {
  return record.paths.map((path) =>
    path.map(([lat, lng]) => {
      const point = toWorld(lat, lng);
      const ground = sampleHeight(heights, lat, lng) * METERS_TO_WORLD;
      return new THREE.Vector3(point.x, ground + 0.035, point.z);
    }),
  );
}

function trailBounds(record: TrailRecord, heights: Float32Array) {
  const box = new THREE.Box3();
  for (const path of trailPoints(record, heights)) {
    for (const point of path) box.expandByPoint(point);
  }
  return box;
}

function makeTrailGroup(record: TrailRecord, heights: Float32Array) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: "#f0a15a",
    roughness: 0.38,
    metalness: 0.04,
    emissive: "#7a2e14",
    emissiveIntensity: 0.18,
  });
  const bounds = trailBounds(record, heights);
  const size = bounds.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.z, 0.02);
  const radius = Math.max(0.0018, Math.min(0.007, span * 0.022));
  for (const points of trailPoints(record, heights)) {
    if (points.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.max(48, points.length * 4), radius, 6, false),
      material,
    );
    group.add(tube);
  }
  return group;
}

function trailFor(locationId: string | null) {
  if (!locationId) return null;
  return (trailData.trails as Record<string, TrailRecord>)[locationId] ?? null;
}

function TrailInset({ trail }: { trail: TrailRecord }) {
  const points = trail.paths.flat();
  const lats = points.map((point) => point[0]);
  const lngs = points.map((point) => point[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const pad = 0.18;
  const width = Math.max(maxLng - minLng, 0.0008);
  const height = Math.max(maxLat - minLat, 0.0008);

  function project(lat: number, lng: number) {
    const x = pad * 100 + ((lng - minLng) / width) * (100 - pad * 200);
    const y = pad * 100 + ((maxLat - lat) / height) * (100 - pad * 200);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }

  return (
    <svg className="trail-inset" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${trail.name} path`}>
      <rect width="100" height="100" fill="#0a3140" />
      {trail.paths.map((path, index) => (
        <polyline
          key={`${trail.name}-${index}`}
          fill="none"
          stroke="#f0a15a"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={path.map(([lat, lng]) => project(lat, lng)).join(" ")}
        />
      ))}
      <text x="6" y="12" fill="#f4efe6" fontSize="7">
        {trail.name}
      </text>
    </svg>
  );
}

function miniPoint(lat: number, lng: number) {
  const x = 8 + ((lng - terrain.minLng) / (terrain.maxLng - terrain.minLng)) * 104;
  const y = 8 + ((terrain.maxLat - lat) / (terrain.maxLat - terrain.minLat)) * 64;
  return { x, y };
}

function islandPath(ring: number[][]) {
  return ring
    .map(([lng, lat], index) => {
      const point = miniPoint(lat, lng);
      return `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    })
    .join(" ");
}

export function IslandMap({
  locations,
  activeId,
  focusId,
  chapterId,
  onSelect,
}: {
  locations: Location[];
  activeId: string | null;
  focusId: string | null;
  chapterId: string;
  onSelect: (id: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{
    zoom: (factor: number) => void;
    reset: () => void;
    focusHawaii: () => void;
    focusKohala: () => void;
    focusPlace: (id: string) => void;
    focusChapter: (id: string) => void;
  } | null>(null);
  const activeRef = useRef(activeId);
  const focusRef = useRef(focusId);
  const chapterRef = useRef(chapterId);
  const onSelectRef = useRef(onSelect);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [cameraState, setCameraState] = useState({ zoom: 1, panX: 0, panY: 0 });
  const [trailName, setTrailName] = useState<string | null>(null);
  const [activeTrail, setActiveTrail] = useState<TrailRecord | null>(null);

  const pins = useMemo(
    () => locations.filter((location) => Number.isFinite(location.lat) && Number.isFinite(location.lng)),
    [locations],
  );

  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    focusRef.current = focusId;
  }, [focusId]);

  useEffect(() => {
    chapterRef.current = chapterId;
  }, [chapterId]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const stage = mount;
    let cancelled = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let frame = 0;
    let observer: ResizeObserver | null = null;
    let controls: OrbitControls | null = null;
    let activeWatch = 0;
    let fly = 0;

    async function start() {
      let heights: Float32Array;
      try {
        heights = await loadHeights();
      } catch {
        if (!cancelled) setFailed(true);
        return;
      }
      if (cancelled) return;

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      } catch {
        setFailed(true);
        return;
      }

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#0a3140");
      scene.fog = new THREE.Fog("#0a3140", 140, 280);

      const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 500);
      const home = {
        position: new THREE.Vector3(-4, 78, 92),
        target: new THREE.Vector3(-2, 2, -2),
      };
      camera.position.copy(home.position);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      stage.appendChild(renderer.domElement);
      renderer.domElement.className = "map-canvas";
      renderer.domElement.setAttribute("aria-label", "3D terrain map of the Hawaiian islands");

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.enablePan = true;
      controls.enableZoom = true;
      controls.maxPolarAngle = Math.PI / 2.15;
      controls.minDistance = 0.08;
      controls.maxDistance = 180;
      controls.target.copy(home.target);
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
      controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };

      scene.add(new THREE.AmbientLight("#d7ecee", 0.7));
      const sun = new THREE.DirectionalLight("#fff4df", 1.2);
      sun.position.set(-22, 40, 18);
      sun.castShadow = true;
      scene.add(sun);
      scene.add(new THREE.HemisphereLight("#8ec4c8", "#16343c", 0.42));

      const ocean = new THREE.Mesh(
        new THREE.CircleGeometry(140, 64),
        new THREE.MeshStandardMaterial({ color: "#0d3d4c", roughness: 0.92, metalness: 0.04 }),
      );
      ocean.rotation.x = -Math.PI / 2;
      ocean.position.y = -0.12;
      ocean.receiveShadow = true;
      scene.add(ocean);

      const land = makeTerrainMesh(heights);
      land.castShadow = true;
      land.receiveShadow = true;
      scene.add(land);

      const pinMeshes: THREE.Object3D[] = [];
      const pinById = new Map<string, THREE.Mesh>();
      let trailGroup: THREE.Group | null = null;
      let shownTrailId: string | null = null;

      function rebuildPins() {
        for (const mesh of pinMeshes) scene.remove(mesh);
        pinMeshes.length = 0;
        pinById.clear();
        for (const location of pins) {
          const point = toWorld(location.lat, location.lng);
          const ground = sampleHeight(heights, location.lat, location.lng) * METERS_TO_WORLD;
          const active = location.id === activeRef.current;
          const height = active ? 1.7 : 1.15;
          const group = new THREE.Group();
          const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, height, 10),
            new THREE.MeshStandardMaterial({ color: active ? "#c4512c" : "#0b2a36" }),
          );
          stem.position.y = height / 2;
          const head = new THREE.Mesh(
            new THREE.SphereGeometry(active ? 0.28 : 0.2, 16, 16),
            new THREE.MeshStandardMaterial({ color: active ? "#c4512c" : "#f4efe6" }),
          );
          head.position.y = height + 0.16;
          head.userData.locationId = location.id;
          stem.userData.locationId = location.id;
          group.add(stem, head);
          group.position.set(point.x, ground, point.z);
          group.visible = !shownTrailId;
          scene.add(group);
          pinMeshes.push(group);
          pinById.set(location.id, head);
        }
      }

      function showTrail(locationId: string | null) {
        if (shownTrailId === locationId) return;
        if (trailGroup) {
          scene.remove(trailGroup);
          trailGroup.traverse((child) => {
            if (child instanceof THREE.Mesh) child.geometry.dispose();
          });
          trailGroup = null;
        }
        shownTrailId = locationId;
        const record = trailFor(locationId);
        if (!record) {
          setTrailName(null);
          setActiveTrail(null);
          for (const mesh of pinMeshes) mesh.visible = true;
          return;
        }
        trailGroup = makeTrailGroup(record, heights);
        scene.add(trailGroup);
        setTrailName(record.name);
        setActiveTrail(record);
        for (const mesh of pinMeshes) mesh.visible = false;
      }

      rebuildPins();

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let down = { x: 0, y: 0 };

      function resize() {
        if (!renderer) return;
        const width = stage.clientWidth || 640;
        const height = stage.clientHeight || 420;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      }

      function publishCamera() {
        if (!controls) return;
        const distance = camera.position.distanceTo(controls.target);
        setCameraState({
          zoom: Number((90 / distance).toFixed(3)),
          panX: Number(controls.target.x.toFixed(2)),
          panY: Number(controls.target.z.toFixed(2)),
        });
      }

      function flyTo(position: THREE.Vector3, target: THREE.Vector3, cinematic = false) {
        if (!controls) return;
        window.cancelAnimationFrame(fly);
        const startPos = camera.position.clone();
        const startTarget = controls.target.clone();
        const started = performance.now();
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const duration = reduced ? 120 : cinematic ? 1600 : 1100;
        let path: THREE.CatmullRomCurve3 | null = null;
        if (cinematic && !reduced && startPos.distanceTo(position) > 0.05) {
          const dist = startPos.distanceTo(position);
          const lift = Math.min(16, Math.max(0.18, dist * 0.28));
          const mid1 = startPos.clone().lerp(position, 0.28);
          mid1.y = Math.max(startPos.y, position.y) + lift;
          const mid2 = startPos.clone().lerp(position, 0.8);
          mid2.y = position.y + lift * 0.42;
          path = new THREE.CatmullRomCurve3(
            [startPos.clone(), mid1, mid2, position.clone()],
            false,
            "centripetal",
          );
        }
        const step = () => {
          if (!controls) return;
          const t = Math.min(1, Math.max(0, (performance.now() - started) / duration));
          const eased = 1 - (1 - t) ** 3;
          if (path) camera.position.copy(path.getPointAt(eased));
          else camera.position.lerpVectors(startPos, position, eased);
          controls.target.lerpVectors(startTarget, target, eased);
          controls.update();
          publishCamera();
          if (t < 1) fly = window.requestAnimationFrame(step);
        };
        fly = window.requestAnimationFrame(step);
      }

      function updateLabels() {
        const layer = labelsRef.current;
        if (!layer || !renderer) return;
        const width = stage.clientWidth || 640;
        const height = stage.clientHeight || 420;
        const chapter = HAWAII_CHAPTERS.find((item) => item.id === chapterRef.current);
        const placed: { left: number; right: number; top: number; bottom: number }[] = [];
        const candidates: {
          label: HTMLButtonElement;
          x: number;
          y: number;
          selected: boolean;
          priority: number;
        }[] = [];
        for (const location of pins) {
          const label = layer.querySelector<HTMLButtonElement>(`[data-location-id="${location.id}"]`);
          if (!label) continue;
          const point = toWorld(location.lat, location.lng);
          const ground = sampleHeight(heights, location.lat, location.lng) * METERS_TO_WORLD;
          const world = new THREE.Vector3(point.x, ground + 1.5, point.z);
          const projected = world.project(camera);
          const onScreen =
            projected.z > -1 &&
            projected.z < 1 &&
            projected.x > -1.15 &&
            projected.x < 1.15 &&
            projected.y > -1.15 &&
            projected.y < 1.15;
          const inChapter = !chapter?.areas || chapter.areas.includes(location.area);
          const selected = location.id === activeRef.current;
          const show = onScreen && !shownTrailId && (inChapter || selected || chapterRef.current === "all" || chapterRef.current === "hawaii");
          label.classList.toggle("is-hidden", !show);
          label.classList.toggle("is-selected", selected);
          label.classList.toggle("is-muted", Boolean(chapter?.areas) && !inChapter);
          if (!show) continue;
          const x = (projected.x * 0.5 + 0.5) * width;
          const y = (-projected.y * 0.5 + 0.5) * height;
          if (x < 336 || x > width - 24 || y < 28 || y > height - 28) {
            label.classList.add("is-hidden");
            continue;
          }
          candidates.push({
            label,
            x,
            y,
            selected,
            priority: selected ? 3 : inChapter ? 2 : 1,
          });
        }
        candidates.sort((a, b) => b.priority - a.priority || a.y - b.y);
        for (const candidate of candidates) {
          const w = candidate.label.offsetWidth || 140;
          const h = candidate.label.offsetHeight || 28;
          let shift = 0;
          const rectAt = (offset: number) => ({
            left: candidate.x - w / 2 - 4,
            right: candidate.x + w / 2 + 4,
            top: candidate.y - offset - h - 10,
            bottom: candidate.y - offset - 6,
          });
          const hits = (rect: { left: number; right: number; top: number; bottom: number }) =>
            placed.some((item) => rect.left < item.right && rect.right > item.left && rect.top < item.bottom && rect.bottom > item.top);
          let rect = rectAt(shift);
          while (hits(rect) && shift < 150) {
            shift += 6;
            rect = rectAt(shift);
          }
          if (hits(rect) && !candidate.selected) {
            candidate.label.classList.add("is-hidden");
            continue;
          }
          placed.push(rect);
          candidate.label.classList.remove("is-hidden");
          candidate.label.classList.toggle("has-leader", shift > 6);
          candidate.label.style.setProperty("--leader", `${shift + 10}px`);
          candidate.label.style.transform = `translate(${candidate.x}px, ${candidate.y - shift}px) translate(-50%, calc(-100% - 10px))`;
        }
      }

      function lookAtPlace(location: Location) {
        const record = trailFor(location.id);
        if (record) {
          const bounds = trailBounds(record, heights);
          const center = bounds.getCenter(new THREE.Vector3());
          const size = bounds.getSize(new THREE.Vector3());
          const span = Math.max(size.x, size.z, 0.03);
          const dist = Math.max(0.11, span * 3.15);
          showTrail(location.id);
          flyTo(
            new THREE.Vector3(center.x + dist * 0.2, center.y + dist * 1.08, center.z + dist * 0.34),
            new THREE.Vector3(center.x, center.y, center.z),
            true,
          );
          return;
        }
        const point = toWorld(location.lat, location.lng);
        const ground = sampleHeight(heights, location.lat, location.lng) * METERS_TO_WORLD;
        const close = TRAIL_KINDS.has(location.kind);
        const dist = close ? 2.8 : 7.2;
        showTrail(null);
        flyTo(
          new THREE.Vector3(point.x + dist * 0.35, ground + dist * 0.62, point.z + dist * 0.78),
          new THREE.Vector3(point.x, ground + 0.15, point.z),
          true,
        );
      }

      function focusChapter(chapter: HawaiiChapter) {
        showTrail(null);
        if (chapter.focus.kind === "home") {
          flyTo(home.position.clone(), home.target.clone(), true);
          return;
        }
        if (chapter.focus.kind === "hawaii") {
          const point = toWorld(19.72, -155.52);
          flyTo(
            new THREE.Vector3(point.x + 3, 26, point.z - 24),
            new THREE.Vector3(point.x, 4.2, point.z + 2),
            true,
          );
          return;
        }
        if (chapter.focus.kind === "kohala") {
          const coast = toWorld(20.2, -155.78);
          const inland = toWorld(20.12, -155.7);
          const ground = sampleHeight(heights, 20.16, -155.74) * METERS_TO_WORLD;
          flyTo(
            new THREE.Vector3(coast.x - 1.6, ground + 3.8, coast.z - 5.4),
            new THREE.Vector3(inland.x, ground + 0.5, inland.z),
            true,
          );
          return;
        }
        const point = toWorld(chapter.focus.lat, chapter.focus.lng);
        const ground = sampleHeight(heights, chapter.focus.lat, chapter.focus.lng) * METERS_TO_WORLD;
        flyTo(
          new THREE.Vector3(
            point.x + chapter.focus.distance * 0.42,
            ground + chapter.focus.height,
            point.z + chapter.focus.distance * 0.78,
          ),
          new THREE.Vector3(point.x, ground + 0.2, point.z),
          true,
        );
      }

      function onPointerDown(event: PointerEvent) {
        down = { x: event.clientX, y: event.clientY };
      }

      function onPointerUp(event: PointerEvent) {
        if (!renderer) return;
        const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
        if (moved > 5) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects([...pinById.values()], false);
        const id = hits[0]?.object.userData.locationId as string | undefined;
        if (id) onSelectRef.current(id);
      }

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("pointerup", onPointerUp);

      observer = new ResizeObserver(resize);
      observer.observe(stage);
      resize();

      const tick = () => {
        controls?.update();
        if (controls) {
          const dist = camera.position.distanceTo(controls.target);
          const scale = Math.min(1.15, Math.max(0.08, dist / 26));
          for (const mesh of pinMeshes) mesh.scale.setScalar(scale);
        }
        updateLabels();
        renderer?.render(scene, camera);
        frame = window.requestAnimationFrame(tick);
      };
      tick();
      publishCamera();
      controls.addEventListener("change", publishCamera);

      apiRef.current = {
        zoom: (factor) => {
          if (!controls) return;
          const offset = camera.position.clone().sub(controls.target);
          offset.multiplyScalar(factor);
          camera.position.copy(controls.target).add(offset);
          controls.update();
          publishCamera();
        },
        reset: () => {
          if (!controls) return;
          showTrail(null);
          flyTo(home.position.clone(), home.target.clone());
        },
        focusHawaii: () => {
          if (!controls) return;
          showTrail(null);
          const point = toWorld(19.72, -155.52);
          flyTo(
            new THREE.Vector3(point.x + 3, 26, point.z - 24),
            new THREE.Vector3(point.x, 4.2, point.z + 2),
          );
        },
        focusKohala: () => {
          if (!controls) return;
          const coast = toWorld(20.2, -155.78);
          const inland = toWorld(20.12, -155.7);
          const ground = sampleHeight(heights, 20.16, -155.74) * METERS_TO_WORLD;
          showTrail(null);
          flyTo(
            new THREE.Vector3(coast.x - 1.6, ground + 3.8, coast.z - 5.4),
            new THREE.Vector3(inland.x, ground + 0.5, inland.z),
          );
        },
        focusPlace: (id: string) => {
          const location = pins.find((item) => item.id === id);
          if (location) lookAtPlace(location);
        },
        focusChapter: (id: string) => {
          const chapter = HAWAII_CHAPTERS.find((item) => item.id === id);
          if (chapter) focusChapter(chapter);
        },
      };

      if (focusRef.current) {
        const location = pins.find((item) => item.id === focusRef.current);
        if (location) lookAtPlace(location);
      }

      setReady(true);

      activeWatch = window.setInterval(() => {
        rebuildPins();
      }, 400);

      return () => {
        renderer?.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer?.domElement.removeEventListener("pointerup", onPointerUp);
      };
    }

    let removeListeners: (() => void) | undefined;
    void start().then((cleanup) => {
      removeListeners = cleanup;
    });

    return () => {
      cancelled = true;
      window.clearInterval(activeWatch);
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(fly);
      observer?.disconnect();
      controls?.dispose();
      removeListeners?.();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentElement === stage) {
          stage.removeChild(renderer.domElement);
        }
      }
      apiRef.current = null;
      setReady(false);
    };
  }, [pins]);

  useEffect(() => {
    if (!ready || !focusId) return;
    apiRef.current?.focusPlace(focusId);
  }, [focusId, ready]);

  useEffect(() => {
    if (!ready || focusId) return;
    apiRef.current?.focusChapter(chapterId);
  }, [chapterId, focusId, ready]);

  const active = pins.find((location) => location.id === activeId);

  return (
    <figure
      className="island-map"
      data-view={failed ? "fallback" : "3d-terrain"}
      data-pin-count={pins.length}
      data-zoom={cameraState.zoom}
      data-pan-x={cameraState.panX}
      data-pan-y={cameraState.panY}
      data-trail={trailName ?? ""}
      data-focus={focusId ?? ""}
      data-chapter={chapterId}
    >
      <div className="map-stage" ref={mountRef}>
        {failed ? <p className="map-fallback">This browser could not start the 3D terrain view.</p> : null}
        <div className="map-labels" ref={labelsRef}>
          {pins.map((location) => (
            <button
              key={location.id}
              type="button"
              className="marker-label"
              data-location-id={location.id}
              onClick={() => onSelect(location.id)}
            >
              <span>{location.name}</span>
              <small>{location.kind}</small>
            </button>
          ))}
        </div>
        <div className="map-controls" aria-label="Map controls">
          <button type="button" onClick={() => apiRef.current?.zoom(0.82)} aria-label="Zoom in">
            +
          </button>
          <button type="button" onClick={() => apiRef.current?.zoom(1.22)} aria-label="Zoom out">
            −
          </button>
        </div>
        <aside className="mini-map" aria-label="Mini map of the Hawaiian islands">
          <svg viewBox="0 0 120 80" role="img" aria-label="Island outlines and place pins">
            {islands.islands.map((island) => (
              <path key={island.id} className="mini-map__land" d={`${islandPath(island.ring)} Z`} />
            ))}
            {pins.map((location) => {
              const point = miniPoint(location.lat, location.lng);
              return (
                <circle
                  key={location.id}
                  className={location.id === activeId ? "mini-point is-active" : "mini-point"}
                  cx={point.x}
                  cy={point.y}
                  r={location.id === activeId ? 2.4 : 1.6}
                />
              );
            })}
          </svg>
          <p>Hawaiʻi</p>
        </aside>
        {activeTrail ? <TrailInset trail={activeTrail} /> : null}
      </div>
      <figcaption>
        {pins.length} places on the island terrain, including Maunakea, Mauna Loa, and the Kohala cliffs.
        Drag to pan, right-drag to tilt, scroll or use the buttons to zoom.
        {trailName ? ` Showing ${trailName}.` : ""}
        {active ? ` Selected: ${active.name}.` : ""}
      </figcaption>
    </figure>
  );
}
