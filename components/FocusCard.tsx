'use client';

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Lock,
  ExternalLink,
  Plus,
  Play,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SopTemplate, TaskRun } from '../types/sop';
import { validateProofLink } from '../utils/validators';

interface FocusCardProps {
  templates: SopTemplate[];
  runs: TaskRun[];
  activeRun: TaskRun | null;
  onSelectRun: (runId: string) => void;
  onCreateRun: (templateId: string, projectTitle: string) => void;
  onDeleteRun: (runId: string) => void;
  onCompleteStep: (
    runId: string,
    stepId: string,
    proofLink: string,
    notes: string
  ) => void;
}

export default function FocusCard({
  templates,
  runs,
  activeRun,
  onSelectRun,
  onCreateRun,
  onDeleteRun,
  onCompleteStep,
}: FocusCardProps) {
  const [proofInput, setProofInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedTplId, setSelectedTplId] = useState(templates[0]?.id || '');
  const [newProjectTitle, setNewProjectTitle] = useState('');

  const validation = useMemo(() => validateProofLink(proofInput), [proofInput]);

  const activeStepIndex = useMemo(() => {
    if (!activeRun) return -1;
    return activeRun.steps.findIndex((s) => s.status === 'pending');
  }, [activeRun]);

  const currentStep =
    activeRun && activeStepIndex !== -1
      ? activeRun.steps[activeStepIndex]
      : null;

  const completedCount = activeRun
    ? activeRun.steps.filter((s) => s.status === 'completed').length
    : 0;
  const totalCount = activeRun ? activeRun.steps.length : 0;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRun || !currentStep || !validation.isValid || !validation.normalizedUrl) {
      return;
    }
    onCompleteStep(
      activeRun.id,
      currentStep.id,
      validation.normalizedUrl,
      notesInput.trim()
    );
    setProofInput('');
    setNotesInput('');
  };

  const handleStartNewRun = (e: React.FormEvent) => {
    e.preventDefault();
    const tplId = selectedTplId || templates[0]?.id;
    if (!tplId || !newProjectTitle.trim()) return;
    onCreateRun(tplId, newProjectTitle.trim());
    setNewProjectTitle('');
    setShowNewModal(false);
    setProofInput('');
    setNotesInput('');
  };

  return (
    <div className="space-y-6">
      {/* Top Run Switcher & New Run Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Active Project:
          </label>
          <select
            value={activeRun?.id || ''}
            onChange={(e) => {
              onSelectRun(e.target.value);
              setProofInput('');
              setNotesInput('');
            }}
            className="bg-slate-950 border border-slate-700 text-slate-100 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-500 max-w-md"
          >
            {runs.length === 0 && <option value="">No active runs</option>}
            {runs.map((r) => {
              const done = r.steps.filter((s) => s.status === 'completed').length;
              return (
                <option key={r.id} value={r.id}>
                  [{r.category}] {r.projectTitle} ({done}/{r.steps.length})
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {activeRun && (
            <button
              type="button"
              onClick={() => {
                if (confirm(`Delete project run "${activeRun.projectTitle}"? (Saved links in database will stay safe)`)) {
                  onDeleteRun(activeRun.id);
                }
              }}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
              title="Delete this run"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSelectedTplId(templates[0]?.id || '');
              setShowNewModal((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Task Run
          </button>
        </div>
      </div>

      {/* Inline New Task Run Creator */}
      {showNewModal && (
        <form
          onSubmit={handleStartNewRun}
          className="bg-slate-900 border border-emerald-500/40 rounded-xl p-5 space-y-4 shadow-lg"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-emerald-400">
              Start a Focused Task Run
            </h3>
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                1. Choose SOP Template
              </label>
              <select
                value={selectedTplId}
                onChange={(e) => setSelectedTplId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.category} — {tpl.name} ({tpl.steps.length} steps)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                2. Project / Video / Task Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g., US Fed Rate Cut Impact Video #12"
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-5 py-2 rounded-lg transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Launch Focus Mode
            </button>
          </div>
        </form>
      )}

      {/* Main Focus Area */}
      {!activeRun ? (
        <div className="text-center py-16 bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl">
          <p className="text-slate-400 mb-4">
            No active task run selected. Create one to start executing step-by-step.
          </p>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-5 py-2.5 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Create First Task Run
          </button>
        </div>
      ) : (
        <>
          {/* Progress Header */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-1">
                  {activeRun.category}
                </span>
                <h2 className="text-xl font-bold text-white">
                  {activeRun.projectTitle}
                </h2>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-emerald-400">
                  {completedCount}/{totalCount}
                </span>
                <p className="text-xs text-slate-400">Steps Proof-Verified</p>
              </div>
            </div>

            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* DOING NOW — Single Active Step Highlight Card */}
          {currentStep ? (
            <div className="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-emerald-500/70 rounded-2xl p-6 shadow-xl shadow-emerald-950/20">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500 text-slate-950">
                  <Sparkles className="w-3.5 h-3.5" />
                  Doing Now — Step {activeStepIndex + 1} of {totalCount}
                </span>
                <span className="text-xs text-amber-400 font-medium">
                  Status: Pending Proof Link
                </span>
              </div>

              <h3 className="text-2xl font-bold text-white mb-2">
                {currentStep.title}
              </h3>
              <p className="text-sm text-slate-400 mb-6">
                <span className="text-slate-300 font-medium">Expected Proof:</span>{' '}
                {currentStep.proofHint}
              </p>

              <form onSubmit={handleStepSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Output / Proof Link (Required to Unlock Next Step)
                  </label>
                  <input
                    type="url"
                    value={proofInput}
                    onChange={(e) => setProofInput(e.target.value)}
                    placeholder="https://docs.google.com/... or https://drive.google.com/..."
                    className="w-full bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
                  />

                  {/* Strict Validation Feedback */}
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    {validation.isValid ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                        <ShieldCheck className="w-4 h-4" />
                        Valid proof link verified — Completion unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-400">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {proofInput.trim() === ''
                          ? 'Locked: Paste a valid https:// proof URL to mark complete.'
                          : validation.error}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Notes / Key Result (Optional)
                  </label>
                  <input
                    type="text"
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="e.g., Script 1,450 words, CTA added at 4:20"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-slate-600 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!validation.isValid}
                  className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                    validation.isValid
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Mark Step Completed & Unlock Next
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-2xl p-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="text-2xl font-bold text-white">
                All {totalCount} Steps Completed & Verified!
              </h3>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                Every output link has been saved to your Link Database. Ready for your next project?
              </p>
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 py-2.5 rounded-xl mt-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Start Next Task Run
              </button>
            </div>
          )}

          {/* Roadmap Overview (Completed + Locked Upcoming) */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              SOP Sequence Roadmap (Strict Sequential Flow)
            </h4>
            <div className="space-y-2">
              {activeRun.steps.map((step, idx) => {
                const isDone = step.status === 'completed';
                const isCurrent = idx === activeStepIndex;

                return (
                  <div
                    key={step.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${
                      isDone
                        ? 'bg-slate-950/60 border-slate-800 text-slate-300'
                        : isCurrent
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-white font-medium'
                        : 'bg-slate-950/30 border-slate-900 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : isCurrent ? (
                        <Play className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-600 shrink-0" />
                      )}
                      <span className="truncate">
                        {idx + 1}. {step.title}
                      </span>
                    </div>

                    {isDone && step.proofLink ? (
                      <a
                        href={step.proofLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline shrink-0"
                      >
                        Proof <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : isCurrent ? (
                      <span className="text-xs text-emerald-400 shrink-0">
                        Active
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600 shrink-0">
                        Locked
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}