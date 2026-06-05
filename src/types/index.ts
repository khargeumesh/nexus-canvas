export interface NoteNodeData {
  id: string;
  title: string;
  content: string;
  tags: string[];
  color: string; // Hex or pre-defined color class
  createdAt: number;
  updatedAt: number;
  isArchived: boolean;
  template?: string; // e.g., 'zettelkasten' | 'mindmap' | 'project'
  autoEdit?: boolean;
}

export interface ConnectionData {
  id: string;
  source: string;
  target: string;
  label?: string;
  styleType: 'smoothstep' | 'bezier' | 'straight';
  strokeColor: string;
  strokeDash: boolean;
}

export interface AppSettings {
  theme: 'dark' | 'midnight' | 'cyberpunk';
  snapToGrid: boolean;
  autoAlign: boolean;
  focusMode: boolean;
  lastOpenedNoteId?: string;
}

export interface WorkspaceExport {
  version: string;
  notes: Array<{
    id: string;
    title: string;
    content: string;
    tags: string[];
    color: string;
    createdAt: number;
    updatedAt: number;
    isArchived: boolean;
    x: number;
    y: number;
  }>;
  connections: Array<{
    id: string;
    source: string;
    target: string;
    label?: string;
    styleType: 'smoothstep' | 'bezier' | 'straight';
    strokeColor: string;
    strokeDash: boolean;
  }>;
  settings: AppSettings;
}

export type ThemeType = 'dark' | 'midnight' | 'cyberpunk';

export interface CommandItem {
  id: string;
  name: string;
  shortcut?: string[];
  action: () => void;
  category: 'Canvas' | 'Export' | 'View' | 'Notes';
}
