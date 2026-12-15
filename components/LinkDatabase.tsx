'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Download,
  FileSpreadsheet,
  ExternalLink,
  Edit3,
  Trash2,
  Check,
  X,
  Upload,
  Database,
} from 'lucide-react';
import { CompletedLinkRecord } from '../types/sop';
import { validateProofLink } from '../utils/validators';
import {
  exportRecordsToCSV,
  exportRecordsToExcel,
} from '../utils/exporters';

interface LinkDatabaseProps {
  records: CompletedLinkRecord[];
  onUpdateRecord: (
    id: string,
    updatedLink: string,
    updatedNotes: string
  ) => void;
  onDeleteRecord: (id: string) => void;
  onExportFullBackup: () => void;
  onImportFullBackup: (file: File) => void;
}

export default function LinkDatabase({
  records,
  onUpdateRecord,
  onDeleteRecord,
  onExportFullBackup,
  onImportFullBackup,
}: LinkDatabaseProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLink, setEditLink] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editError, setEditError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(() => {
    const set = new Set(records.map((r) => r.category));
    return ['ALL', ...Array.from(set)];
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const matchesCat =
        categoryFilter === 'ALL' || rec.category === categoryFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        rec.projectTitle.toLowerCase().includes(q) ||
        rec.stepTitle.toLowerCase().includes(q) ||
        rec.proofLink.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [records, categoryFilter, searchQuery]);

  const startEdit = (rec: CompletedLinkRecord) => {
    setEditingId(rec.id);
    setEditLink(rec.proofLink);
    setEditNotes(rec.notes);
    setEditError('');
  };

  const handleSaveEdit = (id: string) => {
    const check = validateProofLink(editLink);
    if (!check.isValid || !check.normalizedUrl) {
      setEditError(check.error || 'Invalid URL');
      return;
    }
    onUpdateRecord(id, check.normalizedUrl, editNotes.trim());
    setEditingId(null);
    setEditError('');
  };

  return (
    <div className="space-y-6">
      {/* Top Export & Data Safety Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-400" />
            Verified Proof Link Database ({filteredRecords.length})
          </h2>
          <p className="text-xs text-slate-400">
            Every completed SOP step is permanently logged here with its proof URL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={() => exportRecordsToCSV(filteredRecords)}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Export CSV
          </button>

          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={() => exportRecordsToExcel(filteredRecords)}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={onExportFullBackup}
            className="inline-flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-amber-300 text-xs font-semibold px-3.5 py-2 rounded-lg border border-amber-500/30 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-700 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportFullBackup(file);
                e.target.value = '';
              }
            }}
          />
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by project, step, URL, or note..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'ALL' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {/* Records Table */}
      {filteredRecords.length === 0 ? (
        <div className="text-center py-14 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl">
          <p className="text-slate-400 text-sm">
            No completed proof links match your filter yet. Complete a step in Focus Mode to log it here!
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400 bg-slate-950/60">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Completed Step</th>
                <th className="py-3 px-4">Proof Link</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredRecords.map((rec) => {
                const isEditing = editingId === rec.id;

                return (
                  <tr key={rec.id} className="hover:bg-slate-800/30">
                    <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                      {new Date(rec.completedAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {rec.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-white">
                      {rec.projectTitle}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {rec.stepTitle}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      {isEditing ? (
                        <div>
                          <input
                            type="url"
                            value={editLink}
                            onChange={(e) => setEditLink(e.target.value)}
                            className="w-full bg-slate-950 border border-emerald-500 rounded px-2.5 py-1 text-xs text-white"
                          />
                          {editError && (
                            <p className="text-xs text-rose-400 mt-1">
                              {editError}
                            </p>
                          )}
                        </div>
                      ) : (
                        <a
                          href={rec.proofLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-400 hover:underline truncate max-w-[230px]"
                          title={rec.proofLink}
                        >
                          <span className="truncate">{rec.proofLink}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-400">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
                        />
                      ) : (
                        rec.notes || '—'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(rec.id)}
                            className="p-1.5 bg-emerald-600 text-white rounded hover:bg-emerald-500"
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 bg-slate-800 text-slate-300 rounded hover:bg-slate-700"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(rec)}
                            className="p-1.5 text-slate-400 hover:text-emerald-400"
                            title="Edit Link/Notes"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Delete this saved proof link record?')) {
                                onDeleteRecord(rec.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-400"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}