export interface DomainEvent { type: string; entity: string; entityId: string; occurredAt: string; payload?: Record<string, unknown>; }
/** Realtime seam: currently a logged no-op; later fans out to SSE/WebSocket without touching services. */
export function publish(event: Omit<DomainEvent, "occurredAt"> & { occurredAt?: string }) {
  const full: DomainEvent = { ...event, occurredAt: event.occurredAt ?? new Date().toISOString() };
  console.log("[event]", full.type, full.entity, full.entityId);
  return full;
}
