import type { Joint, Part } from "../parts";

interface PartNeighbor {
  partId: string;
  jointId: string;
}

type PartGraph = Map<string, PartNeighbor[]>;

function buildConnectorToPartIdMap(
  parts: Part[],
): Map<string, string> {
  const map = new Map<string, string>();

  for (const part of parts) {
    if (!part.connectors) {
      continue;
    }
    for (const connector of part.connectors) {
      map.set(connector.id, part.id);
    }
  }

  return map;
}

function buildPartGraph(parts: Part[], joints: Joint[]): PartGraph {
  const connectorToPartId = buildConnectorToPartIdMap(parts);
  const graph: PartGraph = new Map();

  function addEdge(from: string, to: string, jointId: string): void {
    if (from === to) {
      return;
    }
    const neighbors = graph.get(from);
    const edge: PartNeighbor = { partId: to, jointId };
    if (neighbors) {
      neighbors.push(edge);
    } else {
      graph.set(from, [edge]);
    }
  }

  for (const joint of joints) {
    if (joint.type === "ball-socket") {
      const ballPartId = connectorToPartId.get(joint.ballConnectorId);
      const socketPartId = connectorToPartId.get(
        joint.socketConnectorId,
      );
      if (!ballPartId || !socketPartId) {
        continue;
      }
      addEdge(ballPartId, socketPartId, joint.id);
      addEdge(socketPartId, ballPartId, joint.id);
    } else {
      const faceAPartId = connectorToPartId.get(
        joint.faceAConnectorId,
      );
      const faceBPartId = connectorToPartId.get(
        joint.faceBConnectorId,
      );
      if (!faceAPartId || !faceBPartId) {
        continue;
      }
      addEdge(faceAPartId, faceBPartId, joint.id);
      addEdge(faceBPartId, faceAPartId, joint.id);
    }
  }

  return graph;
}

export function jointInvolvesPart(
  parts: Part[],
  joint: Joint,
  partId: string,
): boolean {
  const connectorToPartId = buildConnectorToPartIdMap(parts);

  if (joint.type === "ball-socket") {
    const ballPartId = connectorToPartId.get(joint.ballConnectorId);
    const socketPartId = connectorToPartId.get(
      joint.socketConnectorId,
    );
    return ballPartId === partId || socketPartId === partId;
  }

  const faceAPartId = connectorToPartId.get(joint.faceAConnectorId);
  const faceBPartId = connectorToPartId.get(joint.faceBConnectorId);
  return faceAPartId === partId || faceBPartId === partId;
}

export function getConnectedPartIds(
  parts: Part[],
  joints: Joint[],
  rootPartId: string,
  excludedJointId?: string | null,
): Set<string> {
  const graph = buildPartGraph(parts, joints);
  const visited = new Set<string>();
  const queue: string[] = [];

  visited.add(rootPartId);
  if (!graph.has(rootPartId)) {
    return visited;
  }

  queue.push(rootPartId);

  while (queue.length > 0) {
    const currentId = queue.shift() as string;
    const neighbors = graph.get(currentId) ?? [];

    for (const neighbor of neighbors) {
      if (excludedJointId && neighbor.jointId === excludedJointId) {
        continue;
      }
      if (visited.has(neighbor.partId)) {
        continue;
      }
      visited.add(neighbor.partId);
      queue.push(neighbor.partId);
    }
  }

  return visited;
}

