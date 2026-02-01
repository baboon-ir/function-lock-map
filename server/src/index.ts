import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FunctionLockMapSchema,
  type FunctionLockMap,
} from '../../shared/mapSchema';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT ?? 3001);
const DATA_PATH = path.resolve(__dirname, '../../data/map.json');

async function readMap(): Promise<FunctionLockMap> {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const parsed = JSON.parse(raw);
  return FunctionLockMapSchema.parse(parsed);
}

async function writeMap(map: FunctionLockMap): Promise<void> {
  const toWrite: FunctionLockMap = {
    ...map,
    updatedAt: new Date().toISOString(),
  };
  const validated = FunctionLockMapSchema.parse(toWrite);
  await fs.writeFile(DATA_PATH, JSON.stringify(validated, null, 2) + '\n', 'utf8');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/map', async (_req, res) => {
  try {
    const map = await readMap();
    res.json(map);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to read map', detail: err?.message ?? String(err) });
  }
});

app.post('/api/map', async (req, res) => {
  try {
    const map = FunctionLockMapSchema.parse(req.body);
    await writeMap(map);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ error: 'Invalid map payload', detail: err?.message ?? String(err) });
  }
});

import { sendExportZip } from './exportBundle';

/**
 * Export bundle.
 * Produces a zip containing context.md + per-entity markdown + map.json.
 */
app.post('/api/export', async (_req, res) => {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    await sendExportZip(res, parsed);
  } catch (err: any) {
    res.status(500).json({ error: 'Export failed', detail: err?.message ?? String(err) });
  }
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[server] listening on http://localhost:${PORT}`);
});
