import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type {
  ConnectorSphere,
  ConnectorSocket,
  FaceConnectorBoundarySample,
  FaceConnectorPlane,
  Part,
} from "./parts";
import { fitSphereToPoints } from "./geometry/fitSphere";
import { fitPlaneNormalToPoints } from "./geometry/fitPlane";
import {
  computeFaceBasisFromNormal,
  fitFacePlaneToPoints,
} from "./geometry/fitFacePlane";

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

interface Viewport3DProps {
  parts: Part[];
  selectedPartId: string | null;
  selectedConnectorId: string | null;
  isAddingBallConnector: boolean;
  onCreateBallConnector: (options: {
    partId: string;
    sphere: ConnectorSphere;
  }) => void;
  isAddingSocketConnector: boolean;
  onCreateSocketConnector: (options: {
    partId: string;
    socket: ConnectorSocket;
  }) => void;
  isAddingFaceConnector: boolean;
  onCreateFaceConnector: (options: {
    partId: string;
    plane: FaceConnectorPlane;
    boundarySamples: FaceConnectorBoundarySample[];
  }) => void;
  facePlaneMaxAngleDeg: number;
}

export interface Viewport3DHandle {
  frameSelectedPart: () => void;
}

const MIN_CONNECTOR_SAMPLES = 4;

const CONNECTOR_SPHERE_GEOMETRY = new THREE.SphereGeometry(1, 16, 12);
const SAMPLE_POINT_GEOMETRY = new THREE.SphereGeometry(0.03, 8, 6);

const SAMPLE_POINT_MATERIAL_BALL = new THREE.MeshStandardMaterial({
  color: 0x00ff99,
  metalness: 0.0,
  roughness: 0.3,
});

const SAMPLE_POINT_MATERIAL_SOCKET = new THREE.MeshStandardMaterial({
  color: 0xff6699,
  metalness: 0.0,
  roughness: 0.3,
});

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(
  (
    {
      parts,
      selectedPartId,
      selectedConnectorId,
      isAddingBallConnector,
      onCreateBallConnector,
      isAddingSocketConnector,
      onCreateSocketConnector,
      isAddingFaceConnector,
      onCreateFaceConnector,
      facePlaneMaxAngleDeg,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const frameIdRef = useRef<number | null>(null);
    const partsGroupRef = useRef<THREE.Group | null>(null);
    const sampleMarkersGroupRef = useRef<THREE.Group | null>(null);
    const faceDebugGroupRef = useRef<THREE.Group | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const raycasterRef = useRef(new THREE.Raycaster());
    const samplesRef = useRef<{
      partId: string;
      mode: "ball" | "socket";
      points: THREE.Vector3[];
    } | null>(null);
    const [samplingStatus, setSamplingStatus] = useState<{
      mode: "ball" | "socket";
      selectedCount: number;
      requiredCount: number;
    } | null>(null);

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
      cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
      controls.target.set(0, 0.5, 0);
      controlsRef.current = controls;

      const grid = new THREE.GridHelper(10, 10);
      scene.add(grid);

      const axes = new THREE.AxesHelper(1.5);
      scene.add(axes);

      const partsGroup = new THREE.Group();
      scene.add(partsGroup);
      partsGroupRef.current = partsGroup;

      const sampleMarkersGroup = new THREE.Group();
      scene.add(sampleMarkersGroup);
      sampleMarkersGroupRef.current = sampleMarkersGroup;

      const faceDebugGroup = new THREE.Group();
      scene.add(faceDebugGroup);
      faceDebugGroupRef.current = faceDebugGroup;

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

        if (sampleMarkersGroupRef.current) {
          sampleMarkersGroupRef.current.clear();
          sampleMarkersGroupRef.current = null;
        }

        if (faceDebugGroupRef.current) {
          faceDebugGroupRef.current.clear();
          faceDebugGroupRef.current = null;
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

      if (part.connectors) {
        for (const connector of part.connectors) {
          if (connector.type === "ball") {
            const connectorMaterial = new THREE.MeshStandardMaterial({
              color: 0xffcc00,
              metalness: 0.0,
              roughness: 0.3,
              transparent: true,
              opacity: 0.9,
            });

            const connectorMesh = new THREE.Mesh(
              CONNECTOR_SPHERE_GEOMETRY,
              connectorMaterial,
            );
            connectorMesh.scale.set(
              connector.sphere.radius,
              connector.sphere.radius,
              connector.sphere.radius,
            );
            connectorMesh.position.set(
              connector.sphere.center.x,
              connector.sphere.center.y,
              connector.sphere.center.z,
            );

            connectorMesh.userData.partId = part.id;
            connectorMesh.userData.connectorId = connector.id;

            mesh.add(connectorMesh);
          } else if (connector.type === "socket") {
            const connectorMaterial = new THREE.MeshStandardMaterial({
              color: 0xff6699,
              metalness: 0.0,
              roughness: 0.3,
              transparent: true,
              opacity: 0.9,
            });

            const connectorMesh = new THREE.Mesh(
              CONNECTOR_SPHERE_GEOMETRY,
              connectorMaterial,
            );
            connectorMesh.scale.set(
              connector.socket.radius,
              connector.socket.radius,
              connector.socket.radius,
            );
            connectorMesh.position.set(
              connector.socket.center.x,
              connector.socket.center.y,
              connector.socket.center.z,
            );

            connectorMesh.userData.partId = part.id;
            connectorMesh.userData.connectorId = connector.id;

            mesh.add(connectorMesh);
          } else if (connector.type === "face") {
            const basis = computeFaceBasisFromNormal(
              connector.plane.normal,
            );
            if (!basis) {
              continue;
            }

            const samples = connector.boundarySamples;
            if (!samples || samples.length === 0) {
              continue;
            }

            let minU = Number.POSITIVE_INFINITY;
            let maxU = Number.NEGATIVE_INFINITY;
            let minV = Number.POSITIVE_INFINITY;
            let maxV = Number.NEGATIVE_INFINITY;

            for (const sample of samples) {
              const dx = sample.x - connector.plane.point.x;
              const dy = sample.y - connector.plane.point.y;
              const dz = sample.z - connector.plane.point.z;

              const u =
                dx * basis.tangent.x +
                dy * basis.tangent.y +
                dz * basis.tangent.z;
              const v =
                dx * basis.bitangent.x +
                dy * basis.bitangent.y +
                dz * basis.bitangent.z;

              if (u < minU) minU = u;
              if (u > maxU) maxU = u;
              if (v < minV) minV = v;
              if (v > maxV) maxV = v;
            }

            const width = Math.max(0.001, maxU - minU);
            const height = Math.max(0.001, maxV - minV);

            const centerU = (minU + maxU) * 0.5;
            const centerV = (minV + maxV) * 0.5;

            const centerLocal = new THREE.Vector3(
              connector.plane.point.x +
                basis.tangent.x * centerU +
                basis.bitangent.x * centerV,
              connector.plane.point.y +
                basis.tangent.y * centerU +
                basis.bitangent.y * centerV,
              connector.plane.point.z +
                basis.tangent.z * centerU +
                basis.bitangent.z * centerV,
            );

            const planeGeometry = new THREE.PlaneGeometry(
              width,
              height,
              1,
              1,
            );
            const planeMaterial = new THREE.MeshBasicMaterial({
              color: 0xffff00,
              transparent: true,
              opacity: 0.7,
              side: THREE.DoubleSide,
              depthWrite: false,
            });

            const planeMesh = new THREE.Mesh(
              planeGeometry,
              planeMaterial,
            );

            const tangentVec = new THREE.Vector3(
              basis.tangent.x,
              basis.tangent.y,
              basis.tangent.z,
            );
            const bitangentVec = new THREE.Vector3(
              basis.bitangent.x,
              basis.bitangent.y,
              basis.bitangent.z,
            );
            const normalVec = new THREE.Vector3(
              basis.normal.x,
              basis.normal.y,
              basis.normal.z,
            );

            const orientation = new THREE.Matrix4().makeBasis(
              tangentVec,
              bitangentVec,
              normalVec,
            );
            planeMesh.position.copy(
              centerLocal
                .clone()
                .add(normalVec.clone().multiplyScalar(-0.1)),
            );
            planeMesh.setRotationFromMatrix(orientation);

            planeMesh.userData.partId = part.id;
            planeMesh.userData.connectorId = connector.id;

            mesh.add(planeMesh);
          }
        }
      }

      partsGroup.add(mesh);
    }

      updateSelectionHighlight(partsGroup, selectedPartId, selectedConnectorId);
    }, [parts, selectedPartId, selectedConnectorId]);

    useImperativeHandle(
    ref,
    () => ({
      frameSelectedPart: () => {
        const partsGroup = partsGroupRef.current;
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (!partsGroup || !camera || !controls) {
          return;
        }

        let targetMesh: THREE.Mesh | null = null;
        partsGroup.traverse((object) => {
          if (
            object instanceof THREE.Mesh &&
            object.userData.partId === selectedPartId
          ) {
            targetMesh = object;
          }
        });

        if (!targetMesh) {
          return;
        }

        const box = new THREE.Box3().setFromObject(targetMesh);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxSize = Math.max(size.x, size.y, size.z);
        const distance =
          maxSize === 0
            ? 2
            : (maxSize * 2.5) /
              Math.tan((camera.fov * Math.PI) / 360);

        const direction = new THREE.Vector3()
          .subVectors(camera.position, controls.target)
          .normalize();
        const newPosition = center
          .clone()
          .add(direction.multiplyScalar(distance));

        controls.target.copy(center);
        camera.position.copy(newPosition);
        camera.updateProjectionMatrix();
        controls.update();
      },
    }),
    [selectedPartId],
  );

    useEffect(() => {
      if (
        !isAddingBallConnector &&
        !isAddingSocketConnector
      ) {
        samplesRef.current = null;
        clearSampleMarkers(sampleMarkersGroupRef);
        setSamplingStatus(null);
      }
    }, [isAddingBallConnector, isAddingSocketConnector]);

    useEffect(() => {
      samplesRef.current = null;
      clearSampleMarkers(sampleMarkersGroupRef);
      clearFaceDebug(faceDebugGroupRef);
      setSamplingStatus(null);
    }, [selectedPartId]);

    function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
  ): void {
    if (
      (!isAddingBallConnector &&
        !isAddingSocketConnector &&
        !isAddingFaceConnector) ||
      !selectedPartId
    ) {
      return;
    }

    const container = containerRef.current;
    const camera = cameraRef.current;
    const partsGroup = partsGroupRef.current;

    if (!container || !camera || !partsGroup) {
      return;
    }

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }

    const pointer = new THREE.Vector2();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = raycasterRef.current;
    raycaster.setFromCamera(pointer, camera);

    const intersects = raycaster.intersectObjects(
      partsGroup.children,
      true,
    );

    let hit: THREE.Intersection | null = null;
    for (const intersection of intersects) {
      const object = intersection.object;
      if (
        object instanceof THREE.Mesh &&
        object.userData.partId === selectedPartId &&
        object.userData.connectorId == null
      ) {
        hit = intersection;
        break;
      }
    }

    if (!hit) {
      return;
    }

    if (isAddingFaceConnector) {
      console.log('Face connector click detected');
      const hitObject = hit.object as THREE.Mesh;
      const geometry = hitObject.geometry;

      if (!(geometry instanceof THREE.BufferGeometry)) {
        console.error('Hit object geometry is not BufferGeometry');
        return;
      }

      const positionAttr = geometry.getAttribute("position");
      const indexAttr = geometry.getIndex();
      const faceIndex =
        typeof hit.faceIndex === "number" ? hit.faceIndex : null;

      if (!positionAttr || faceIndex == null) {
        console.error('Missing position attribute or face index');
        return;
      }
      
      console.log('Face hit detected:', {
        faceIndex,
        hitPoint: hit.point,
        partId: selectedPartId
      });

      const triangleCount = indexAttr
        ? indexAttr.count / 3
        : positionAttr.count / 3;

      // Seed triangle from the actual hit face.
      const seedIndices: number[] = [];
      if (hit.face) {
        seedIndices.push(hit.face.a, hit.face.b, hit.face.c);
      } else {
        const seedBase = faceIndex * 3;
        for (let i = 0; i < 3; i += 1) {
          seedIndices.push(
            indexAttr ? indexAttr.getX(seedBase + i) : seedBase + i,
          );
        }
      }

      const seedP0 = new THREE.Vector3(
        positionAttr.getX(seedIndices[0]),
        positionAttr.getY(seedIndices[0]),
        positionAttr.getZ(seedIndices[0]),
      );
      const seedP1 = new THREE.Vector3(
        positionAttr.getX(seedIndices[1]),
        positionAttr.getY(seedIndices[1]),
        positionAttr.getZ(seedIndices[1]),
      );
      const seedP2 = new THREE.Vector3(
        positionAttr.getX(seedIndices[2]),
        positionAttr.getY(seedIndices[2]),
        positionAttr.getZ(seedIndices[2]),
      );

      const seedEdge1 = seedP1.clone().sub(seedP0);
      const seedEdge2 = seedP2.clone().sub(seedP0);
      const seedNormal = seedEdge1.clone().cross(seedEdge2);
      if (!Number.isFinite(seedNormal.x)) {
        console.error('Invalid seed normal (NaN/Infinity)');
        return;
      }
      const seedLengthSq = seedNormal.lengthSq();
      if (seedLengthSq <= 1e-12) {
        console.error('Degenerate seed triangle (zero area)');
        return;
      }
      seedNormal.normalize();
      
      console.log('Seed triangle:', {
        indices: seedIndices,
        normal: seedNormal,
        maxAngleDeg: facePlaneMaxAngleDeg
      });

      const maxAngleRad = degreesToRadians(facePlaneMaxAngleDeg);
      const minDot = Math.cos(maxAngleRad);
      console.log('Angle tolerance:', {
        maxAngleDeg: facePlaneMaxAngleDeg,
        maxAngleRad,
        minDot
      });

      const localPoints: THREE.Vector3[] = [];
      const boundarySamples: FaceConnectorBoundarySample[] = [];

      // Precompute face normals for all triangles.
      const faceNormals: (THREE.Vector3 | null)[] = new Array(
        triangleCount,
      );
      for (
        let triangleIndex = 0;
        triangleIndex < triangleCount;
        triangleIndex += 1
      ) {
        const triBase = triangleIndex * 3;
        const i0 = indexAttr ? indexAttr.getX(triBase) : triBase;
        const i1 = indexAttr ? indexAttr.getX(triBase + 1) : triBase + 1;
        const i2 = indexAttr ? indexAttr.getX(triBase + 2) : triBase + 2;

        const v0 = new THREE.Vector3(
          positionAttr.getX(i0),
          positionAttr.getY(i0),
          positionAttr.getZ(i0),
        );
        const v1 = new THREE.Vector3(
          positionAttr.getX(i1),
          positionAttr.getY(i1),
          positionAttr.getZ(i1),
        );
        const v2 = new THREE.Vector3(
          positionAttr.getX(i2),
          positionAttr.getY(i2),
          positionAttr.getZ(i2),
        );

        const edge1 = v1.clone().sub(v0);
        const edge2 = v2.clone().sub(v0);
        const normal = edge1.clone().cross(edge2);
        const lengthSq = normal.lengthSq();
        if (lengthSq <= 1e-12) {
          faceNormals[triangleIndex] = null;
        } else {
          normal.normalize();
          faceNormals[triangleIndex] = normal;
        }
      }

      // Build edge-based adjacency: triangles are neighbors if they share an edge.
      // Use vertex positions (not indices) so we still find neighbors even when
      // the STL loader has duplicated vertices along shared edges.
      console.log('Building edge-based adjacency map...');
      const edgeToTriangles = new Map<string, number[]>();
      const registerEdge = (aIndex: number, bIndex: number, tri: number) => {
        const ax = positionAttr.getX(aIndex);
        const ay = positionAttr.getY(aIndex);
        const az = positionAttr.getZ(aIndex);
        const bx = positionAttr.getX(bIndex);
        const by = positionAttr.getY(bIndex);
        const bz = positionAttr.getZ(bIndex);

        const keyA = `${ax},${ay},${az}`;
        const keyB = `${bx},${by},${bz}`;
        const edgeKey =
          keyA < keyB ? `${keyA}|${keyB}` : `${keyB}|${keyA}`;

        let list = edgeToTriangles.get(edgeKey);
        if (!list) {
          list = [];
          edgeToTriangles.set(edgeKey, list);
        }
        list.push(tri);
      };

      for (
        let triangleIndex = 0;
        triangleIndex < triangleCount;
        triangleIndex += 1
      ) {
        const triBase = triangleIndex * 3;
        const i0 = indexAttr ? indexAttr.getX(triBase) : triBase;
        const i1 = indexAttr ? indexAttr.getX(triBase + 1) : triBase + 1;
        const i2 = indexAttr ? indexAttr.getX(triBase + 2) : triBase + 2;

        registerEdge(i0, i1, triangleIndex);
        registerEdge(i1, i2, triangleIndex);
        registerEdge(i2, i0, triangleIndex);
      }

      // Flood-fill from the seed triangle over adjacent faces with aligned normals.
      console.log(`Starting flood-fill from triangle ${faceIndex} (${triangleCount} total triangles)`);
      const visited = new Array<boolean>(triangleCount).fill(false);
      const stack: number[] = [faceIndex];
      visited[faceIndex] = true;
      let processedCount = 0;
      let acceptedCount = 0;

      while (stack.length > 0) {
        const triangleIndex = stack.pop();
        if (triangleIndex == null) {
          break;
        }
        processedCount++;

        const normal = faceNormals[triangleIndex];
        if (!normal) {
          console.log(`Triangle ${triangleIndex} has degenerate normal, skipping`);
          continue;
        }

        const dot = normal.dot(seedNormal);
        const alignment = Math.abs(dot);
        if (!Number.isFinite(alignment) || alignment < minDot) {
          console.log(`Triangle ${triangleIndex} rejected: alignment ${alignment} < minDot ${minDot}`);
          continue;
        }
        acceptedCount++;

        const triBase = triangleIndex * 3;
        const i0 = indexAttr ? indexAttr.getX(triBase) : triBase;
        const i1 = indexAttr ? indexAttr.getX(triBase + 1) : triBase + 1;
        const i2 = indexAttr ? indexAttr.getX(triBase + 2) : triBase + 2;

        const v0 = new THREE.Vector3(
          positionAttr.getX(i0),
          positionAttr.getY(i0),
          positionAttr.getZ(i0),
        );
        const v1 = new THREE.Vector3(
          positionAttr.getX(i1),
          positionAttr.getY(i1),
          positionAttr.getZ(i1),
        );
        const v2 = new THREE.Vector3(
          positionAttr.getX(i2),
          positionAttr.getY(i2),
          positionAttr.getZ(i2),
        );

        localPoints.push(v0, v1, v2);
        boundarySamples.push(
          { x: v0.x, y: v0.y, z: v0.z },
          { x: v1.x, y: v1.y, z: v1.z },
          { x: v2.x, y: v2.y, z: v2.z },
        );

        const edges: [number, number][] = [
          [i0, i1],
          [i1, i2],
          [i2, i0],
        ];

        for (const [e0, e1] of edges) {
          const ax = positionAttr.getX(e0);
          const ay = positionAttr.getY(e0);
          const az = positionAttr.getZ(e0);
          const bx = positionAttr.getX(e1);
          const by = positionAttr.getY(e1);
          const bz = positionAttr.getZ(e1);

          const keyA = `${ax},${ay},${az}`;
          const keyB = `${bx},${by},${bz}`;
          const edgeKey =
            keyA < keyB ? `${keyA}|${keyB}` : `${keyB}|${keyA}`;

          const neighbors = edgeToTriangles.get(edgeKey);
          if (!neighbors) {
            continue;
          }
          console.log(`Edge ${edgeKey} has ${neighbors.length} neighbor(s)`);
          for (const neighbor of neighbors) {
            if (!visited[neighbor]) {
              visited[neighbor] = true;
              stack.push(neighbor);
            }
          }
        }
      }
      
      console.log('Flood-fill complete:', {
        processedCount,
        acceptedCount,
        totalPoints: localPoints.length,
        totalSamples: boundarySamples.length
      });

      // Fallback: ensure we at least include the seed triangle.
      if (localPoints.length < 3) {
        console.warn('Flood-fill found no triangles, using only seed triangle');
        localPoints.length = 0;
        boundarySamples.length = 0;
        localPoints.push(seedP0, seedP1, seedP2);
        boundarySamples.push(
          { x: seedP0.x, y: seedP0.y, z: seedP0.z },
          { x: seedP1.x, y: seedP1.y, z: seedP1.z },
          { x: seedP2.x, y: seedP2.y, z: seedP2.z },
        );
      }

      const samplePoints = localPoints.map((point) => ({
        x: point.x,
        y: point.y,
        z: point.z,
      }));

      const planeFit = fitFacePlaneToPoints(samplePoints);
      if (!planeFit) {
        console.error('Failed to fit plane to points');
        return;
      }
      
      console.log('Face plane fitted:', {
        point: planeFit.point,
        normal: planeFit.normal,
        sampleCount: samplePoints.length
      });

      // Visualize the included triangles in world space for debugging.
      const debugGroup = faceDebugGroupRef.current;
      if (debugGroup && localPoints.length >= 3) {
        clearFaceDebug(faceDebugGroupRef);
        const worldPositions = new Float32Array(localPoints.length * 3);
        for (let i = 0; i < localPoints.length; i += 1) {
          const worldPoint = localPoints[i]
            .clone()
            .applyMatrix4(hitObject.matrixWorld);
          worldPositions[i * 3] = worldPoint.x;
          worldPositions[i * 3 + 1] = worldPoint.y;
          worldPositions[i * 3 + 2] = worldPoint.z;
        }

        const debugGeometry = new THREE.BufferGeometry();
        debugGeometry.setAttribute(
          "position",
          new THREE.BufferAttribute(worldPositions, 3),
        );

        const debugMaterial = new THREE.MeshBasicMaterial({
          color: 0xff00ff,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const debugMesh = new THREE.Mesh(
          debugGeometry,
          debugMaterial,
        );
        debugGroup.add(debugMesh);
      }

      console.log('Creating face connector with boundary samples:', boundarySamples.length);
      onCreateFaceConnector({
        partId: selectedPartId,
        plane: {
          point: {
            x: planeFit.point.x,
            y: planeFit.point.y,
            z: planeFit.point.z,
          },
          normal: {
            x: planeFit.normal.x,
            y: planeFit.normal.y,
            z: planeFit.normal.z,
          },
        },
        boundarySamples,
      });

      return;
    }

      const hitObject = hit.object as THREE.Mesh;
      const worldPoint = hit.point.clone();
      const localPoint = hitObject.worldToLocal(worldPoint);

      const mode: "ball" | "socket" = isAddingBallConnector
      ? "ball"
      : "socket";
      
      console.log(`${mode} connector sample click detected at:`, localPoint);

      const existing = samplesRef.current;
      if (!existing || existing.partId !== selectedPartId) {
        samplesRef.current = {
          partId: selectedPartId,
          mode,
          points: [localPoint],
        };
        clearSampleMarkers(sampleMarkersGroupRef);
        addSampleMarker(sampleMarkersGroupRef, worldPoint, mode);
      } else {
        if (existing.mode !== mode) {
          samplesRef.current = {
            partId: selectedPartId,
            mode,
            points: [localPoint],
          };
          clearSampleMarkers(sampleMarkersGroupRef);
          addSampleMarker(sampleMarkersGroupRef, worldPoint, mode);
        } else {
          existing.points.push(localPoint);
          addSampleMarker(sampleMarkersGroupRef, worldPoint, mode);
        }
      }

      const current = samplesRef.current;
      if (!current) {
        return;
      }

      setSamplingStatus({
        mode: current.mode,
        selectedCount: current.points.length,
        requiredCount: MIN_CONNECTOR_SAMPLES,
      });

      if (current.points.length < MIN_CONNECTOR_SAMPLES) {
        console.log(`Need ${MIN_CONNECTOR_SAMPLES - current.points.length} more sample points`);
        return;
      }

      const samplePoints = current.points.map((point) => ({
        x: point.x,
        y: point.y,
        z: point.z,
      }));

      console.log(`Fitting ${current.mode} to ${samplePoints.length} points...`);
      const fitResult = fitSphereToPoints(samplePoints);

      if (!fitResult) {
        console.error('Failed to fit sphere to points');
        samplesRef.current = null;
        clearSampleMarkers(sampleMarkersGroupRef);
        setSamplingStatus(null);
        return;
      }
      
      console.log('Sphere fit result:', fitResult);

      if (current.mode === "ball") {
        onCreateBallConnector({
          partId: selectedPartId,
          sphere: {
            center: {
              x: fitResult.center.x,
              y: fitResult.center.y,
              z: fitResult.center.z,
            },
            radius: fitResult.radius,
          },
        });
      } else {
        const planeResult = fitPlaneNormalToPoints(samplePoints);
        if (!planeResult) {
          samplesRef.current = null;
          clearSampleMarkers(sampleMarkersGroupRef);
          setSamplingStatus(null);
          return;
        }

        onCreateSocketConnector({
          partId: selectedPartId,
          socket: {
            center: {
              x: fitResult.center.x,
              y: fitResult.center.y,
              z: fitResult.center.z,
            },
            radius: fitResult.radius,
            axis: {
              x: planeResult.normal.x,
              y: planeResult.normal.y,
              z: planeResult.normal.z,
            },
          },
        });
      }

      samplesRef.current = null;
      clearSampleMarkers(sampleMarkersGroupRef);
      setSamplingStatus(null);
    }

    const remainingPoints =
      samplingStatus != null
        ? Math.max(
            0,
            samplingStatus.requiredCount - samplingStatus.selectedCount,
          )
        : 0;
    const isSampling = samplingStatus != null;

    return (
      <div
        ref={containerRef}
        className="viewport-root"
        onPointerDown={handlePointerDown}
      >
        {isSampling && (
          <div className="viewport-sampling-overlay">
            <div>
              <span className="viewport-sampling-overlay-label">
                {samplingStatus.mode === "ball"
                  ? "Ball connector"
                  : "Socket connector"}
              </span>
              {": "}
              {samplingStatus.selectedCount} / {samplingStatus.requiredCount}{" "}
              points selected
              {remainingPoints > 0
                ? ` (${remainingPoints} more needed)`
                : " – ready to fit"}
            </div>
            <div className="viewport-sampling-overlay-hint">
              Click on the selected part to add points.
            </div>
          </div>
        )}
        {!isSampling && isAddingFaceConnector && (
          <div className="viewport-sampling-overlay">
            <div>
              <span className="viewport-sampling-overlay-label">
                Face connector
              </span>
              {": Click on a planar region to define a face connector."}
            </div>
          </div>
        )}
      </div>
    );
  },
);

function clearSampleMarkers(groupRef: React.RefObject<THREE.Group | null>) {
  const group = groupRef.current;
  if (!group) {
    return;
  }

  for (const child of [...group.children]) {
    group.remove(child);
  }
}

function clearFaceDebug(groupRef: React.RefObject<THREE.Group | null>) {
  const group = groupRef.current;
  if (!group) {
    return;
  }

  for (const child of [...group.children]) {
    group.remove(child);
  }
}

function addSampleMarker(
  groupRef: React.RefObject<THREE.Group | null>,
  worldPoint: THREE.Vector3,
  mode: "ball" | "socket",
) {
  const group = groupRef.current;
  if (!group) {
    return;
  }

  const material =
    mode === "ball"
      ? SAMPLE_POINT_MATERIAL_BALL
      : SAMPLE_POINT_MATERIAL_SOCKET;

  const marker = new THREE.Mesh(SAMPLE_POINT_GEOMETRY, material);
  marker.position.copy(worldPoint);
  group.add(marker);
}

function updateSelectionHighlight(
  group: THREE.Group,
  selectedPartId: string | null,
  selectedConnectorId: string | null,
) {
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return;
    }

    const material = object.material;
    const isSelected =
      object.userData.partId === selectedPartId ||
      (selectedConnectorId != null &&
        object.userData.connectorId === selectedConnectorId);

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
