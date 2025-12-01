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
  ConnectorFace,
  Part,
} from "./parts";
import { fitSphereToPoints } from "./geometry/fitSphere";
import { fitPlaneNormalToPoints } from "./geometry/fitPlane";
import { detectFaceRegion } from "./geometry/detectFaceRegion";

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
    face: ConnectorFace;
  }) => void;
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

const SAMPLE_POINT_MATERIAL_FACE = new THREE.MeshStandardMaterial({
  color: 0x6699ff,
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
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const frameIdRef = useRef<number | null>(null);
    const partsGroupRef = useRef<THREE.Group | null>(null);
    const sampleMarkersGroupRef = useRef<THREE.Group | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const raycasterRef = useRef(new THREE.Raycaster());
    const samplesRef = useRef<{
      partId: string;
      mode: "ball" | "socket" | "face";
      points: THREE.Vector3[];
      triangleIndex?: number;
    } | null>(null);
    const [samplingStatus, setSamplingStatus] = useState<{
      mode: "ball" | "socket" | "face";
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
            // Create face connector visualization
            const connectorMaterial = new THREE.MeshStandardMaterial({
              color: 0x6699ff,
              metalness: 0.0,
              roughness: 0.3,
              transparent: true,
              opacity: 0.7,
              side: THREE.DoubleSide,
            });

            // Create geometry for the face
            let faceGeometry: THREE.BufferGeometry;
            
            if (connector.face.boundaryPoints && connector.face.boundaryPoints.length > 2) {
              // Create a shape from boundary points
              const shape = new THREE.Shape();
              const normal = new THREE.Vector3(
                connector.face.normal.x,
                connector.face.normal.y,
                connector.face.normal.z,
              );
              
              // Project boundary points onto a 2D plane perpendicular to normal
              const basis1 = new THREE.Vector3();
              const basis2 = new THREE.Vector3();
              
              // Create orthogonal basis vectors
              if (Math.abs(normal.x) < 0.9) {
                basis1.crossVectors(new THREE.Vector3(1, 0, 0), normal).normalize();
              } else {
                basis1.crossVectors(new THREE.Vector3(0, 1, 0), normal).normalize();
              }
              basis2.crossVectors(normal, basis1);
              
              const center = new THREE.Vector3(
                connector.face.point.x,
                connector.face.point.y,
                connector.face.point.z,
              );
              
              // Project points onto 2D plane
              const points2D = connector.face.boundaryPoints.map(p => {
                const point3D = new THREE.Vector3(p.x, p.y, p.z).sub(center);
                return new THREE.Vector2(
                  point3D.dot(basis1),
                  point3D.dot(basis2)
                );
              });
              
              // Create shape from 2D points
              shape.moveTo(points2D[0].x, points2D[0].y);
              for (let i = 1; i < points2D.length; i++) {
                shape.lineTo(points2D[i].x, points2D[i].y);
              }
              shape.closePath();
              
              faceGeometry = new THREE.ShapeGeometry(shape);
              
              // Transform geometry back to 3D
              const matrix = new THREE.Matrix4();
              matrix.makeBasis(basis1, basis2, normal);
              matrix.setPosition(center);
              faceGeometry.applyMatrix4(matrix);
            } else {
              // Fallback to simple plane
              const planeSize = 20;
              faceGeometry = new THREE.PlaneGeometry(planeSize, planeSize);
            }
            
            const faceMesh = new THREE.Mesh(faceGeometry, connectorMaterial);
            
            // Only position and orient if using fallback plane
            if (!connector.face.boundaryPoints || connector.face.boundaryPoints.length <= 2) {
              faceMesh.position.set(
                connector.face.point.x,
                connector.face.point.y,
                connector.face.point.z,
              );
              
              const normal = new THREE.Vector3(
                connector.face.normal.x,
                connector.face.normal.y,
                connector.face.normal.z,
              );
              const quaternion = new THREE.Quaternion();
              quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
              faceMesh.setRotationFromQuaternion(quaternion);
            }
            
            faceMesh.userData.partId = part.id;
            faceMesh.userData.connectorId = connector.id;
            
            mesh.add(faceMesh);
            
            // Add normal arrow
            const arrowLength = 30;
            const normal = new THREE.Vector3(
              connector.face.normal.x,
              connector.face.normal.y,
              connector.face.normal.z,
            );
            const arrowHelper = new THREE.ArrowHelper(
              normal,
              new THREE.Vector3(
                connector.face.point.x,
                connector.face.point.y,
                connector.face.point.z,
              ),
              arrowLength,
              0x6699ff,
              arrowLength * 0.3,
              arrowLength * 0.2
            );
            arrowHelper.userData.partId = part.id;
            arrowHelper.userData.connectorId = connector.id;
            
            mesh.add(arrowHelper);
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
      if (!isAddingBallConnector && !isAddingSocketConnector && !isAddingFaceConnector) {
        samplesRef.current = null;
        clearSampleMarkers(sampleMarkersGroupRef);
        setSamplingStatus(null);
      }
    }, [isAddingBallConnector, isAddingSocketConnector, isAddingFaceConnector]);

    useEffect(() => {
      samplesRef.current = null;
      clearSampleMarkers(sampleMarkersGroupRef);
      setSamplingStatus(null);
    }, [selectedPartId]);

    function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
  ): void {
    if (
      (!isAddingBallConnector && !isAddingSocketConnector && !isAddingFaceConnector) ||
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
        object.userData.partId === selectedPartId
      ) {
        hit = intersection;
        break;
      }
    }

    if (!hit) {
      return;
    }

      const hitObject = hit.object as THREE.Mesh;
      const worldPoint = hit.point.clone();
      const localPoint = hitObject.worldToLocal(worldPoint);

      const mode: "ball" | "socket" | "face" = isAddingBallConnector
      ? "ball"
      : isAddingSocketConnector
      ? "socket"
      : "face";

      // Handle face connector creation separately
      if (mode === "face") {
        const geometry = hitObject.geometry as THREE.BufferGeometry;
        const faceIndex = hit.faceIndex;
        
        if (faceIndex === undefined) {
          return;
        }
        
        // Detect the face region from the clicked triangle
        // faceIndex is the index of the vertex in the face (0, 1, or 2)
        // We need the actual face/triangle index
        const triangleIndex = Math.floor(faceIndex / 3);
        const faceResult = detectFaceRegion(geometry, triangleIndex, 5);
        
        if (!faceResult) {
          return;
        }
        
        // Convert boundary points to object space
        const boundaryPoints = faceResult.boundaryPoints.map(p => ({
          x: p.x,
          y: p.y,
          z: p.z,
        }));
        
        onCreateFaceConnector({
          partId: selectedPartId,
          face: {
            point: {
              x: faceResult.plane.point.x,
              y: faceResult.plane.point.y,
              z: faceResult.plane.point.z,
            },
            normal: {
              x: faceResult.plane.normal.x,
              y: faceResult.plane.normal.y,
              z: faceResult.plane.normal.z,
            },
            boundaryPoints: boundaryPoints.length > 0 ? boundaryPoints : undefined,
          },
        });
        
        return;
      }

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
        return;
      }

      const samplePoints = current.points.map((point) => ({
        x: point.x,
        y: point.y,
        z: point.z,
      }));

      const fitResult = fitSphereToPoints(samplePoints);

      if (!fitResult) {
        samplesRef.current = null;
        clearSampleMarkers(sampleMarkersGroupRef);
        setSamplingStatus(null);
        return;
      }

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
                  : samplingStatus.mode === "socket"
                  ? "Socket connector"
                  : "Face connector"}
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

function addSampleMarker(
  groupRef: React.RefObject<THREE.Group | null>,
  worldPoint: THREE.Vector3,
  mode: "ball" | "socket" | "face",
) {
  const group = groupRef.current;
  if (!group) {
    return;
  }

  const material =
    mode === "ball"
      ? SAMPLE_POINT_MATERIAL_BALL
      : mode === "socket"
      ? SAMPLE_POINT_MATERIAL_SOCKET
      : SAMPLE_POINT_MATERIAL_FACE;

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
    const isSelected =
      object.userData.partId === selectedPartId ||
      (selectedConnectorId != null &&
        object.userData.connectorId === selectedConnectorId);

    if (object instanceof THREE.Mesh) {
      const material = object.material;
      if (Array.isArray(material)) {
        for (const entry of material) {
          applyHighlight(entry, isSelected);
        }
      } else {
        applyHighlight(material, isSelected);
      }
    } else if (object instanceof THREE.ArrowHelper && isSelected) {
      // Highlight arrow helper by changing its color
      object.setColor(0xffff00); // Yellow when selected
    } else if (object instanceof THREE.ArrowHelper && !isSelected) {
      // Reset arrow color
      object.setColor(0x6699ff); // Original blue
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
