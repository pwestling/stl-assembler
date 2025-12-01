import { parseStl } from "./stlLoader";
import type { Joint, Part } from "./parts";
import { isBallSocketJoint, createBallSocketJoint } from "./parts";

const DB_NAME = "stl-joint-assembler";
const DB_VERSION = 1;
const PROJECT_STORE = "project";
const STLS_STORE = "stlBlobs";
const PROJECT_KEY = "current";

export interface ProjectState {
  parts: Part[];
  joints: Joint[];
  selectedPartId: string | null;
  selectedConnectorId: string | null;
}

interface SnapshotPart {
  id: string;
  name: string;
  triangleCount: number;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  connectors?: Part["connectors"];
  stlBlobKey: string;
}

interface SnapshotJointV1 {
  id: string;
  ballConnectorId: string;
  socketConnectorId: string;
  offset: number;
  twistDeg: number;
}

interface SnapshotJointV2 {
  id: string;
  type: "ball-socket" | "face-face";
  ballConnectorId?: string;
  socketConnectorId?: string;
  faceAConnectorId?: string;
  faceBConnectorId?: string;
  offset?: number;
  offsetNormal?: number;
  slideX?: number;
  slideY?: number;
  twistDeg: number;
}

type SnapshotJoint = SnapshotJointV1 | SnapshotJointV2;

interface ProjectSnapshot {
  version: 1;
  parts: SnapshotPart[];
  joints: SnapshotJoint[];
  selectedPartId: string | null;
  selectedConnectorId: string | null;
}

export interface ProjectSaveContext {
  state: ProjectState;
  partStlBuffers: Map<string, ArrayBuffer>;
}

export interface LoadedProject {
  parts: Part[];
  joints: Joint[];
  selectedPartId: string | null;
  selectedConnectorId: string | null;
  partStlBuffers: Map<string, ArrayBuffer>;
}

export function serializeProject(
  context: ProjectSaveContext,
): ProjectSnapshot {
  const { state, partStlBuffers } = context;

  const parts: SnapshotPart[] = [];

  for (const part of state.parts) {
    const buffer = partStlBuffers.get(part.id);
    if (!buffer) {
      continue;
    }

    parts.push({
      id: part.id,
      name: part.name,
      triangleCount: part.triangleCount,
      position: {
        x: part.position.x,
        y: part.position.y,
        z: part.position.z,
      },
      rotation: {
        x: part.rotation.x,
        y: part.rotation.y,
        z: part.rotation.z,
      },
      connectors: part.connectors ? [...part.connectors] : undefined,
      stlBlobKey: createStlBlobKey(part.id),
    });
  }

  const joints: SnapshotJoint[] = state.joints.map((joint) => {
    if (isBallSocketJoint(joint)) {
      // Save as v2 format
      return {
        id: joint.id,
        type: "ball-socket" as const,
        ballConnectorId: joint.ballConnectorId,
        socketConnectorId: joint.socketConnectorId,
        offset: joint.offset,
        twistDeg: joint.twistDeg,
      };
    } else {
      // Face-face joint
      return {
        id: joint.id,
        type: "face-face" as const,
        faceAConnectorId: joint.faceAConnectorId,
        faceBConnectorId: joint.faceBConnectorId,
        offsetNormal: joint.offsetNormal,
        slideX: joint.slideX,
        slideY: joint.slideY,
        twistDeg: joint.twistDeg,
      };
    }
  });

  return {
    version: 1,
    parts,
    joints,
    selectedPartId: state.selectedPartId,
    selectedConnectorId: state.selectedConnectorId,
  };
}

export function deserializeProject(
  snapshot: ProjectSnapshot,
  stlBuffers: Map<string, ArrayBuffer>,
): LoadedProject {
  const parts: Part[] = [];
  const partBuffers = new Map<string, ArrayBuffer>();

  for (const snapshotPart of snapshot.parts) {
    const bufferKey = snapshotPart.stlBlobKey;
    const partId = snapshotPart.id;
    const buffer = stlBuffers.get(bufferKey);
    if (!buffer) {
      continue;
    }

    const loaded = parseStl(buffer);

    parts.push({
      id: partId,
      name: snapshotPart.name,
      geometry: loaded.geometry,
      triangleCount: snapshotPart.triangleCount,
      position: {
        x: snapshotPart.position.x,
        y: snapshotPart.position.y,
        z: snapshotPart.position.z,
      },
      rotation: {
        x: snapshotPart.rotation.x,
        y: snapshotPart.rotation.y,
        z: snapshotPart.rotation.z,
      },
      connectors: snapshotPart.connectors
        ? [...snapshotPart.connectors]
        : undefined,
    });

    partBuffers.set(partId, buffer);
  }

  const joints: Joint[] = snapshot.joints.map((snapshotJoint) => {
    // Handle v1 format (no type field)
    if (!('type' in snapshotJoint)) {
      return createBallSocketJoint({
        id: snapshotJoint.id,
        ballConnectorId: snapshotJoint.ballConnectorId,
        socketConnectorId: snapshotJoint.socketConnectorId,
        offset: snapshotJoint.offset,
        twistDeg: snapshotJoint.twistDeg,
      });
    }
    
    // Handle v2 format
    if (snapshotJoint.type === 'ball-socket') {
      return createBallSocketJoint({
        id: snapshotJoint.id,
        ballConnectorId: snapshotJoint.ballConnectorId!,
        socketConnectorId: snapshotJoint.socketConnectorId!,
        offset: snapshotJoint.offset!,
        twistDeg: snapshotJoint.twistDeg,
      });
    } else {
      // Face-face joint
      return {
        id: snapshotJoint.id,
        type: "face-face",
        faceAConnectorId: snapshotJoint.faceAConnectorId!,
        faceBConnectorId: snapshotJoint.faceBConnectorId!,
        offsetNormal: snapshotJoint.offsetNormal!,
        slideX: snapshotJoint.slideX!,
        slideY: snapshotJoint.slideY!,
        twistDeg: snapshotJoint.twistDeg,
      };
    }
  });

  return {
    parts,
    joints,
    selectedPartId: snapshot.selectedPartId,
    selectedConnectorId: snapshot.selectedConnectorId,
    partStlBuffers: partBuffers,
  };
}

export async function saveProject(
  context: ProjectSaveContext,
): Promise<void> {
  if (!hasIndexedDb()) {
    return;
  }

  const snapshot = serializeProject(context);

  if (snapshot.parts.length === 0) {
    await clearStoredProject();
    return;
  }

  const db = await openDatabase();

  try {
    const tx = db.transaction([PROJECT_STORE, STLS_STORE], "readwrite");
    const projectStore = tx.objectStore(PROJECT_STORE);
    const stlStore = tx.objectStore(STLS_STORE);

    for (const part of snapshot.parts) {
      const buffer = context.partStlBuffers.get(part.id);
      if (!buffer) {
        // Skip parts without buffers; serialization already filtered them out.
        // eslint-disable-next-line no-console
        console.warn(
          "Missing STL buffer for part; skipping persistence",
          part.id,
        );
        continue;
      }

      stlStore.put(buffer, part.stlBlobKey);
    }

    projectStore.put(snapshot, PROJECT_KEY);

    await transactionCompleted(tx);
  } finally {
    db.close();
  }
}

export async function loadProject(): Promise<LoadedProject | null> {
  if (!hasIndexedDb()) {
    return null;
  }

  const db = await openDatabase();

  try {
    const tx = db.transaction([PROJECT_STORE, STLS_STORE], "readonly");
    const projectStore = tx.objectStore(PROJECT_STORE);
    const stlStore = tx.objectStore(STLS_STORE);

    const snapshot = (await requestToPromise(
      projectStore.get(PROJECT_KEY),
    )) as ProjectSnapshot | undefined;

    if (!snapshot || snapshot.version !== 1) {
      return null;
    }

    const stlBuffers = new Map<string, ArrayBuffer>();

    for (const part of snapshot.parts) {
      const buffer = (await requestToPromise(
        stlStore.get(part.stlBlobKey),
      )) as ArrayBuffer | undefined;
      if (buffer) {
        stlBuffers.set(part.stlBlobKey, buffer);
      }
    }

    const loaded = deserializeProject(snapshot, stlBuffers);
    return loaded.parts.length > 0 ? loaded : null;
  } finally {
    db.close();
  }
}

async function clearStoredProject(): Promise<void> {
  if (!hasIndexedDb()) {
    return;
  }

  const db = await openDatabase();
  try {
    const tx = db.transaction([PROJECT_STORE, STLS_STORE], "readwrite");
    const projectStore = tx.objectStore(PROJECT_STORE);
    const stlStore = tx.objectStore(STLS_STORE);

    projectStore.delete(PROJECT_KEY);
    stlStore.clear();

    await transactionCompleted(tx);
  } finally {
    db.close();
  }
}

function createStlBlobKey(partId: string): string {
  return `stl-${partId}`;
}

function hasIndexedDb(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return "indexedDB" in window;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECT_STORE)) {
        db.createObjectStore(PROJECT_STORE);
      }
      if (!db.objectStoreNames.contains(STLS_STORE)) {
        db.createObjectStore(STLS_STORE);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error ?? new Error("Failed to open IndexedDB."));
    };
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error("IndexedDB request failed."));
    };
  });
}

function transactionCompleted(
  transaction: IDBTransaction,
): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction failed."));
    transaction.onabort = () =>
      reject(
        transaction.error ??
          new Error("IndexedDB transaction was aborted."),
      );
  });
}

