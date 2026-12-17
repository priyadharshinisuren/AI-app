import type { WebSocket } from 'ws';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export class LiveRealtimeHub {
  private clients = new Set<WebSocket>();
  private roomSubscribers = new Map<string, Set<WebSocket>>();
  private clientRoomMap = new Map<WebSocket, string | null>();

  public isValidId(id: string): boolean {
    return typeof id === 'string' && VALID_ID_RE.test(id);
  }

  public registerClient(ws: WebSocket): void {
    this.clients.add(ws);
    this.clientRoomMap.set(ws, null);
  }

  public removeClient(ws: WebSocket): string | null {
    const joinedRoomId = this.clientRoomMap.get(ws) || null;
    if (joinedRoomId) {
      this.leaveRoom(ws, joinedRoomId);
    }
    this.clientRoomMap.delete(ws);
    this.clients.delete(ws);
    return joinedRoomId;
  }

  public joinRoom(ws: WebSocket, streamId: string): string | null {
    if (!this.isValidId(streamId)) return null;
    const prev = this.clientRoomMap.get(ws) || null;
    if (prev && prev !== streamId) {
      this.leaveRoom(ws, prev);
    }
    let set = this.roomSubscribers.get(streamId);
    if (!set) {
      set = new Set<WebSocket>();
      this.roomSubscribers.set(streamId, set);
    }
    set.add(ws);
    this.clientRoomMap.set(ws, streamId);
    return prev && prev !== streamId ? prev : null;
  }

  public leaveRoom(ws: WebSocket, streamId: string): void {
    const set = this.roomSubscribers.get(streamId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) {
        this.roomSubscribers.delete(streamId);
      }
    }
    if (this.clientRoomMap.get(ws) === streamId) {
      this.clientRoomMap.set(ws, null);
    }
  }

  public getRoomSubscriberCount(streamId: string): number {
    return this.roomSubscribers.get(streamId)?.size || 0;
  }

  public sendSafe(ws: WebSocket, payload: unknown): void {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  public broadcastAll(payload: unknown): void {
    const serialized = JSON.stringify(payload);
    for (const ws of this.clients) {
      if (ws.readyState === ws.OPEN) {
        ws.send(serialized);
      }
    }
  }

  public broadcastToRoom(streamId: string, payload: unknown): void {
    const subs = this.roomSubscribers.get(streamId);
    if (!subs) return;
    const serialized = JSON.stringify(payload);
    for (const ws of subs) {
      if (ws.readyState === ws.OPEN) {
        ws.send(serialized);
      }
    }
  }
}
