import { useMemo, useState } from 'react';
import { useMapStore } from '../state/mapStore';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function DocsPage() {
  const nodes = useMapStore((s) => s.nodes);
  const status = useMapStore((s) => s.status);

  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const functions = useMemo(
    () => nodes.filter((n) => (n.data as any)?.kind === 'function'),
    [nodes],
  );
  const adrs = useMemo(
    () => nodes.filter((n) => (n.data as any)?.kind === 'adr'),
    [nodes],
  );
  const contracts = useMemo(
    () => nodes.filter((n) => (n.data as any)?.kind === 'contract'),
    [nodes],
  );

  async function onExport() {
    setExportError(null);
    setExporting(true);
    try {
      const res = await fetch('/api/export', { method: 'POST' });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Export failed: ${res.status} ${text}`);
      }
      const blob = await res.blob();
      downloadBlob(blob, 'function-lock-map-export.zip');
    } catch (err: any) {
      setExportError(err?.message ?? String(err));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="p-4 grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Docs</h2>
          <div className="text-xs text-slate-400">
            Lists are derived from the current in-memory map. Save first if you want exports to
            match disk.
          </div>
        </div>

        <button
          onClick={onExport}
          disabled={exporting || status === 'loading'}
          className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-950"
        >
          {exporting ? 'Exporting…' : 'Export bundle'}
        </button>
      </div>

      {exportError && (
        <div className="text-red-400 text-sm whitespace-pre-wrap">{exportError}</div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <div className="font-semibold">Functions ({functions.length})</div>
          <div className="text-xs text-slate-400 mt-1">
            {functions.length === 0
              ? 'No function nodes yet.'
              : functions
                  .slice(0, 12)
                  .map((n) => (n.data as any)?.label ?? n.id)
                  .join(', ') + (functions.length > 12 ? '…' : '')}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <div className="font-semibold">ADRs ({adrs.length})</div>
          <div className="text-xs text-slate-400 mt-1">
            {adrs.length === 0
              ? 'No ADR nodes yet.'
              : adrs
                  .slice(0, 12)
                  .map((n) => (n.data as any)?.title ?? (n.data as any)?.label ?? n.id)
                  .join(', ') + (adrs.length > 12 ? '…' : '')}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <div className="font-semibold">Contracts ({contracts.length})</div>
          <div className="text-xs text-slate-400 mt-1">
            {contracts.length === 0
              ? 'No contract nodes yet.'
              : contracts
                  .slice(0, 12)
                  .map((n) => (n.data as any)?.name ?? (n.data as any)?.label ?? n.id)
                  .join(', ') + (contracts.length > 12 ? '…' : '')}
          </div>
        </div>
      </div>
    </div>
  );
}
