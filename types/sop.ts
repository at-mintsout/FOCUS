export interface SopStepTemplate {
  id: string;
  title: string;
  proofHint: string;
}

export interface SopTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  steps: SopStepTemplate[];
}

export interface RunStepState {
  id: string;
  title: string;
  proofHint: string;
  status: 'pending' | 'completed';
  proofLink: string;
  notes: string;
  completedAt?: string;
}

export interface TaskRun {
  id: string;
  projectTitle: string;
  templateId: string;
  category: string;
  createdAt: string;
  steps: RunStepState[];
}

export interface CompletedLinkRecord {
  id: string;
  runId: string;
  stepId: string;
  projectTitle: string;
  category: string;
  stepTitle: string;
  proofLink: string;
  notes: string;
  completedAt: string;
}