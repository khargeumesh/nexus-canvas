import Dexie, { type Table } from 'dexie';
import type { NoteNodeData, ConnectionData } from '../types';

export interface DBNote extends NoteNodeData {
  x: number;
  y: number;
}

export interface DBSettings {
  key: string;
  value: any;
}

export class NexusDatabase extends Dexie {
  notes!: Table<DBNote>;
  connections!: Table<ConnectionData>;
  settings!: Table<DBSettings>;

  constructor() {
    super('NexusCanvasDB');
    this.version(1).stores({
      notes: 'id, title, *tags, isArchived, createdAt, updatedAt',
      connections: 'id, source, target',
      settings: 'key',
    });
  }
}

export const db = new NexusDatabase();
