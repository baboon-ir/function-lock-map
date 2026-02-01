import archiver from 'archiver';
import type { Response } from 'express';
import { FunctionLockMapSchema, type FunctionLockMap } from '../../shared/mapSchema';

function safeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

function mdHeader(title: string) {
  return `# ${title}\n`;
}

function edgeType(e: { type?: string }): string {
  return e.type?.trim() ? e.type.trim() : 'default';
}

export function buildContextMd(map: FunctionLockMap): string {
  const nodes = map.nodes;
  const edges = map.edges;

  const byKind = new Map<string, number>();
  for (const n of nodes) byKind.set(n.data.kind, (byKind.get(n.data.kind) ?? 0) + 1);

  const locks = nodes
    .filter((n) => n.data.kind === 'lock')
    .map((n) => n.data.label)
    .sort((a, b) => a.localeCompare(b));

  const acceptedAdrs = nodes
    .filter(
      (
        n,
      ): n is (typeof nodes)[number] & {
        data: { kind: 'adr'; adrId?: string; label: string; status?: string };
      } => n.data.kind === 'adr' && n.data.status === 'accepted',
    )
    .map((n) => n.data.adrId ?? n.data.label)
    .sort((a, b) => a.localeCompare(b));

  const edgeSummary = new Map<string, number>();
  for (const e of edges) {
    const t = edgeType(e);
    edgeSummary.set(t, (edgeSummary.get(t) ?? 0) + 1);
  }

  const lines: string[] = [];
  lines.push(mdHeader('Context'));
  lines.push(`Updated: ${map.updatedAt ?? '(unknown)'}\n`);

  lines.push('## Counts');
  lines.push(`- nodes: ${nodes.length}`);
  for (const [kind, count] of [...byKind.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    lines.push(`  - ${kind}: ${count}`);
  }
  lines.push(`- edges: ${edges.length}\n`);

  lines.push('## Locked list');
  if (locks.length === 0) lines.push('- (none)');
  else for (const l of locks) lines.push(`- ${l}`);
  lines.push('');

  lines.push('## Accepted ADRs');
  if (acceptedAdrs.length === 0) lines.push('- (none)');
  else for (const a of acceptedAdrs) lines.push(`- ${a}`);
  lines.push('');

  lines.push('## Edge type summary');
  if (edgeSummary.size === 0) lines.push('- (none)');
  else {
    for (const [t, count] of [...edgeSummary.entries()].sort((a, b) => b[1] - a[1])) {
      lines.push(`- ${t}: ${count}`);
    }
  }
  lines.push('');

  return lines.join('\n');
}

export function buildFunctionMd(map: FunctionLockMap, functionNodeId: string): string {
  const node = map.nodes.find((n) => n.id === functionNodeId);
  if (!node || node.data.kind !== 'function') throw new Error('Not a function node');

  const idToNode = new Map(map.nodes.map((n) => [n.id, n] as const));

  const inEdges = map.edges.filter((e) => e.target === functionNodeId);
  const outEdges = map.edges.filter((e) => e.source === functionNodeId);

  const fmt = (otherId: string, t: string) => {
    const other = idToNode.get(otherId);
    const label = other?.data?.label ?? otherId;
    const kind = other?.data?.kind ? ` (${other.data.kind})` : '';
    return `- ${label}${kind} — ${t}`;
  };

  const lines: string[] = [];
  lines.push(mdHeader(node.data.label));
  lines.push('id: `' + node.id + '`');
  if (node.data.description) lines.push(`\n${node.data.description}`);
  lines.push('');

  lines.push('## Incoming');
  if (inEdges.length === 0) lines.push('- (none)');
  else for (const e of inEdges) lines.push(fmt(e.source, edgeType(e)));
  lines.push('');

  lines.push('## Outgoing');
  if (outEdges.length === 0) lines.push('- (none)');
  else for (const e of outEdges) lines.push(fmt(e.target, edgeType(e)));
  lines.push('');

  return lines.join('\n');
}

export function buildAdrMd(map: FunctionLockMap, adrNodeId: string): { filename: string; content: string } {
  const node = map.nodes.find((n) => n.id === adrNodeId);
  if (!node || node.data.kind !== 'adr') throw new Error('Not an ADR node');

  const adrId = node.data.adrId ?? 'ADR-000';
  const title = node.data.title ?? node.data.label;
  const status = node.data.status ?? 'proposed';

  const lines: string[] = [];
  lines.push(mdHeader(`${adrId}: ${title}`));
  lines.push(`- Status: **${status}**`);
  lines.push('- Node: `' + node.id + '`');
  if (node.data.description) {
    lines.push('');
    lines.push(node.data.description);
  }
  lines.push('');

  return { filename: `${adrId}.md`, content: lines.join('\n') };
}

export function buildContractMd(map: FunctionLockMap, contractNodeId: string): { filename: string; content: string } {
  const node = map.nodes.find((n) => n.id === contractNodeId);
  if (!node || node.data.kind !== 'contract') throw new Error('Not a contract node');

  const name = node.data.name ?? node.data.label;

  const lines: string[] = [];
  lines.push(mdHeader(name));
  lines.push('id: `' + node.id + '`');
  if (node.data.description) {
    lines.push('');
    lines.push(node.data.description);
  }
  lines.push('');

  return { filename: `${safeSlug(name) || node.id}.md`, content: lines.join('\n') };
}

export async function sendExportZip(res: Response, rawMapJson: unknown) {
  const map = FunctionLockMapSchema.parse(rawMapJson);

  res.status(200);
  res.setHeader('content-type', 'application/zip');
  res.setHeader('content-disposition', 'attachment; filename="function-lock-map-export.zip"');

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.on('error', (err: unknown) => {
    // eslint-disable-next-line no-console
    console.error('[export] archiver error', err);
    if (!res.headersSent) res.status(500);
    res.end();
  });

  archive.pipe(res);

  archive.append(buildContextMd(map), { name: 'context.md' });
  archive.append(JSON.stringify(map, null, 2) + '\n', { name: 'map.json' });

  for (const n of map.nodes) {
    if (n.data.kind === 'function') {
      const name = safeSlug(n.data.label) || n.id;
      archive.append(buildFunctionMd(map, n.id), { name: `functions/${name}.md` });
    }
  }

  for (const n of map.nodes) {
    if (n.data.kind === 'adr') {
      const { filename, content } = buildAdrMd(map, n.id);
      archive.append(content, { name: `adrs/${filename}` });
    }
  }

  for (const n of map.nodes) {
    if (n.data.kind === 'contract') {
      const { filename, content } = buildContractMd(map, n.id);
      archive.append(content, { name: `contracts/${filename}` });
    }
  }

  await archive.finalize();
}
