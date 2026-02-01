export function SettingsPage() {
  return (
    <div className="p-4 grid gap-3">
      <h2 className="text-lg font-semibold">Settings</h2>

      <div className="grid grid-cols-[160px_1fr] gap-x-3 gap-y-2 items-start">
        <div className="text-slate-400 text-sm">App</div>
        <div className="font-mono text-sm">Function Lock Map (MVP)</div>

        <div className="text-slate-400 text-sm">Schema version</div>
        <div className="font-mono text-sm">1</div>

        <div className="text-slate-400 text-sm">Map path (server)</div>
        <div className="font-mono text-sm">data/map.json</div>

        <div className="text-slate-400 text-sm">API base</div>
        <div className="font-mono text-sm">/api</div>

        <div className="text-slate-400 text-sm">Export</div>
        <div className="font-mono text-sm">POST /api/export → zip bundle</div>
      </div>
    </div>
  );
}
