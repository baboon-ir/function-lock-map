import { z } from 'zod';

/**
 * Minimal, git-friendly map format.
 * This is intentionally smaller than React Flow's full node/edge types.
 */

export const PositionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const BaseNodeDataSchema = z
  .object({
    label: z.string().min(1),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
  })
  .strict();

export const FunctionNodeDataSchema = BaseNodeDataSchema.extend({
  kind: z.literal('function'),
});

export const LockNodeDataSchema = BaseNodeDataSchema.extend({
  kind: z.literal('lock'),
});

export const ContractNodeDataSchema = BaseNodeDataSchema.extend({
  kind: z.literal('contract'),
  name: z.string().min(1).optional(),
});

export const AdrNodeDataSchema = BaseNodeDataSchema.extend({
  kind: z.literal('adr'),
  adrId: z.string().regex(/^ADR-\d{3}$/).optional(),
  title: z.string().min(1).optional(),
  status: z.enum(['proposed', 'accepted', 'rejected', 'deprecated']).optional(),
});

export const NoteNodeDataSchema = BaseNodeDataSchema.extend({
  kind: z.literal('note'),
});

export const NodeDataSchema = z.discriminatedUnion('kind', [
  FunctionNodeDataSchema,
  LockNodeDataSchema,
  ContractNodeDataSchema,
  AdrNodeDataSchema,
  NoteNodeDataSchema,
]);

export const MapNodeSchema = z.object({
  id: z.string().min(1),
  type: z.string().optional(),
  position: PositionSchema,
  data: NodeDataSchema,
});

export const MapEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  type: z.string().optional(),
  label: z.string().optional(),
});

export const FunctionLockMapSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string().datetime().optional(),
  nodes: z.array(MapNodeSchema),
  edges: z.array(MapEdgeSchema),
});

export type FunctionLockMap = z.infer<typeof FunctionLockMapSchema>;
export type MapNode = z.infer<typeof MapNodeSchema>;
export type MapEdge = z.infer<typeof MapEdgeSchema>;
