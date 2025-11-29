import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Part } from "./parts";

interface Viewport3DProps {
  parts: Part[];
  selectedPartId: string | null;
}

export function Viewport3D({ parts, selectedPartId }: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const frameIdRef = useRef<number | null>(null);
  const partsGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111);

    const camera = new THREE.PerspectiveCamera(
      60,
      container.clientWidth / container.clientHeight,
      0.1,
      1000,
    );
    camera.position.set(0, 2, 4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.5, 0);

    const grid = new THREE.GridHelper(10, 10);
    scene.add(grid);

    const axes = new THREE.AxesHelper(1.5);
    scene.add(axes);

    const partsGroup = new THREE.Group();
    scene.add(partsGroup);
    partsGroupRef.current = partsGroup;

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(4, 6, 2);
    scene.add(directionalLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const handleResize = () => {
      if (!container) {
        return;
      }
      const { clientWidth, clientHeight } = container;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    };

    window.addEventListener("resize", handleResize);

    const animate = () => {
      controls.update();
      renderer.render(scene, camera);
      frameIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (frameIdRef.current !== null) {
        cancelAnimationFrame(frameIdRef.current);
      }
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      if (partsGroupRef.current) {
        partsGroupRef.current.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            disposeMaterial(object.material);
          }
        });
        partsGroupRef.current.clear();
        partsGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const partsGroup = partsGroupRef.current;
    if (!partsGroup) {
      return;
    }

    for (const child of [...partsGroup.children]) {
      partsGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        disposeMaterial(child.material);
      }
    }

    for (const part of parts) {
      const material = new THREE.MeshStandardMaterial({
        color: 0x3f82ff,
        metalness: 0.1,
        roughness: 0.6,
      });
      const mesh = new THREE.Mesh(part.geometry, material);
      mesh.position.set(part.position.x, part.position.y, part.position.z);
      const rotationInRadians = {
        x: (part.rotation.x * Math.PI) / 180,
        y: (part.rotation.y * Math.PI) / 180,
        z: (part.rotation.z * Math.PI) / 180,
      };
      mesh.rotation.set(
        rotationInRadians.x,
        rotationInRadians.y,
        rotationInRadians.z,
      );
      mesh.userData.partId = part.id;
      partsGroup.add(mesh);
    }

    updateSelectionHighlight(partsGroup, selectedPartId);
  }, [parts, selectedPartId]);

  return <div ref={containerRef} className="viewport-root" />;
}

function updateSelectionHighlight(
  group: THREE.Group,
  selectedPartId: string | null,
) {
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return;
    }

    const material = object.material;
    const isSelected = object.userData.partId === selectedPartId;

    if (Array.isArray(material)) {
      for (const entry of material) {
        applyHighlight(entry, isSelected);
      }
    } else {
      applyHighlight(material, isSelected);
    }
  });
}

function applyHighlight(
  material: THREE.Material,
  isSelected: boolean,
) {
  if (!(material instanceof THREE.MeshStandardMaterial)) {
    return;
  }

  if (isSelected) {
    material.emissive.setHex(0x3f82ff);
    material.emissiveIntensity = 0.6;
  } else {
    material.emissive.setHex(0x000000);
    material.emissiveIntensity = 0;
  }
}

function disposeMaterial(material: THREE.Material | THREE.Material[]) {
  if (Array.isArray(material)) {
    for (const entry of material) {
      entry.dispose();
    }
    return;
  }

  material.dispose();
}
