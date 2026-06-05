import React, { useState, useEffect } from 'react';
import { Handle, Position } from '@xyflow/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Sparkles, 
  Trash2, 
  Copy, 
  Archive, 
  Check, 
  Tag, 
  Edit3, 
  Eye, 
  Calendar
} from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';
import type { NoteNodeData } from '../types';

// Predefined colors for cards
const PRESET_COLORS = [
  { hex: '#7C3AED', name: 'Purple' },
  { hex: '#06B6D4', name: 'Cyan' },
  { hex: '#10B981', name: 'Emerald' },
  { hex: '#F59E0B', name: 'Amber' },
  { hex: '#EC4899', name: 'Pink' },
  { hex: '#EF4444', name: 'Red' },
  { hex: '#6366F1', name: 'Indigo' },
];

export const NoteNode = ({ id, selected, data }: { id: string; selected: boolean; data: NoteNodeData }) => {
  const updateNoteData = useCanvasStore(state => state.updateNoteData);
  const deleteNote = useCanvasStore(state => state.deleteNote);
  const duplicateNote = useCanvasStore(state => state.duplicateNote);
  const archiveNote = useCanvasStore(state => state.archiveNote);
  const generateAISummary = useCanvasStore(state => state.generateAISummary);
  const generateAITags = useCanvasStore(state => state.generateAITags);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(data.title);
  const [editContent, setEditContent] = useState(data.content);
  const [editTags, setEditTags] = useState<string[]>(data.tags);
  const [tagInput, setTagInput] = useState('');
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  // Sync state if data changes externally (e.g. dynamic AI updates)
  useEffect(() => {
    setEditTitle(data.title);
    setEditContent(data.content);
    setEditTags(data.tags);
  }, [data.title, data.content, data.tags]);

  // Auto open editor on creation (autoEdit flag)
  useEffect(() => {
    if (data.autoEdit) {
      setIsEditing(true);
      // Reset the flag in store so it doesn't trigger again on subsequent renders
      updateNoteData(id, { autoEdit: false });
    }
  }, [data.autoEdit, id, updateNoteData]);

  const handleSave = () => {
    updateNoteData(id, {
      title: editTitle,
      content: editContent,
      tags: editTags,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditTitle(data.title);
    setEditContent(data.content);
    setEditTags(data.tags);
    setIsEditing(false);
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!editTags.includes(tagInput.trim().toLowerCase())) {
        const nextTags = [...editTags, tagInput.trim().toLowerCase()];
        setEditTags(nextTags);
        updateNoteData(id, { tags: nextTags });
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const nextTags = editTags.filter(t => t !== tagToRemove);
    setEditTags(nextTags);
    updateNoteData(id, { tags: nextTags });
  };

  const handleColorChange = (hex: string) => {
    updateNoteData(id, { color: hex });
  };

  const runAISummary = async () => {
    setIsAIProcessing(true);
    await generateAISummary(id);
    setIsAIProcessing(false);
  };

  const runAITags = async () => {
    setIsAIProcessing(true);
    await generateAITags(id);
    setIsAIProcessing(false);
  };

  // Convert date format
  const dateStr = new Date(data.updatedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div 
      className={`glass-panel rounded-xl transition-all duration-300 w-[320px] max-h-[500px] flex flex-col ${
        selected ? 'ring-2' : ''
      }`}
      style={{ 
        borderColor: selected ? data.color : 'rgba(255, 255, 255, 0.08)',
        boxShadow: selected ? `0 0 20px ${data.color}40, 0 8px 32px 0 rgba(0, 0, 0, 0.5)` : '0 8px 32px 0 rgba(0, 0, 0, 0.5)'
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {/* Connection Ports (One on each side, acting as both source and target in loose mode) */}
      <Handle type="source" position={Position.Top} id="h-top" />
      <Handle type="source" position={Position.Bottom} id="h-bottom" />
      <Handle type="source" position={Position.Left} id="h-left" />
      <Handle type="source" position={Position.Right} id="h-right" />

      {/* Card Header */}
      <div 
        className="drag-handle h-3 cursor-grab active:cursor-grabbing transition-colors duration-200 rounded-t-xl"
        style={{ backgroundColor: data.color }}
      />

      {/* Editor View */}
      {isEditing ? (
        <div className="p-4 flex flex-col gap-3 overflow-y-auto nodrag">
          {/* Header controls inside editing mode */}
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <span className="text-xs text-color-secondary font-semibold uppercase tracking-wider">Editor Mode</span>
            <div className="flex gap-1">
              <button 
                onClick={() => setActiveTab('editor')}
                className={`p-1.5 rounded-md transition-colors ${
                  activeTab === 'editor' ? 'bg-white/10 text-white' : 'text-color-secondary hover:text-white'
                }`}
                title="Write"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => setActiveTab('preview')}
                className={`p-1.5 rounded-md transition-colors ${
                  activeTab === 'preview' ? 'bg-white/10 text-white' : 'text-color-secondary hover:text-white'
                }`}
                title="Preview"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {activeTab === 'editor' ? (
            <div className="flex flex-col gap-3">
              {/* Title Input */}
              <input
                type="text"
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="Title..."
                className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm font-semibold focus:outline-none focus:border-primary-app text-white"
              />

              {/* Color Preset Selector */}
              <div className="flex gap-1.5 justify-between py-1">
                {PRESET_COLORS.map(c => (
                  <button
                    key={c.hex}
                    onClick={() => handleColorChange(c.hex)}
                    className="w-5 h-5 rounded-full border border-black/30 cursor-pointer transition-transform hover:scale-125 flex items-center justify-center"
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  >
                    {data.color === c.hex && <Check className="w-3 h-3 text-white stroke-[3px]" />}
                  </button>
                ))}
              </div>

              {/* Content Textarea */}
              <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                placeholder="Write Markdown here..."
                rows={8}
                className="bg-white/5 border border-white/10 rounded-lg p-3 text-xs font-mono focus:outline-none focus:border-primary-app text-white resize-none"
              />

              {/* Tag Input */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1 text-xs text-color-secondary">
                  <Tag className="w-3 h-3" />
                  <span>Tags (press Enter to add)</span>
                </div>
                <div className="flex flex-wrap gap-1.5 p-1.5 bg-white/5 border border-white/10 rounded-lg min-h-[38px]">
                  {editTags.map(tag => (
                    <span 
                      key={tag} 
                      className="bg-primary-app/20 text-primary-app border border-primary-app/30 text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 font-medium"
                    >
                      {tag}
                      <button 
                        onClick={() => handleRemoveTag(tag)}
                        className="text-primary-app hover:text-white cursor-pointer font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                    placeholder="add tag..."
                    className="bg-transparent border-none text-[10px] focus:outline-none flex-grow min-w-[50px] text-white"
                  />
                </div>
              </div>
            </div>
          ) : (
            // Preview Tab in editor
            <div className="prose prose-invert prose-xs max-h-[280px] overflow-y-auto px-1 scrollbar-thin text-white/90">
              <h3 className="font-semibold text-sm mb-2 pb-1 border-b border-white/10">{editTitle}</h3>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {editContent || '*No content to display*'}
              </ReactMarkdown>
            </div>
          )}

          {/* AI Helper Tools inside editor */}
          <div className="grid grid-cols-2 gap-2 mt-1">
            <button
              onClick={runAISummary}
              disabled={isAIProcessing}
              className="flex items-center justify-center gap-1.5 bg-accent-app/10 hover:bg-accent-app/20 border border-accent-app/20 text-accent-app hover:text-white text-[10px] font-semibold py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              {isAIProcessing ? 'Summarizing...' : 'AI Summarize'}
            </button>
            <button
              onClick={runAITags}
              disabled={isAIProcessing}
              className="flex items-center justify-center gap-1.5 bg-accent-app/10 hover:bg-accent-app/20 border border-accent-app/20 text-accent-app hover:text-white text-[10px] font-semibold py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              {isAIProcessing ? 'Generating...' : 'AI Auto Tags'}
            </button>
          </div>

          {/* Action Row */}
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/5 gap-2">
            <div className="flex gap-1">
              <button
                onClick={() => duplicateNote(id)}
                className="p-1.5 rounded-md hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer"
                title="Duplicate"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => archiveNote(id)}
                className="p-1.5 rounded-md hover:bg-white/5 text-color-secondary hover:text-white transition-colors cursor-pointer"
                title="Archive Note"
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => deleteNote(id)}
                className="p-1.5 rounded-md hover:bg-red-500/10 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                title="Delete Permanently"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                className="px-2.5 py-1 text-[10px] font-semibold border border-white/10 hover:bg-white/5 rounded-md text-color-secondary hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-2.5 py-1 text-[10px] font-semibold bg-success-app/20 hover:bg-success-app/30 border border-success-app/40 text-success-app hover:text-white rounded-md transition-colors cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Standard View Mode
        <div className="p-4 flex flex-col gap-3 min-h-[140px] max-h-[420px] overflow-hidden relative group">
          {/* Action overlays on hover */}
          <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button 
              onClick={() => setIsEditing(true)}
              className="p-1 rounded-md bg-white/5 hover:bg-white/10 text-color-secondary hover:text-white cursor-pointer"
              title="Edit Note"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('Are you sure you want to delete this note?')) {
                  deleteNote(id);
                }
              }}
              className="p-1 rounded-md bg-white/5 hover:bg-red-500/20 text-color-secondary hover:text-red-400 cursor-pointer"
              title="Delete Note"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-sm text-white pr-6 line-clamp-1">{data.title}</h3>

          {/* Render Markdown Preview */}
          <div className="prose prose-invert prose-xs text-xs text-white/80 overflow-y-auto max-h-[240px] scrollbar-thin select-text cursor-text">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {data.content}
            </ReactMarkdown>
          </div>

          {/* Tags */}
          {data.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-auto">
              {data.tags.map(t => (
                <span 
                  key={t}
                  className="bg-white/5 text-[9px] px-2 py-0.5 rounded-full text-white/70 border border-white/5 font-mono"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* Date stamp footer */}
          <div className="flex justify-between items-center text-[9px] text-color-secondary border-t border-white/5 pt-2">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {dateStr}
            </span>
            {data.template && (
              <span className="text-primary-app font-semibold uppercase tracking-wider text-[8px]">
                {data.template}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
