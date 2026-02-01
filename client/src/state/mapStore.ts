import { create } from 'zustand';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@xyflow/react';
import { nanoid } from 'nanoid';
import {
  FunctionLockMapSchema,
  type FunctionLockMap,
  type MapNode,
} from '../../../shared/mapSchema';

export type FLMNode = Node<Record<string, unknown>>;
export type FLMEdge = Edge;

function toApiMap(nodes: FLMNode[], edges: FLMEdge[]): FunctionLockMap {
  return FunctionLockMapSchema.parse({
    version: 1,
    updatedAt: new Date().toISOString(),
    nodes: nodes.map((n: FLMNode) => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
    })),
    edges: edges.map((e: FLMEdge) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type,
      label: typeof e.label === 'string' ? e.label : undefined,
    })),
  });
}

function fromApiMap(map: FunctionLockMap): { nodes: FLMNode[]; edges: FLMEdge[] } {
  return {
    nodes: map.nodes.map((n) => ({
      id: n.id,
      type: n.type ?? 'default',
      position: n.position,
      data: n.data,
    })),
    edges: map.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type ?? 'default',
      label: e.label,
    })),
  };
}

type MapState = {
  nodes: FLMNode[];
  edges: FLMEdge[];
  selectedNodeId: string | null;
  status: 'idle' | 'loading' | 'saving' | 'error';
  error?: string;

  loadMap: () => Promise<void>;
  saveMap: () => Promise<void>;

  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;

  addNode: (kind: MapNode['data']['kind']) => void;
  validate: () => { ok: true } | { ok: false; error: string };
  setSelectedNodeId: (id: string | null) => void;
  updateSelectedNodeData: (patch: Partial<MapNode['data']>) => void;
};

export const useMapStore = create<MapState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  status: 'idle',

  loadMap: async () => {
    set({ status: 'loading', error: undefined });
    try {
      const res = await fetch('/api/map');
      if (!res.ok) throw new Error(`GET /api/map failed: ${res.status}`);
      const json = await res.json();
      const map = FunctionLockMapSchema.parse(json);
      const { nodes, edges } = fromApiMap(map);
      set({ nodes, edges, status: 'idle', selectedNodeId: null });
    } catch (err: any) {
      set({ status: 'error', error: err?.message ?? String(err) });
    }
  },

  saveMap: async () => {
    // Block save if invalid (strict Zod schema)
    const validation = get().validate();
    if (!validation.ok) {
      set({ status: 'error', error: validation.error });
      return;
    }

    set({ status: 'saving', error: undefined });
    try {
      const { nodes, edges } = get();
      const payload = toApiMap(nodes, edges);
      const res = await fetch('/api/map', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`POST /api/map failed: ${res.status} ${text}`);
      }
      set({ status: 'idle' });
    } catch (err: any) {
      set({ status: 'error', error: err?.message ?? String(err) });
    }
  },

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    set({ edges: addEdge({ ...connection, id: nanoid(), type: 'default' }, get().edges) });
  },

  addNode: (kind) => {
    const id = nanoid();
    const label =
      kind === 'function'
        ? 'New function'
        : kind === 'lock'
          ? 'New lock'
          : kind === 'contract'
            ? 'New contract'
            : kind === 'adr'
              ? 'New ADR'
              : 'Note';
    const newNode: FLMNode = {
      id,
      type: 'default',
      position: { x: 80, y: 80 },
      data: { label, kind },
    };
    set({ nodes: [...get().nodes, newNode], selectedNodeId: id });
  },

  validate: () => {
    try {
      const { nodes, edges } = get();
      toApiMap(nodes, edges);
      return { ok: true } as const;
    } catch (err: any) {
      return { ok: false, error: err?.message ?? String(err) } as const;
    }
  },

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  updateSelectedNodeData: (patch) => {
    const { selectedNodeId, nodes } = get();
    if (!selectedNodeId) return;
    set({
      nodes: nodes.map((n) =>
        n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n,
      ),
    });
  },
}));
