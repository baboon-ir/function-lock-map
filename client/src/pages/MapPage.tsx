import '@xyflow/react/dist/style.css';

import { useEffect, useMemo } from 'react';
import { Background, Controls, MiniMap, ReactFlow, type Node } from '@xyflow/react';
import { useMapStore } from '../state/mapStore';

function NodePalette() {
  const addNode = useMapStore((s) => s.addNode);
  return (
    <div className="m-3 rounded-xl border border-slate-800 bg-slate-900">
      <div className="px-3 py-2.5 border-b border-slate-800 font-semibold">Palette</div>
      <div className="p-3 grid gap-2">
        <button onClick={() => addNode('function')} className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950">
          + Function
        </button>
        <button onClick={() => addNode('lock')} className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950">
          + Lock
        </button>
        <button onClick={() => addNode('contract')} className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950">
          + Contract
        </button>
        <button onClick={() => addNode('adr')} className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950">
          + ADR
        </button>
        <button onClick={() => addNode('note')} className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950">
          + Note
        </button>
      </div>
    </div>
  );
}

function Inspector() {
  const nodes = useMapStore((s) => s.nodes);
  const selectedNodeId = useMapStore((s) => s.selectedNodeId);
  const updateSelectedNodeData = useMapStore((s) => s.updateSelectedNodeData);

  const selected = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  // Store keeps node.data loosely typed; the Zod schema enforces shape at load/save.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = selected?.data ?? {};

  return (
    <div className="m-3 rounded-xl border border-slate-800 bg-slate-900">
      <div className="px-3 py-2.5 border-b border-slate-800 font-semibold">Inspector</div>
      <div className="p-3 grid gap-3">
        {!selected ? (
          <div className="text-slate-400">Select a node to edit.</div>
        ) : (
          <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
            <label>
              <div className="text-xs text-slate-400 mb-1.5">Label</div>
              <input
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                value={data.label ?? ''}
                onChange={(e) => updateSelectedNodeData({ label: e.target.value })}
              />
            </label>

            <label>
              <div className="text-xs text-slate-400 mb-1.5">Kind</div>
              <select
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                value={data.kind ?? 'function'}
                onChange={(e) =>
                  updateSelectedNodeData({
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    kind: e.target.value as any,
                  })
                }
              >
                <option value="function">function</option>
                <option value="lock">lock</option>
                <option value="contract">contract</option>
                <option value="adr">adr</option>
                <option value="note">note</option>
              </select>
            </label>

            <label>
              <div className="text-xs text-slate-400 mb-1.5">Description</div>
              <textarea
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"
                rows={6}
                value={data.description ?? ''}
                onChange={(e) => updateSelectedNodeData({ description: e.target.value })}
              />
            </label>

            <div className="text-xs text-slate-400">
              Note: Save is blocked if the map violates the strict Zod schema (e.g. empty label).
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function MapPage() {
  const nodes = useMapStore((s) => s.nodes);
  const edges = useMapStore((s) => s.edges);
  const status = useMapStore((s) => s.status);
  const error = useMapStore((s) => s.error);

  const loadMap = useMapStore((s) => s.loadMap);
  const saveMap = useMapStore((s) => s.saveMap);

  const onNodesChange = useMapStore((s) => s.onNodesChange);
  const onEdgesChange = useMapStore((s) => s.onEdgesChange);
  const onConnect = useMapStore((s) => s.onConnect);
  const setSelectedNodeId = useMapStore((s) => s.setSelectedNodeId);

  useEffect(() => {
    void loadMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid grid-cols-[260px_1fr_320px] h-full">
      <aside className="border-r border-slate-800 bg-slate-950 overflow-auto">
        <NodePalette />

        <div className="m-3 rounded-xl border border-slate-800 bg-slate-900">
          <div className="px-3 py-2.5 border-b border-slate-800 font-semibold">Persistence</div>
          <div className="p-3 grid gap-2">
            <button
              onClick={() => void loadMap()}
              disabled={status === 'loading'}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950"
            >
              {status === 'loading' ? 'Loading…' : 'Reload'}
            </button>
            <button
              onClick={() => void saveMap()}
              disabled={status === 'saving'}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950"
            >
              {status === 'saving' ? 'Saving…' : 'Save'}
            </button>
            {status === 'error' && (
              <div className="text-red-400 text-xs whitespace-pre-wrap">{error}</div>
            )}
          </div>
        </div>
      </aside>

      <section className="h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_evt, node: Node) => setSelectedNodeId(node.id)}
          onPaneClick={() => setSelectedNodeId(null)}
          fitView
        >
          <Background />
          <MiniMap />
          <Controls />
        </ReactFlow>
      </section>

      <aside className="border-l border-slate-800 bg-slate-950 overflow-auto">
        <Inspector />
      </aside>
    </div>
  );
}
