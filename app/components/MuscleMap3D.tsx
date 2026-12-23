"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

type MuscleMesh = THREE.Mesh<
  THREE.CapsuleGeometry,
  THREE.MeshStandardMaterial
>;

type MuscleMeshEntry<M extends string> = {
  mesh: THREE.Mesh<
    THREE.CapsuleGeometry,
    THREE.MeshStandardMaterial
  >;
  name: M;
  view: "front" | "back";
};

type MusclePart = {
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  length: number;
  tilt?: number;
  view: "front" | "back" | "both";
};

// Base body geometry
const bodyParts = [
  { x: 0, y: 3.25, z: 0, radius: 0.27, length: 0.1 },
  { x: 0, y: 2.9, z: 0, radius: 0.12, length: 0.2 },
  { x: 0, y: 2.15, z: 0, radius: 0.42, length: 0.75 },
  { x: 0, y: 1.35, z: 0, radius: 0.34, length: 0.25 },

  { x: 0.68, y: 1.95, z: 0, radius: 0.13, length: 0.65 },
  { x: 0.84, y: 1.15, z: 0, radius: 0.1, length: 0.7 },

  { x: 0.25, y: 0.55, z: 0, radius: 0.19, length: 0.85 },
  { x: 0.27, y: -0.6, z: 0, radius: 0.13, length: 0.85 },
];

// Front-facing muscles
const frontMuscles: MusclePart[] = [
  {
    name: "Shoulders",
    x: 0.57,
    y: 2.5,
    z: 0.12,
    radius: 0.2,
    length: 0.2,
    view: "front",
  },
  {
    name: "Chest",
    x: 0.22,
    y: 2.35,
    z: 0.34,
    radius: 0.19,
    length: 0.14,
    tilt: 1.4,
    view: "front",
  },
  {
    name: "Abs",
    x: 0.11,
    y: 1.78,
    z: 0.34,
    radius: 0.11,
    length: 0.48,
    view: "front",
  },
  {
    name: "Obliques",
    x: 0.34,
    y: 1.68,
    z: 0.25,
    radius: 0.1,
    length: 0.42,
    tilt: -0.15,
    view: "front",
  },
  {
    name: "Biceps",
    x: 0.68,
    y: 1.98,
    z: 0.12,
    radius: 0.11,
    length: 0.35,
    tilt: 0.18,
    view: "front",
  },
  {
    name: "Forearms",
    x: 0.85,
    y: 1.18,
    z: 0.12,
    radius: 0.12,
    length: 0.42,
    tilt: 0.16,
    view: "front",
  },
  {
    name: "Quads",
    x: 0.26,
    y: 0.6,
    z: 0.15,
    radius: 0.14,
    length: 0.65,
    view: "front",
  },
  {
    name: "Calves",
    x: 0.27,
    y: -0.45,
    z: 0.1,
    radius: 0.11,
    length: 0.42,
    view: "front",
  },
];

// Back-facing muscles
const backMuscles: MusclePart[] = [
  {
    name: "Shoulders",
    x: 0.57,
    y: 2.5,
    z: -0.12,
    radius: 0.2,
    length: 0.2,
    view: "back",
  },
  {
    name: "Triceps",
    x: 0.68,
    y: 1.98,
    z: -0.12,
    radius: 0.11,
    length: 0.42,
    tilt: 0.18,
    view: "back",
  },
  {
    name: "Back",
    x: 0.2,
    y: 2.36,
    z: -0.34,
    radius: 0.19,
    length: 0.3,
    view: "back",
  },
  {
    name: "Lats",
    x: 0.3,
    y: 1.9,
    z: -0.27,
    radius: 0.15,
    length: 0.38,
    tilt: -0.3,
    view: "back",
  },
  {
    name: "Glutes",
    x: 0.2,
    y: 1.18,
    z: -0.25,
    radius: 0.2,
    length: 0.2,
    view: "back",
  },
  {
    name: "Hamstrings",
    x: 0.26,
    y: 0.52,
    z: -0.15,
    radius: 0.13,
    length: 0.62,
    view: "back",
  },
  {
    name: "Calves",
    x: 0.27,
    y: -0.45,
    z: -0.12,
    radius: 0.11,
    length: 0.42,
    view: "back",
  },
];

const MUSCLE_COLORS = {
  inactive: "#cfd6c2",
  light: "#9fb390",
  medium: "#6f8a60",
  heavy: "#3f5c38",
  selected: "#24301f",
  body: "#e6e1d0",
};

function getMuscleColor(
  name: string,
  count: number,
  selectedMuscle: string | null
) {
  if (!name) return MUSCLE_COLORS.body;

  if (name === selectedMuscle) {
    return MUSCLE_COLORS.selected;
  }

  if (count >= 4) return MUSCLE_COLORS.heavy;
  if (count >= 2) return MUSCLE_COLORS.medium;
  if (count >= 1) return MUSCLE_COLORS.light;

  return MUSCLE_COLORS.inactive;
}

export default function MuscleMap3D<M extends string>({
  view,
  muscleCounts,
  selectedMuscle,
  onSelect,
}: {
  view: "front" | "back";
  muscleCounts: Record<M, number>;
  selectedMuscle: M | null;
  onSelect: (muscle: M) => void;
}) {
  const host = useRef<HTMLDivElement>(null);

  const bodyMeshes = useRef<
  THREE.Mesh<
    THREE.CapsuleGeometry,
    THREE.MeshStandardMaterial
  >[]
>([]);
  const muscleMeshes = useRef<MuscleMeshEntry<M>[]>([]);
  const controls = useRef<OrbitControls | null>(null);
  const selectRef = useRef(onSelect);

  // Always use the latest callback without recreating the Three.js scene.
  selectRef.current = onSelect;

  // --------------------------------------------------
  // CREATE THREE.JS SCENE
  // --------------------------------------------------

  useEffect(() => {
    const el = host.current;

    if (!el) return;

    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
      });
    } catch {
      el.textContent = "3D view is not available in this browser.";
      return;
    }

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      32,
      1,
      0.1,
      50
    );

    camera.position.set(0, 1.35, 8.2);
    camera.lookAt(0, 1.25, 0);

    // Lighting
    const ambientLight = new THREE.HemisphereLight(
      0xffffff,
      0x9a9a80,
      2.2
    );

    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(
      0xffffff,
      1.4
    );

    keyLight.position.set(2, 4, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(
      0xffffff,
      0.7
    );

    fillLight.position.set(-3, 2, -4);
    scene.add(fillLight);

    // --------------------------------------------------
    // MATERIALS
    // --------------------------------------------------

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: MUSCLE_COLORS.body,
      roughness: 0.75,
      metalness: 0,
    });

    const muscleMaterial = () =>
      new THREE.MeshStandardMaterial({
        color: MUSCLE_COLORS.inactive,
        roughness: 0.65,
        metalness: 0,
      });

    // --------------------------------------------------
    // BODY MESHES
    // --------------------------------------------------

    bodyMeshes.current = [];

    bodyParts.forEach((part) => {
      const geometry = new THREE.CapsuleGeometry(
        part.radius,
        part.length,
        8,
        20
      );

      const mesh = new THREE.Mesh(
        geometry,
        bodyMaterial.clone()
      );

      mesh.position.set(
        part.x,
        part.y,
        part.z
      );

      // Mirror body parts across the center line.
      if (part.x !== 0) {
        const mirrored = mesh.clone();

        mirrored.position.x = -part.x;

        scene.add(mirrored);
        bodyMeshes.current.push(mirrored);
      }

      scene.add(mesh);
      bodyMeshes.current.push(mesh);
    });

    // --------------------------------------------------
    // MUSCLE MESHES
    // --------------------------------------------------

    muscleMeshes.current = [];

    const allMuscles = [
      ...frontMuscles,
      ...backMuscles,
    ];

    allMuscles.forEach((part) => {
      ([-1, 1] as const).forEach((side: -1 | 1) => {
        const geometry = new THREE.CapsuleGeometry(
          part.radius,
          part.length,
          8,
          20
        );

        const mesh = new THREE.Mesh(
          geometry,
          muscleMaterial()
        );

        mesh.position.set(
          part.x * side,
          part.y,
          part.z
        );

        mesh.rotation.z =
          (part.tilt ?? 0) * side;

        mesh.name = part.name;

        mesh.visible = false;

        scene.add(mesh);

        muscleMeshes.current.push({
  mesh,
  name: part.name as M,
  view: part.view as "front" | "back",
});
      });
    });

    // --------------------------------------------------
    // ORBIT CONTROLS
    // --------------------------------------------------

    const orbit = new OrbitControls(
      camera,
      renderer.domElement
    );

    orbit.target.set(0, 1.25, 0);

    orbit.enableZoom = false;
    orbit.enablePan = false;

    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;

    orbit.minPolarAngle = Math.PI / 2;
    orbit.maxPolarAngle = Math.PI / 2;

    controls.current = orbit;

    // --------------------------------------------------
    // RENDERER
    // --------------------------------------------------

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";

    el.appendChild(renderer.domElement);

    // --------------------------------------------------
    // RESIZE HANDLER
    // --------------------------------------------------

    const resize = new ResizeObserver(() => {
      const width = el.clientWidth;
      const height = el.clientHeight;

      if (!width || !height) return;

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
      );

      renderer.setSize(width, height);

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    });

    resize.observe(el);

    // Initial size
    const initialWidth = el.clientWidth;
    const initialHeight = el.clientHeight;

    if (initialWidth && initialHeight) {
      renderer.setSize(initialWidth, initialHeight);

      camera.aspect = initialWidth / initialHeight;
      camera.updateProjectionMatrix();
    }

    // --------------------------------------------------
    // MUSCLE CLICK DETECTION
    // --------------------------------------------------

    let pointerDownX = 0;
    let pointerDownY = 0;

    const handlePointerDown = (event: globalThis.PointerEvent): void => {
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;

      renderer.domElement.style.cursor = "grabbing";
    };

    const handlePointerUp = (event: globalThis.PointerEvent): void => {
      renderer.domElement.style.cursor = "grab";

      // Ignore actual drag movements.
      const movement = Math.hypot(
        event.clientX - pointerDownX,
        event.clientY - pointerDownY
      );

      if (movement > 6) return;

      const bounds =
        renderer.domElement.getBoundingClientRect();

      if (!bounds.width || !bounds.height) return;

      const pointer = new THREE.Vector2(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();

      raycaster.setFromCamera(pointer, camera);

      // Only test muscle meshes, never the body meshes.
      const visibleMuscles = muscleMeshes.current
        .filter((item) => item.mesh.visible)
        .map((item) => item.mesh);

      const intersections = raycaster.intersectObjects(
        visibleMuscles,
        false
      );

      const hit = intersections[0];

      if (!hit) return;

      const selected = muscleMeshes.current.find(
        (item) => item.mesh === hit.object
      );

      if (selected) {
        selectRef.current(selected.name);
      }
    };

    renderer.domElement.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    renderer.domElement.addEventListener(
      "pointerup",
      handlePointerUp
    );

    // --------------------------------------------------
    // ANIMATION LOOP
    // --------------------------------------------------

    renderer.setAnimationLoop(() => {
      orbit.update();
      renderer.render(scene, camera);
    });

    // --------------------------------------------------
    // CLEANUP
    // --------------------------------------------------

    return () => {
      renderer.setAnimationLoop(null);

      resize.disconnect();

      renderer.domElement.removeEventListener(
        "pointerdown",
        handlePointerDown
      );

      renderer.domElement.removeEventListener(
        "pointerup",
        handlePointerUp
      );

      orbit.dispose();

    bodyMeshes.current.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
        scene.remove(mesh);
      });

      muscleMeshes.current.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
        scene.remove(mesh);
      });

      bodyMeshes.current = [];
      muscleMeshes.current = [];

      bodyMaterial.dispose();

      scene.clear();

      renderer.dispose();
      renderer.domElement.remove();

      controls.current = null;
    };
  }, []);

  // --------------------------------------------------
  // UPDATE MUSCLE COLORS
  // --------------------------------------------------

  useEffect(() => {
  muscleMeshes.current.forEach(({ mesh, name }) => {
    const count = muscleCounts[name as M] ?? 0;

    mesh.material.color.set(
      getMuscleColor(name, count, selectedMuscle)
    );

    mesh.material.needsUpdate = true;
  });
}, [muscleCounts, selectedMuscle]);

  // --------------------------------------------------
  // SWITCH FRONT / BACK
  // --------------------------------------------------

  useEffect(() => {
    muscleMeshes.current.forEach((item) => {
      item.mesh.visible = item.view === view;
    });

    const orbit = controls.current;

    if (!orbit) return;

    const camera = orbit.object;

    // Reset camera to the selected side.
    camera.position.set(
      0,
      1.35,
      view === "front" ? 8.2 : -8.2
    );

    orbit.target.set(0, 1.25, 0);

    orbit.update();
  }, [view]);

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div
      ref={host}
      style={{
        width: "100%",
        height: 440,
        minHeight: 440,
        position: "relative",
        overflow: "hidden",
        cursor: "grab",
        touchAction: "pan-y",
      }}
    />
  );
}