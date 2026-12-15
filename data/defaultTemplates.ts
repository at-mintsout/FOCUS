import { SopTemplate } from '../types/sop';

export const DEFAULT_TEMPLATES: SopTemplate[] = [
  {
    id: 'tpl-us-youtube',
    name: 'US Faceless YouTube Video',
    category: 'US YouTube',
    description: 'End-to-end production workflow for high-CPM US finance & market videos.',
    steps: [
      {
        id: 'yt-1',
        title: 'Topic & High-CPM Keyword Research',
        proofHint: 'Google Doc / Keyword Sheet / Competitor Reference URL',
      },
      {
        id: 'yt-2',
        title: 'Hook & Full Script Writing',
        proofHint: 'Google Docs Script Link',
      },
      {
        id: 'yt-3',
        title: 'AI Voiceover Generation & Cleanup',
        proofHint: 'Google Drive / ElevenLabs Audio File Link',
      },
      {
        id: 'yt-4',
        title: 'Video Editing & B-Roll Assembly',
        proofHint: 'Google Drive / Cloud Render Video Link',
      },
      {
        id: 'yt-5',
        title: 'High-CTR Thumbnail Design',
        proofHint: 'Canva / Google Drive Thumbnail Link',
      },
      {
        id: 'yt-6',
        title: 'YouTube Upload, SEO Metadata & Publish',
        proofHint: 'YouTube Studio or Live Video URL',
      },
    ],
  },
  {
    id: 'tpl-freelancing',
    name: 'Freelance / Client Delivery',
    category: 'Freelancing',
    description: 'Structured client execution from scope approval to live deployment.',
    steps: [
      {
        id: 'fl-1',
        title: 'Scope & Requirement Confirmation',
        proofHint: 'Google Doc / Notion Scope URL',
      },
      {
        id: 'fl-2',
        title: 'Core Build & Preview Staging',
        proofHint: 'GitHub Repo / Vercel Preview URL',
      },
      {
        id: 'fl-3',
        title: 'QA Testing & Final Handover',
        proofHint: 'Live Production URL or Delivery Drive Link',
      },
    ],
  },
  {
    id: 'tpl-learning',
    name: 'AI & Web Dev Learning Sprint',
    category: 'Learning',
    description: 'Learn one concept and build a working proof-of-work without tutorial hopping.',
    steps: [
      {
        id: 'lr-1',
        title: 'Concept Study & Action Notes',
        proofHint: 'Notion / Google Doc Notes URL',
      },
      {
        id: 'lr-2',
        title: 'Hands-On Mini Build & Deploy',
        proofHint: 'GitHub Repo or Vercel Live Demo URL',
      },
    ],
  },
  {
    id: 'tpl-custom',
    name: 'Quick Custom Task SOP',
    category: 'Custom',
    description: 'Minimal 2-step proof-gated workflow for any custom goal.',
    steps: [
      {
        id: 'cu-1',
        title: 'Draft / Preparation Output',
        proofHint: 'Google Doc / Sheet / Reference URL',
      },
      {
        id: 'cu-2',
        title: 'Final Result Verification',
        proofHint: 'Final Deliverable URL',
      },
    ],
  },
];