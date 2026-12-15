'use client';

import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Play,
  FolderPlus,
  Edit3,
  Check,
} from 'lucide-react';
import { SopTemplate, SopStepTemplate } from '../types/sop';

interface SopManagerProps {
  templates: SopTemplate[];
  onUpdateTemplates: (updated: SopTemplate[]) => void;
  onLaunchRunFromTemplate: (templateId: string, projectTitle: string) => void;
}

export default function SopManager({
  templates,
  onUpdateTemplates,
  onLaunchRunFromTemplate,
}: SopManagerProps) {
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id || '');
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepHint, setNewStepHint] = useState('');

  // Editing existing step inline
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editHint, setEditHint] = useState('');

  // Creating new SOP template
  const [showNewTpl, setShowNewTpl] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState('');
  const [tplDesc, setTplDesc] = useState('');

  // Quick launch
  const [quickProjectName, setQuickProjectName] = useState('');

  const activeTemplate =
    templates.find((t) => t.id === selectedId) || templates[0] || null;

  const updateCurrentTemplate = (updater: (tpl: SopTemplate) => SopTemplate) => {
    if (!activeTemplate) return;
    const next = templates.map((t) =>
      t.id === activeTemplate.id ? updater(t) : t
    );
    onUpdateTemplates(next);
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim() || !activeTemplate) return;
    const newStep: SopStepTemplate = {
      id: `step-${Date.now()}`,
      title: newStepTitle.trim(),
      proofHint: newStepHint.trim() || 'Valid Google Doc / Drive / Live URL',
    };
    updateCurrentTemplate((tpl) => ({
      ...tpl,
      steps: [...tpl.steps, newStep],
    }));
    setNewStepTitle('');
    setNewStepHint('');
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    if (!activeTemplate) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= activeTemplate.steps.length) return;
    const copy = [...activeTemplate.steps];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    updateCurrentTemplate((tpl) => ({ ...tpl, steps: copy }));
  };

  const handleDeleteStep = (stepId: string) => {
    if (!activeTemplate) return;
    if (activeTemplate.steps.length <= 1) {
      alert('An SOP must have at least 1 step.');
      return;
    }
    updateCurrentTemplate((tpl) => ({
      ...tpl,
      steps: tpl.steps.filter((s) => s.id !== stepId),
    }));
  };

  const startEditStep = (step: SopStepTemplate) => {
    setEditingStepId(step.id);
    setEditTitle(step.title);
    setEditHint(step.proofHint);
  };

  const saveEditStep = (stepId: string) => {
    if (!editTitle.trim()) return;
    updateCurrentTemplate((tpl) => ({
      ...tpl,
      steps: tpl.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              title: editTitle.trim(),
              proofHint: editHint.trim() || 'Valid Proof URL',
            }
          : s
      ),
    }));
    setEditingStepId(null);
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplCategory.trim()) return;
    const created: SopTemplate = {
      id: `tpl-${Date.now()}`,
      name: tplName.trim(),
      category: tplCategory.trim(),
      description: tplDesc.trim() || 'Custom step-by-step SOP checklist.',
      steps: [
        {
          id: `st-${Date.now()}-1`,
          title: 'Step 1: Initial Deliverable',
          proofHint: 'Paste valid proof link (https://...)',
        },
      ],
    };
    const updated = [...templates, created];
    onUpdateTemplates(updated);
    setSelectedId(created.id);
    setTplName('');
    setTplCategory('');
    setTplDesc('');
    setShowNewTpl(false);
  };

  const handleDeleteTemplate = (tplId: string) => {
    if (templates.length <= 1) {
      alert('At least one SOP template must remain.');
      return;
    }
    if (!confirm('Delete this SOP template?')) return;
    const remaining = templates.filter((t) => t.id !== tplId);
    onUpdateTemplates(remaining);
    setSelectedId(remaining[0].id);
  };

  return (
    <div className="space-y-6">
      {/* Category / Template Pills + New Template Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setSelectedId(tpl.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTemplate?.id === tpl.id
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
              }`}
            >
              {tpl.category}: {tpl.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowNewTpl((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-sm font-medium px-4 py-2 rounded-lg border border-slate-700 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          New Category / SOP
        </button>
      </div>

      {/* Create New SOP Template Form */}
      {showNewTpl && (
        <form
          onSubmit={handleCreateTemplate}
          className="bg-slate-900 border border-emerald-500/40 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-base font-bold text-emerald-400">
            Create New Multi-Purpose SOP Template
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Category Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., SaaS Launch / Store Ops"
                value={tplCategory}
                onChange={(e) => setTplCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                SOP Template Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Micro-SaaS MVP Release"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Short Purpose
              </label>
              <input
                type="text"
                placeholder="Optional description"
                value={tplDesc}
                onChange={(e) => setTplDesc(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewTpl(false)}
              className="px-4 py-2 text-sm text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              Save SOP Template
            </button>
          </div>
        </form>
      )}

      {/* Selected Template Editor */}
      {activeTemplate && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Category: {activeTemplate.category}
              </span>
              <h2 className="text-xl font-bold text-white mt-0.5">
                {activeTemplate.name}
              </h2>
              <p className="text-sm text-slate-400">{activeTemplate.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="New project name..."
                value={quickProjectName}
                onChange={(e) => setQuickProjectName(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => {
                  const title =
                    quickProjectName.trim() ||
                    `${activeTemplate.name} #${new Date().toLocaleDateString('en-IN')}`;
                  onLaunchRunFromTemplate(activeTemplate.id, title);
                  setQuickProjectName('');
                }}
                className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold px-4 py-2 rounded-lg cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start Run
              </button>
              <button
                type="button"
                onClick={() => handleDeleteTemplate(activeTemplate.id)}
                className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg"
                title="Delete Template"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Steps List with Reorder, Edit, Delete */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Ordered SOP Steps ({activeTemplate.steps.length})
            </h3>

            {activeTemplate.steps.map((step, index) => (
              <div
                key={step.id}
                className="flex items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-xl p-3.5"
              >
                {editingStepId === step.id ? (
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="bg-slate-900 border border-emerald-500 rounded-lg px-3 py-1.5 text-sm text-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editHint}
                        onChange={(e) => setEditHint(e.target.value)}
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditStep(step.id)}
                        className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        <span className="text-emerald-400 mr-2">
                          #{index + 1}
                        </span>
                        {step.title}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Proof Hint: {step.proofHint}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveStep(index, -1)}
                        className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === activeTemplate.steps.length - 1}
                        onClick={() => handleMoveStep(index, 1)}
                        className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditStep(step)}
                        className="p-1.5 text-slate-400 hover:text-emerald-400"
                        title="Edit Step"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400"
                        title="Delete Step"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Add New Step Form */}
          <form
            onSubmit={handleAddStep}
            className="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <input
              type="text"
              required
              placeholder="New step title (e.g., Upload Shorts Cut)"
              value={newStepTitle}
              onChange={(e) => setNewStepTitle(e.target.value)}
              className="md:col-span-5 bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
            <input
              type="text"
              placeholder="Expected proof link hint (e.g., YouTube Shorts URL)"
              value={newStepHint}
              onChange={(e) => setNewStepHint(e.target.value)}
              className="md:col-span-5 bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2.5 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Step
            </button>
          </form>
        </div>
      )}
    </div>
  );
}