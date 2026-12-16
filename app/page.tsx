'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { createClient, type SupabaseClient, type User as SupabaseUser } from '@supabase/supabase-js';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileAudio,
  FileText,
  FileVideo,
  Film,
  Flag,
  Folder,
  FolderOpen,
  Home,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Link2,
  ListChecks,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  User,
  Wand2,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide-react';

// ============================================================================
// SUPABASE CLIENT (SAFE INITIALIZATION FOR NEXT.JS BUILD)
// ============================================================================

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

let cachedSupabase: SupabaseClient | null = null;
function getSupabaseClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!cachedSupabase) {
    cachedSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return cachedSupabase;
}

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

type AccentColor = 'rose' | 'violet' | 'cyan' | 'emerald' | 'amber';
type RunStatus = 'pending' | 'in_progress' | 'completed' | 'left';
type ActiveScreen = 'home' | 'focus' | 'builder' | 'reports' | 'vault';

type BlueprintFieldType =
  | 'text_char'
  | 'textarea_char'
  | 'script_words'
  | 'url_or_text'
  | 'audio_upload'
  | 'video_multi'
  | 'image_upload'
  | 'file_upload';

interface BlueprintTool {
  id: string;
  name: string;
  url: string;
}

interface BlueprintField {
  id: string;
  label: string;
  type: BlueprintFieldType;
  required: boolean;
  maxLimit?: number;
  placeholder?: string;
}

interface BlueprintStep {
  id: string;
  title: string;
  estimatedMinutes: number;
  workPoints: string[];
  tools: BlueprintTool[];
  fields: BlueprintField[];
  submitLabel?: string;
}

interface SopBlueprint {
  id: string;
  name: string;
  description: string;
  accent: AccentColor;
  steps: BlueprintStep[];
}

interface UploadedFileMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  previewDataUrl?: string;
}

interface StepFieldValue {
  text?: string;
  files?: UploadedFileMeta[];
}

interface RunStepRecord {
  stepId: string;
  title: string;
  estimatedMinutes: number;
  workPoints: string[];
  checkedPoints: boolean[];
  tools: BlueprintTool[];
  fields: BlueprintField[];
  submitLabel?: string;
  completed: boolean;
  completedAt?: string;
  values: Record<string, StepFieldValue>;
  timeSpentSeconds: number;
}

interface TaskRun {
  id: string;
  title: string;
  blueprintId: string;
  categoryName: string;
  accent: AccentColor;
  status: RunStatus;
  milestoneMinutes: number;
  elapsedSeconds: number;
  isPaused: boolean;
  pauseCount: number;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  leftReason?: string;
  steps: RunStepRecord[];
  currentStepIndex: number;
}

interface AppData {
  blueprints: SopBlueprint[];
  runs: TaskRun[];
  activeRunId: string | null;
}

interface LaunchingOverlayState {
  title: string;
  categoryName: string;
  milestoneMinutes: number;
}

interface CompletedCelebrationState {
  run: TaskRun;
  focusScore: number;
}

interface SidebarMenuItem {
  tcode: string;
  label: string;
  description: string;
}

interface SidebarMenuGroup {
  id: string;
  title: string;
  items: SidebarMenuItem[];
}

// ============================================================================
// SAP EASY ACCESS MENU TREE (EVERY FORM & REPORT HAS ITS OWN T-CODE)
// ============================================================================

const SIDEBAR_TREE: SidebarMenuGroup[] = [
  {
    id: 'grp-home',
    title: 'FOCUS Easy Access',
    items: [
      { tcode: 'SMEN', label: 'Home Launchpad', description: 'Overview & T-Code Navigator' },
    ],
  },
  {
    id: 'grp-exec',
    title: 'Task Execution (Focus)',
    items: [
      { tcode: 'ZF01', label: 'New Task & Milestone', description: 'Open task creation & timer setup form' },
      { tcode: 'ZF02', label: 'Active Focus Window', description: 'Execute current SOP step (1 step a window)' },
      { tcode: 'ZF03', label: 'Run YouTube Video SOP', description: 'Start 7-window Video Blueprint directly' },
      { tcode: 'ZF04', label: 'Pending Task Queue', description: 'View & launch scheduled pending tasks' },
      { tcode: 'ZF05', label: 'Resume Left Tasks', description: 'Re-open stopped or left tasks' },
    ],
  },
  {
    id: 'grp-builder',
    title: 'SOP Blueprint Developer',
    items: [
      { tcode: 'ZB01', label: 'Blueprint Studio', description: 'Manage all SOP blueprints & steps' },
      { tcode: 'ZB02', label: 'Create Custom Blueprint', description: 'Open form to build a brand-new process' },
      { tcode: 'ZB03', label: 'Edit Video SOP Blueprint', description: 'Modify 7-window YouTube Video SOP' },
      { tcode: 'ZB04', label: 'Add Window / Step Form', description: 'Add custom tools & fields to blueprint' },
    ],
  },
  {
    id: 'grp-reports',
    title: 'Reports & Focus Analytics',
    items: [
      { tcode: 'ZR01', label: 'All Tasks & Focus KPI', description: 'Full focus score & milestone analytics' },
      { tcode: 'ZR02', label: 'Pending Tasks Report', description: 'Filter report to pending tasks' },
      { tcode: 'ZR03', label: 'In Progress Report', description: 'Filter report to active tasks' },
      { tcode: 'ZR04', label: 'Completed Tasks Report', description: 'Filter report to completed tasks' },
      { tcode: 'ZR05', label: 'Left / Stopped Report', description: 'Analyze abandoned tasks & reasons' },
    ],
  },
  {
    id: 'grp-vault',
    title: 'Work Vault & Exports',
    items: [
      { tcode: 'ZV01', label: 'Work Vault Matrix', description: 'Category, Title, Description & Step 1..N' },
      { tcode: 'ZV02', label: 'Export Excel (.xlsx)', description: '1-click download full Excel report' },
      { tcode: 'ZV03', label: 'Export CSV (.csv)', description: '1-click download CSV report' },
    ],
  },
  {
    id: 'grp-system',
    title: 'System & Cloud Sync',
    items: [
      { tcode: 'ZSYS1', label: 'Sync Cloud Now', description: 'Force save/sync with Supabase DB' },
      { tcode: 'ZSYS2', label: 'Download JSON Backup', description: 'Save full offline JSON snapshot' },
      { tcode: 'ZSYS3', label: 'Restore JSON Backup', description: 'Load data from JSON backup file' },
      { tcode: '/NEX', label: 'Logoff FOCUS', description: 'Sign out to SAP Logon screen' },
    ],
  },
];

// ============================================================================
// CONSTANTS, QUICK TOOL LIBRARY & DEFAULT BLUEPRINTS
// ============================================================================

const STORAGE_KEY_V3 = 'sop_focus_app_v3_data';

const FIELD_TYPE_LABELS: Record<BlueprintFieldType, string> = {
  text_char: 'Short Text (Char Limit)',
  textarea_char: 'Long Text / Description (Char Limit)',
  script_words: 'Script / Document (Word Limit)',
  url_or_text: 'Platform Link / URL or Status',
  audio_upload: 'Audio / Voiceover Upload',
  video_multi: 'Multi Video Clips Upload (Up to 30)',
  image_upload: 'Image / Thumbnail Upload',
  file_upload: 'Generic File Upload',
};

const QUICK_TOOL_LIBRARY: { group: string; tools: { name: string; url: string }[] }[] = [
  {
    group: 'SEO & Research',
    tools: [
      { name: 'Keywords Everywhere', url: 'https://keywordseverywhere.com/tools/free-youtube-tools/' },
      { name: 'Ahrefs YouTube Tool', url: 'https://ahrefs.com/youtube-keyword-tool' },
      { name: 'VidIQ', url: 'https://vidiq.com/' },
      { name: 'TubeBuddy', url: 'https://www.tubebuddy.com/' },
      { name: 'Google Trends', url: 'https://trends.google.com/' },
    ],
  },
  {
    group: 'AI Script & Description',
    tools: [
      { name: 'ChatGPT', url: 'https://chatgpt.com/' },
      { name: 'Gemini', url: 'https://gemini.google.com/' },
      { name: 'Claude', url: 'https://claude.ai/' },
      { name: 'Perplexity AI', url: 'https://www.perplexity.ai/' },
      { name: 'GravityWrite', url: 'https://gravitywrite.com/' },
    ],
  },
  {
    group: 'AI Voiceover',
    tools: [
      { name: 'ElevenLabs', url: 'https://elevenlabs.io/' },
      { name: 'Murf AI', url: 'https://murf.ai/' },
      { name: 'PlayHT', url: 'https://play.ht/' },
      { name: 'Google AI Studio TTS', url: 'https://aistudio.google.com/' },
      { name: 'Speechify', url: 'https://speechify.com/' },
    ],
  },
  {
    group: 'AI Video Clips',
    tools: [
      { name: 'Runway ML', url: 'https://runwayml.com/' },
      { name: 'Kling AI', url: 'https://klingai.com/' },
      { name: 'Pika Art', url: 'https://pika.art/' },
      { name: 'Luma Dream Machine', url: 'https://lumalabs.ai/dream-machine' },
      { name: 'Leonardo AI', url: 'https://leonardo.ai/' },
      { name: 'Pexels Free Videos', url: 'https://www.pexels.com/videos/' },
    ],
  },
  {
    group: 'Thumbnails & Design',
    tools: [
      { name: 'Canva', url: 'https://www.canva.com/' },
      { name: 'Ideogram AI', url: 'https://ideogram.ai/' },
      { name: 'Photopea', url: 'https://www.photopea.com/' },
      { name: 'Pikzels', url: 'https://pikzels.com/' },
      { name: 'Adobe Express', url: 'https://new.express.adobe.com/' },
    ],
  },
  {
    group: 'Video Editing Software',
    tools: [
      { name: 'CapCut', url: 'https://www.capcut.com/' },
      { name: 'DaVinci Resolve', url: 'https://www.blackmagicdesign.com/products/davinciresolve' },
      { name: 'Microsoft Clipchamp', url: 'https://clipchamp.com/' },
      { name: 'Adobe Premiere Pro', url: 'https://www.adobe.com/products/premiere.html' },
      { name: 'VN Video Editor', url: 'https://www.vlognow.me/' },
    ],
  },
];

const ACCENT_STYLES: Record<AccentColor, { badge: string; bar: string; dot: string }> = {
  cyan: {
    badge: 'bg-[#D6ECFA] text-[#0B4A7D] border-[#7EAAD0]',
    bar: 'from-[#3B82C4] via-[#5398D8] to-[#2B6CB0]',
    dot: 'bg-[#2B6CB0]',
  },
  amber: {
    badge: 'bg-[#FFF5B8] text-[#7A5400] border-[#D4B44C]',
    bar: 'from-[#D49B1A] via-[#E8B838] to-[#B8820E]',
    dot: 'bg-[#C98A00]',
  },
  emerald: {
    badge: 'bg-[#E1F3E6] text-[#17632E] border-[#7DB88E]',
    bar: 'from-[#2A8A47] via-[#3AA359] to-[#1E6E36]',
    dot: 'bg-[#2A8A47]',
  },
  violet: {
    badge: 'bg-[#EAE6FA] text-[#453185] border-[#A79AD1]',
    bar: 'from-[#5A469E] via-[#715BB8] to-[#473485]',
    dot: 'bg-[#5A469E]',
  },
  rose: {
    badge: 'bg-[#FCE4E4] text-[#8F1D1D] border-[#D99595]',
    bar: 'from-[#B53131] via-[#CC4545] to-[#912121]',
    dot: 'bg-[#B53131]',
  },
};

const CONFETTI_PIECES = [
  { left: '5%', delay: '0s', duration: '2.4s', color: '#3B82C4', rotate: '15deg' },
  { left: '12%', delay: '0.2s', duration: '2.8s', color: '#E8B838', rotate: '45deg' },
  { left: '18%', delay: '0.1s', duration: '2.2s', color: '#2A8A47', rotate: '90deg' },
  { left: '25%', delay: '0.35s', duration: '2.9s', color: '#6FB9E8', rotate: '120deg' },
  { left: '32%', delay: '0.05s', duration: '2.5s', color: '#8FA8C1', rotate: '30deg' },
  { left: '40%', delay: '0.4s', duration: '2.6s', color: '#E8B838', rotate: '70deg' },
  { left: '48%', delay: '0.15s', duration: '2.3s', color: '#3B82C4', rotate: '140deg' },
  { left: '55%', delay: '0.25s', duration: '2.7s', color: '#2A8A47', rotate: '25deg' },
  { left: '62%', delay: '0.08s', duration: '2.4s', color: '#D49B1A', rotate: '60deg' },
  { left: '70%', delay: '0.3s', duration: '2.8s', color: '#3B82C4', rotate: '110deg' },
  { left: '78%', delay: '0.12s', duration: '2.2s', color: '#E8B838', rotate: '85deg' },
  { left: '85%', delay: '0.38s', duration: '2.6s', color: '#6FB9E8', rotate: '150deg' },
  { left: '92%', delay: '0.04s', duration: '2.5s', color: '#2A8A47', rotate: '40deg' },
];

const YOUTUBE_VIDEO_BLUEPRINT: SopBlueprint = {
  id: 'bp-youtube-video-sop',
  name: 'YouTube Video Blueprint SOP',
  description:
    'Exact 7-window YouTube production workflow: Title Research, SEO Description, 10k Script, Voiceover, AI Clips (up to 30), Dual Thumbnails & Multi-Platform Publish.',
  accent: 'rose',
  steps: [
    {
      id: 'yt-win-1',
      title: 'Window 1: Research and Enter the Title of the Video',
      estimatedMinutes: 15,
      workPoints: [
        'Check trending keywords & search volume using Keywords Everywhere / Ahrefs',
        'Identify high-CTR curiosity gap suitable for US/target audience',
        'Finalize one crisp title within 150 characters',
      ],
      tools: [
        {
          id: 't-kwe',
          name: 'Keywords Everywhere',
          url: 'https://keywordseverywhere.com/tools/free-youtube-tools/',
        },
        {
          id: 't-ahrefs',
          name: 'Ahrefs YouTube Keyword Tool',
          url: 'https://ahrefs.com/youtube-keyword-tool',
        },
        { id: 't-vidiq', name: 'VidIQ', url: 'https://vidiq.com/' },
        { id: 't-tb', name: 'TubeBuddy', url: 'https://www.tubebuddy.com/' },
      ],
      fields: [
        {
          id: 'f-title',
          label: 'Video Title',
          type: 'text_char',
          required: true,
          maxLimit: 150,
          placeholder: 'Enter researched high-CTR video title (max 150 characters)...',
        },
      ],
      submitLabel: 'SAVE and Next',
    },
    {
      id: 'yt-win-2',
      title: 'Window 2: Generate SEO Friendly Description Using AI',
      estimatedMinutes: 10,
      workPoints: [
        'Use ChatGPT, Gemini, or Claude to craft keyword-rich first 2 lines',
        'Include chapter timestamps placeholder, hashtags, and clear viewer CTA',
        'Verify total description stays within 5,000 characters',
      ],
      tools: [
        { id: 't-chatgpt-2', name: 'ChatGPT', url: 'https://chatgpt.com/' },
        { id: 't-gemini-2', name: 'Gemini', url: 'https://gemini.google.com/' },
        { id: 't-claude-2', name: 'Claude', url: 'https://claude.ai/' },
        { id: 't-perp-2', name: 'Perplexity AI', url: 'https://www.perplexity.ai/' },
      ],
      fields: [
        {
          id: 'f-desc',
          label: 'SEO Friendly Video Description',
          type: 'textarea_char',
          required: true,
          maxLimit: 5000,
          placeholder: 'Paste or write full SEO-optimized YouTube description (max 5,000 char)...',
        },
      ],
      submitLabel: 'SAVE and Next',
    },
    {
      id: 'yt-win-3',
      title: 'Window 3: Generate the Best Video Script',
      estimatedMinutes: 25,
      workPoints: [
        'Write a strong first 30-second hook that immediately validates the title',
        'Structure body with pattern interrupts, stories, and smooth transitions',
        'Review pacing and keep within 10,000 words limit',
      ],
      tools: [
        { id: 't-gemini-3', name: 'Gemini', url: 'https://gemini.google.com/' },
        { id: 't-chatgpt-3', name: 'ChatGPT', url: 'https://chatgpt.com/' },
        { id: 't-claude-3', name: 'Claude', url: 'https://claude.ai/' },
        { id: 't-subscribr-3', name: 'Subscribr AI', url: 'https://subscribr.ai/' },
        { id: 't-gw-3', name: 'GravityWrite', url: 'https://gravitywrite.com/' },
      ],
      fields: [
        {
          id: 'f-script',
          label: 'Video Script',
          type: 'script_words',
          required: true,
          maxLimit: 10000,
          placeholder: 'Write or paste complete video script here (up to 10,000 words)...',
        },
      ],
      submitLabel: 'SAVE and Next',
    },
    {
      id: 'yt-win-4',
      title: 'Window 4: Generate Script to Voice (Voiceover)',
      estimatedMinutes: 15,
      workPoints: [
        'Convert finalized script into clear, natural-sounding voiceover',
        'Check pauses, pronunciation, and clean loudness levels',
        'Optionally attach voiceover file & enter short remarks',
      ],
      tools: [
        { id: 't-11labs', name: 'ElevenLabs', url: 'https://elevenlabs.io/' },
        { id: 't-murf', name: 'Murf AI', url: 'https://murf.ai/' },
        { id: 't-playht', name: 'PlayHT', url: 'https://play.ht/' },
        { id: 't-aistudio', name: 'Google AI Studio TTS', url: 'https://aistudio.google.com/' },
        { id: 't-speechify', name: 'Speechify', url: 'https://speechify.com/' },
      ],
      fields: [
        {
          id: 'f-voiceover',
          label: 'Upload the Voice Over',
          type: 'audio_upload',
          required: false,
          placeholder: 'Optional: Upload .mp3 / .wav voiceover file',
        },
        {
          id: 'f-voice-remarks',
          label: 'Remarks',
          type: 'text_char',
          required: true,
          maxLimit: 150,
          placeholder: 'e.g. Generated via ElevenLabs voice, cleaned pauses (max 150 char)',
        },
      ],
      submitLabel: 'SAVE and Next',
    },
    {
      id: 'yt-win-5',
      title: 'Window 5: Generate Video Clips from AI Tools',
      estimatedMinutes: 30,
      workPoints: [
        'Generate scene-matched visual clips using AI video tools or stock footage',
        'Upload optional video clips (Upload 1 to Upload 30) in sequence',
        'Optionally preview/export quick combined draft, then enter remarks',
      ],
      tools: [
        { id: 't-runway', name: 'Runway ML', url: 'https://runwayml.com/' },
        { id: 't-kling', name: 'Kling AI', url: 'https://klingai.com/' },
        { id: 't-pika', name: 'Pika Art', url: 'https://pika.art/' },
        { id: 't-luma', name: 'Luma Dream Machine', url: 'https://lumalabs.ai/dream-machine' },
        { id: 't-leonardo', name: 'Leonardo AI Motion', url: 'https://leonardo.ai/' },
        { id: 't-pexels', name: 'Pexels Stock Videos', url: 'https://www.pexels.com/videos/' },
      ],
      fields: [
        {
          id: 'f-clips',
          label: 'Upload AI Video Clips (Upload 1 to 30)',
          type: 'video_multi',
          required: false,
          maxLimit: 30,
          placeholder: 'Optional: Upload up to 30 video clips',
        },
        {
          id: 'f-clips-remarks',
          label: 'Remarks',
          type: 'text_char',
          required: true,
          maxLimit: 150,
          placeholder: 'e.g. 12 clips generated via Kling & Runway (max 150 char)',
        },
      ],
      submitLabel: 'SAVE & NEXT',
    },
    {
      id: 'yt-win-6',
      title: 'Window 6: Generate the Best Thumbnail for YouTube',
      estimatedMinutes: 15,
      workPoints: [
        'Create 2 high-contrast thumbnail variations for A/B testing',
        'Keep text under 3-4 bold words and verify readability on mobile',
        'Upload both required thumbnails (Upload 1 & Upload 2)',
      ],
      tools: [
        { id: 't-canva', name: 'Canva', url: 'https://www.canva.com/' },
        { id: 't-ideogram', name: 'Ideogram AI', url: 'https://ideogram.ai/' },
        { id: 't-photopea', name: 'Photopea', url: 'https://www.photopea.com/' },
        { id: 't-pikzels', name: 'Pikzels', url: 'https://pikzels.com/' },
        { id: 't-adobeexp', name: 'Adobe Express', url: 'https://new.express.adobe.com/' },
      ],
      fields: [
        {
          id: 'f-thumb-1',
          label: 'Thumbnail Upload 1',
          type: 'image_upload',
          required: true,
          placeholder: 'Upload primary thumbnail image (.png / .jpg)',
        },
        {
          id: 'f-thumb-2',
          label: 'Thumbnail Upload 2',
          type: 'image_upload',
          required: true,
          placeholder: 'Upload A/B test thumbnail image (.png / .jpg)',
        },
      ],
      submitLabel: 'SAVE AND NEXT',
    },
    {
      id: 'yt-win-7',
      title: 'Window 7: Edit the Video and Upload on Main Platforms',
      estimatedMinutes: 30,
      workPoints: [
        'Finalize cuts, captions, SFX & background music in editing software',
        'Upload and schedule/publish across YouTube, Facebook & Instagram',
        'Record published links or upload confirmation for each platform',
      ],
      tools: [
        { id: 't-capcut', name: 'CapCut', url: 'https://www.capcut.com/' },
        {
          id: 't-davinci',
          name: 'DaVinci Resolve',
          url: 'https://www.blackmagicdesign.com/products/davinciresolve',
        },
        { id: 't-clipchamp', name: 'Microsoft Clipchamp', url: 'https://clipchamp.com/' },
        {
          id: 't-premiere',
          name: 'Adobe Premiere Pro',
          url: 'https://www.adobe.com/products/premiere.html',
        },
        { id: 't-vn', name: 'VN Video Editor', url: 'https://www.vlognow.me/' },
      ],
      fields: [
        {
          id: 'f-plat-yt',
          label: 'YOUTUBE',
          type: 'url_or_text',
          required: true,
          placeholder: 'Paste YouTube link or Published/Scheduled status *',
        },
        {
          id: 'f-plat-fb',
          label: 'FACEBOOK',
          type: 'url_or_text',
          required: true,
          placeholder: 'Paste Facebook video/reel link or status *',
        },
        {
          id: 'f-plat-ig',
          label: 'INSTAGRAM',
          type: 'url_or_text',
          required: true,
          placeholder: 'Paste Instagram reel link or status *',
        },
        {
          id: 'f-plat-other1',
          label: 'OTHER Platform 1',
          type: 'url_or_text',
          required: false,
          placeholder: 'Optional (e.g. X / LinkedIn / Shorts link)',
        },
        {
          id: 'f-plat-other2',
          label: 'OTHER Platform 2',
          type: 'url_or_text',
          required: false,
          placeholder: 'Optional platform link or note',
        },
        {
          id: 'f-plat-other3',
          label: 'OTHER Platform 3',
          type: 'url_or_text',
          required: false,
          placeholder: 'Optional platform link or note',
        },
      ],
      submitLabel: 'Submit the Task',
    },
  ],
};

function makeStandardStep(
  id: string,
  title: string,
  estimatedMinutes: number,
  workPoints: string[],
  tools: BlueprintTool[] = []
): BlueprintStep {
  return {
    id,
    title,
    estimatedMinutes,
    workPoints,
    tools,
    fields: [
      {
        id: `${id}-heading`,
        label: 'Work Heading',
        type: 'text_char',
        required: true,
        maxLimit: 150,
        placeholder: `Summary heading for ${title}...`,
      },
      {
        id: `${id}-notes`,
        label: 'Work Done / Test / Notes',
        type: 'textarea_char',
        required: true,
        maxLimit: 5000,
        placeholder: 'Write work completed, test results, or key outcomes...',
      },
      {
        id: `${id}-link`,
        label: 'Proof Link (Optional)',
        type: 'url_or_text',
        required: false,
        placeholder: 'Optional https://... proof link',
      },
    ],
    submitLabel: 'SAVE and Next',
  };
}

const DEFAULT_BLUEPRINTS: SopBlueprint[] = [
  YOUTUBE_VIDEO_BLUEPRINT,
  {
    id: 'bp-freelance',
    name: 'Freelancing & Client Delivery',
    description: 'Structured client execution SOP from scope confirmation to polished handoff.',
    accent: 'violet',
    steps: [
      makeStandardStep('fl-1', 'Scope Lock & Requirement Breakdown', 15, [
        'Review client brief and list exact deliverables and acceptance criteria',
        'Note all missing assets/credentials and request them upfront',
        'Confirm delivery deadline and milestone expectation in writing',
      ]),
      makeStandardStep('fl-2', 'Core Work Execution & First Draft', 40, [
        'Complete 100% of primary deliverable requirements without shortcuts',
        'Keep files cleanly named and organized in a shareable folder',
        'Document key decisions or assumptions made during work',
      ]),
      makeStandardStep('fl-3', 'Self-QA Audit & Client Handoff', 20, [
        'Check deliverable line-by-line against original client brief',
        'Send final deliverable link + crisp summary of outcomes',
        'Log invoice/payment status and archive delivery record',
      ]),
    ],
  },
  {
    id: 'bp-webdev',
    name: 'Web Dev & Skill Execution',
    description: 'Clean build-test-deploy SOP for shipping web apps error-free on GitHub + Vercel.',
    accent: 'cyan',
    steps: [
      makeStandardStep(
        'wd-1',
        'Feature Plan & Build Implementation',
        35,
        [
          'Define exact user goal, UI states, and edge cases before updating code',
          'Implement requested functionality and verify local preview on localhost:3000',
          'Confirm data persistence works cleanly after browser refresh',
        ],
        [
          { id: 't-gh', name: 'GitHub', url: 'https://github.com/' },
          { id: 't-vercel', name: 'Vercel Dashboard', url: 'https://vercel.com/' },
        ]
      ),
      makeStandardStep('wd-2', 'Production Build Check & Live Deploy', 15, [
        'Run npm run build in PowerShell and verify zero errors',
        'Commit changes and push to GitHub main branch',
        'Verify live Vercel deployment URL works smoothly',
      ]),
    ],
  },
  {
    id: 'bp-daily-sprint',
    name: 'Custom / Daily Deep Sprint',
    description: 'Distraction-free daily deep work sprint to finish high-leverage tasks fast.',
    accent: 'emerald',
    steps: [
      makeStandardStep('ds-1', 'Environment Lock & Deep Execution', 30, [
        'Silence notifications and close unrelated tabs',
        'Focus on the single highest-priority deliverable until finished',
      ]),
      makeStandardStep('ds-2', 'Review, Archive & Next Action', 10, [
        'Verify quality and save all outputs safely',
        'Log summary and next day starting action',
      ]),
    ],
  },
];

// ============================================================================
// UTILITY HELPERS
// ============================================================================

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatReadableDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function calculateRunFocusScore(run: TaskRun): number | null {
  if (run.status === 'pending') return null;
  const milestoneSec = Math.max(60, run.milestoneMinutes * 60);
  const completedSteps = run.steps.filter((s) => s.completed).length;
  const totalSteps = Math.max(1, run.steps.length);

  if (run.status === 'completed') {
    let score = 100;
    if (run.elapsedSeconds > milestoneSec) {
      const overtimeRatio = (run.elapsedSeconds - milestoneSec) / milestoneSec;
      score -= Math.min(25, Math.round(overtimeRatio * 25));
    }
    score -= Math.min(20, run.pauseCount * 4);
    return Math.max(40, Math.min(100, score));
  }

  if (run.status === 'left') {
    const progressRatio = completedSteps / totalSteps;
    const score = Math.round(progressRatio * 45) - Math.min(15, run.pauseCount * 3);
    return Math.max(5, Math.min(50, score));
  }

  let score = 92 - Math.min(20, run.pauseCount * 4);
  if (run.elapsedSeconds > milestoneSec) {
    const overtimeRatio = (run.elapsedSeconds - milestoneSec) / milestoneSec;
    score -= Math.min(20, Math.round(overtimeRatio * 20));
  }
  return Math.max(30, Math.min(100, score));
}

function getFocusLabel(score: number): { label: string; color: string } {
  if (score >= 85) return { label: 'Peak Focus', color: 'text-[#17632E]' };
  if (score >= 70) return { label: 'Strong Focus', color: 'text-[#0B4A7D]' };
  if (score >= 50) return { label: 'Moderate Focus', color: 'text-[#8C5B00]' };
  return { label: 'Needs Reset', color: 'text-[#8F1D1D]' };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function summarizeStepOutput(step: RunStepRecord): string {
  if (!step.completed) return 'Pending';
  const parts: string[] = [];
  step.fields.forEach((f) => {
    const val = step.values[f.id];
    if (!val) return;
    if (val.text && val.text.trim()) {
      parts.push(`${f.label}: ${val.text.trim()}`);
    }
    if (val.files && val.files.length > 0) {
      parts.push(`${f.label}: [${val.files.map((fl) => fl.name).join(', ')}]`);
    }
  });
  return parts.length > 0 ? parts.join(' | ') : 'Completed';
}

function extractRunVaultTitle(run: TaskRun): string {
  const step1 = run.steps[0];
  if (step1) {
    const firstTextField = step1.fields.find(
      (f) => f.type === 'text_char' || f.type === 'textarea_char'
    );
    const val = firstTextField ? step1.values[firstTextField.id]?.text?.trim() : '';
    if (val) return val;
  }
  return run.title;
}

function extractRunVaultDescription(run: TaskRun): string {
  const step2 = run.steps[1];
  if (step2) {
    const descField = step2.fields.find(
      (f) => f.type === 'textarea_char' || f.type === 'text_char'
    );
    const val = descField ? step2.values[descField.id]?.text?.trim() : '';
    if (val) return val;
  }
  return `${run.categoryName} (${run.steps.filter((s) => s.completed).length}/${run.steps.length} steps)`;
}

function compressImageToDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxW = 360;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(undefined);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        } catch {
          resolve(undefined);
        }
      };
      img.onerror = () => resolve(undefined);
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// MAIN APPLICATION COMPONENT — FOCUS (SAP GUI + SUPABASE CLOUD EDITION)
// ============================================================================

export default function FocusSapWorkspaceApp() {
  // Auth & Cloud Sync State
  const [authChecking, setAuthChecking] = useState(true);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);

  // SAP Logon Form State
  const [sapClientCode, setSapClientCode] = useState('800');
  const [sapLanguage, setSapLanguage] = useState('EN');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'offline' | 'error'>(
    'idle'
  );
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('');
  const cloudLoadedRef = useRef(false);

  // Core App Data
  const [data, setData] = useState<AppData>({
    blueprints: DEFAULT_BLUEPRINTS,
    runs: [],
    activeRunId: null,
  });
  const [isHydrated, setIsHydrated] = useState(false);

  // Navigation & Compact Layout State
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'grp-home': true,
    'grp-exec': true,
    'grp-builder': true,
    'grp-reports': true,
    'grp-vault': true,
    'grp-system': false,
  });
  const [strictFocus, setStrictFocus] = useState(false);
  const [tCodeInput, setTCodeInput] = useState('SMEN');

  // Animations & Status Bar
  const [launchingOverlay, setLaunchingOverlay] = useState<LaunchingOverlayState | null>(null);
  const [stepCelebration, setStepCelebration] = useState<string | null>(null);
  const [completedCelebration, setCompletedCelebration] =
    useState<CompletedCelebrationState | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    type: 'success' | 'info' | 'error';
  }>({ text: 'FOCUS System Ready — Enter T-Code or select a path from Left Menu.', type: 'success' });

  // Session Media ObjectURLs
  const sessionMediaUrlsRef = useRef<Record<string, string>>({});
  const [mediaVersion, setMediaVersion] = useState(0);

  // Active Step Form State
  const [draftValues, setDraftValues] = useState<Record<string, StepFieldValue>>({});
  const [stepFormError, setStepFormError] = useState<string | null>(null);

  // Browser Local Video Combiner
  const [isCombiningVideo, setIsCombiningVideo] = useState(false);
  const [combineProgress, setCombineProgress] = useState('');
  const [combinedVideoUrl, setCombinedVideoUrl] = useState<string | null>(null);

  // New Task + Milestone Modal
  const [showNewRunModal, setShowNewRunModal] = useState(false);
  const [newRunTitle, setNewRunTitle] = useState('');
  const [newRunBlueprintId, setNewRunBlueprintId] = useState(DEFAULT_BLUEPRINTS[0].id);
  const [milestoneHours, setMilestoneHours] = useState(1);
  const [milestoneMins, setMilestoneMins] = useState(30);

  // Leave Task Modal
  const [leaveTargetRunId, setLeaveTargetRunId] = useState<string | null>(null);
  const [leaveReasonInput, setLeaveReasonInput] = useState('');

  // Pending Milestone Edit Modal
  const [editMilestoneRunId, setEditMilestoneRunId] = useState<string | null>(null);
  const [editMilestoneHours, setEditMilestoneHours] = useState(0);
  const [editMilestoneMins, setEditMilestoneMins] = useState(30);

  // Reports Filter
  const [reportFilter, setReportFilter] = useState<'all' | RunStatus>('all');

  // Work Vault Filter & Viewer Modal
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultCategoryFilter, setVaultCategoryFilter] = useState('ALL');
  const [viewingVaultRunId, setViewingVaultRunId] = useState<string | null>(null);

  // Blueprint Builder State
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string>(DEFAULT_BLUEPRINTS[0].id);
  const [showNewBlueprintForm, setShowNewBlueprintForm] = useState(false);
  const [newBpName, setNewBpName] = useState('');
  const [newBpDesc, setNewBpDesc] = useState('');
  const [newBpAccent, setNewBpAccent] = useState<AccentColor>('cyan');

  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [showStepEditor, setShowStepEditor] = useState(false);
  const [stepDraftTitle, setStepDraftTitle] = useState('');
  const [stepDraftMinutes, setStepDraftMinutes] = useState(15);
  const [stepDraftWorkPoints, setStepDraftWorkPoints] = useState('');
  const [stepDraftSubmitLabel, setStepDraftSubmitLabel] = useState('SAVE and Next');
  const [stepDraftTools, setStepDraftTools] = useState<BlueprintTool[]>([]);
  const [stepDraftFields, setStepDraftFields] = useState<BlueprintField[]>([]);

  const [customToolName, setCustomToolName] = useState('');
  const [customToolUrl, setCustomToolUrl] = useState('');

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<BlueprintFieldType>('text_char');
  const [newFieldRequired, setNewFieldRequired] = useState(true);
  const [newFieldLimit, setNewFieldLimit] = useState(150);
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState('');

  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setStatusMessage({ text, type });
  }, []);

  // ============================================================================
  // LOAD LOCAL CACHE & SUPABASE AUTH SESSION
  // ============================================================================

  const loadLocalCache = useCallback((): AppData => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_V3);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AppData>;
        return {
          blueprints:
            Array.isArray(parsed.blueprints) && parsed.blueprints.length > 0
              ? parsed.blueprints
              : DEFAULT_BLUEPRINTS,
          runs: Array.isArray(parsed.runs) ? parsed.runs : [],
          activeRunId: typeof parsed.activeRunId === 'string' ? parsed.activeRunId : null,
        };
      }
    } catch {
      // Fallback
    }
    return { blueprints: DEFAULT_BLUEPRINTS, runs: [], activeRunId: null };
  }, []);

  const syncWorkspaceToCloud = useCallback(
    async (userId: string, payload: AppData) => {
      const sb = getSupabaseClient();
      if (!sb) return;
      setSyncState('syncing');
      const { error } = await sb.from('sop_workspaces').upsert(
        {
          user_id: userId,
          data: payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      if (error) {
        setSyncState('error');
        showToast(`Cloud sync error: ${error.message}`, 'error');
      } else {
        setSyncState('synced');
        setLastSyncedTime(
          new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        );
      }
    },
    [showToast]
  );

  const fetchCloudWorkspace = useCallback(
    async (user: SupabaseUser) => {
      const sb = getSupabaseClient();
      const localData = loadLocalCache();
      if (!sb) {
        setData(localData);
        setIsHydrated(true);
        return;
      }

      setSyncState('syncing');
      const { data: row, error } = await sb
        .from('sop_workspaces')
        .select('data, updated_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        setData(localData);
        setSyncState('error');
        setIsHydrated(true);
        cloudLoadedRef.current = true;
        showToast(`Loaded local cache (Cloud fetch error: ${error.message})`, 'error');
        return;
      }

      if (row && row.data && typeof row.data === 'object') {
        const cloudParsed = row.data as Partial<AppData>;
        const merged: AppData = {
          blueprints:
            Array.isArray(cloudParsed.blueprints) && cloudParsed.blueprints.length > 0
              ? cloudParsed.blueprints
              : localData.blueprints,
          runs: Array.isArray(cloudParsed.runs) ? cloudParsed.runs : localData.runs,
          activeRunId:
            typeof cloudParsed.activeRunId === 'string'
              ? cloudParsed.activeRunId
              : localData.activeRunId,
        };
        setData(merged);
        setSelectedBlueprintId(merged.blueprints[0]?.id ?? DEFAULT_BLUEPRINTS[0].id);
        setSyncState('synced');
        setLastSyncedTime(
          new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        );
      } else {
        // First time cloud login: migrate local data up to Supabase
        setData(localData);
        setSelectedBlueprintId(localData.blueprints[0]?.id ?? DEFAULT_BLUEPRINTS[0].id);
        await syncWorkspaceToCloud(user.id, localData);
      }

      cloudLoadedRef.current = true;
      setIsHydrated(true);
    },
    [loadLocalCache, showToast, syncWorkspaceToCloud]
  );

  // Check initial auth session on mount
  useEffect(() => {
    const sb = getSupabaseClient();
    const local = loadLocalCache();
    setData(local);
    setSelectedBlueprintId(local.blueprints[0]?.id ?? DEFAULT_BLUEPRINTS[0].id);

    if (!sb) {
      setSyncState('offline');
      setAuthChecking(false);
      setIsHydrated(true);
      return;
    }

    sb.auth.getSession().then(({ data: sessionData }) => {
      const user = sessionData.session?.user ?? null;
      setSupabaseUser(user);
      setAuthChecking(false);
      if (user) {
        fetchCloudWorkspace(user);
      } else {
        setIsHydrated(true);
      }
    });

    const {
      data: { subscription },
    } = sb.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setSupabaseUser(user);
      if (user) {
        setOfflineMode(false);
        fetchCloudWorkspace(user);
      } else {
        cloudLoadedRef.current = false;
        setSyncState('idle');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchCloudWorkspace, loadLocalCache]);

  // Save to LocalStorage instantly + Debounced Cloud Auto-Sync to Supabase
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(data));
    } catch {
      // Ignore quota
    }

    if (!supabaseUser || !cloudLoadedRef.current) return;
    const timeout = setTimeout(() => {
      syncWorkspaceToCloud(supabaseUser.id, data);
    }, 1400);

    return () => clearTimeout(timeout);
  }, [data, isHydrated, supabaseUser, syncWorkspaceToCloud]);

  // SAP Logon / Sign Up Handlers
  const handleSapLogonSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const sb = getSupabaseClient();
    if (!sb) {
      setAuthError(
        'Supabase keys not detected in .env.local. Restart npm run dev after saving .env.local, or use Offline Mode.'
      );
      return;
    }

    const email = authEmail.trim();
    if (!email || !authPassword) {
      setAuthError('Enter both User (Email) and Password to logon.');
      return;
    }

    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email, password: authPassword });
        if (error) {
          setAuthError(error.message);
        } else {
          showToast(`Logged into FOCUS Client ${sapClientCode} as ${email}`, 'success');
        }
      } else {
        const { data: signUpRes, error } = await sb.auth.signUp({
          email,
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
        } else if (signUpRes.session) {
          showToast(`Account created & logged into FOCUS Client ${sapClientCode}!`, 'success');
        } else {
          setAuthNotice(
            'Account created! Check your Gmail inbox to confirm email (or disable Confirm Email in Supabase Auth settings), then Logon.'
          );
          setAuthMode('login');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSapLogoff = async () => {
    const sb = getSupabaseClient();
    if (sb && supabaseUser) {
      await syncWorkspaceToCloud(supabaseUser.id, data);
      await sb.auth.signOut();
    }
    setSupabaseUser(null);
    setOfflineMode(false);
    setActiveScreen('home');
    setAuthPassword('');
    showToast('Logged off from FOCUS session.', 'info');
  };

  // ============================================================================
  // DERIVED STATE & TIMER
  // ============================================================================

  const activeRun = useMemo(
    () => data.runs.find((r) => r.id === data.activeRunId) ?? null,
    [data.runs, data.activeRunId]
  );

  const currentStep = useMemo(() => {
    if (!activeRun || activeRun.status !== 'in_progress') return null;
    return activeRun.steps[activeRun.currentStepIndex] ?? null;
  }, [activeRun]);

  useEffect(() => {
    if (!currentStep) {
      setDraftValues({});
      setStepFormError(null);
      return;
    }
    setDraftValues(currentStep.values ? { ...currentStep.values } : {});
    setStepFormError(null);
    setCombinedVideoUrl(null);
  }, [activeRun?.id, activeRun?.currentStepIndex, currentStep?.stepId]);

  useEffect(() => {
    if (!activeRun || activeRun.status !== 'in_progress' || activeRun.isPaused) return;
    const interval = setInterval(() => {
      setData((prev) => ({
        ...prev,
        runs: prev.runs.map((run) => {
          if (run.id !== prev.activeRunId || run.status !== 'in_progress' || run.isPaused) {
            return run;
          }
          return {
            ...run,
            elapsedSeconds: run.elapsedSeconds + 1,
            steps: run.steps.map((st, idx) =>
              idx === run.currentStepIndex
                ? { ...st, timeSpentSeconds: st.timeSpentSeconds + 1 }
                : st
            ),
          };
        }),
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRun?.id, activeRun?.status, activeRun?.isPaused]);

  const reportStats = useMemo(() => {
    const pending = data.runs.filter((r) => r.status === 'pending');
    const inProgress = data.runs.filter((r) => r.status === 'in_progress');
    const completed = data.runs.filter((r) => r.status === 'completed');
    const left = data.runs.filter((r) => r.status === 'left');

    const scoredRuns = data.runs
      .map((r) => calculateRunFocusScore(r))
      .filter((s): s is number => s !== null);

    const avgFocusScore =
      scoredRuns.length > 0
        ? Math.round(scoredRuns.reduce((acc, s) => acc + s, 0) / scoredRuns.length)
        : 0;

    const totalFocusedSeconds = data.runs.reduce((acc, r) => acc + r.elapsedSeconds, 0);
    const avgCompletionSeconds =
      completed.length > 0
        ? Math.round(completed.reduce((acc, r) => acc + r.elapsedSeconds, 0) / completed.length)
        : 0;

    const withinMilestoneCount = completed.filter(
      (r) => r.elapsedSeconds <= r.milestoneMinutes * 60
    ).length;

    const milestoneHitRate =
      completed.length > 0 ? Math.round((withinMilestoneCount / completed.length) * 100) : 0;

    const totalFinishedOrLeft = completed.length + left.length;
    const completionRate =
      totalFinishedOrLeft > 0 ? Math.round((completed.length / totalFinishedOrLeft) * 100) : 0;

    return {
      pending,
      inProgress,
      completed,
      left,
      avgFocusScore,
      hasStartedTasks: scoredRuns.length > 0,
      totalFocusedSeconds,
      avgCompletionSeconds,
      withinMilestoneCount,
      milestoneHitRate,
      completionRate,
    };
  }, [data.runs]);

  const filteredReportRuns = useMemo(() => {
    if (reportFilter === 'all') return data.runs;
    return data.runs.filter((r) => r.status === reportFilter);
  }, [data.runs, reportFilter]);

  const filteredVaultRuns = useMemo(() => {
    const q = vaultSearch.trim().toLowerCase();
    return data.runs.filter((run) => {
      const catMatch =
        vaultCategoryFilter === 'ALL' || run.categoryName === vaultCategoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        extractRunVaultTitle(run).toLowerCase().includes(q) ||
        extractRunVaultDescription(run).toLowerCase().includes(q) ||
        run.title.toLowerCase().includes(q) ||
        run.categoryName.toLowerCase().includes(q) ||
        run.steps.some((st) => summarizeStepOutput(st).toLowerCase().includes(q))
      );
    });
  }, [data.runs, vaultSearch, vaultCategoryFilter]);

  const maxVaultSteps = useMemo(() => {
    const max = filteredVaultRuns.reduce((m, r) => Math.max(m, r.steps.length), 0);
    return Math.max(max, 7);
  }, [filteredVaultRuns]);

  const uniqueVaultCategories = useMemo(() => {
    const set = new Set<string>();
    data.blueprints.forEach((b) => set.add(b.name));
    data.runs.forEach((r) => set.add(r.categoryName));
    return Array.from(set);
  }, [data.blueprints, data.runs]);

  const viewingVaultRun = useMemo(
    () => data.runs.find((r) => r.id === viewingVaultRunId) ?? null,
    [data.runs, viewingVaultRunId]
  );

  const selectedBlueprint = useMemo(
    () => data.blueprints.find((b) => b.id === selectedBlueprintId) ?? data.blueprints[0] ?? null,
    [data.blueprints, selectedBlueprintId]
  );

  const activeRunProgress = useMemo(() => {
    if (!activeRun) {
      return { done: 0, total: 0, percent: 0, remainingSec: 0, isOvertime: false, timeRatio: 0 };
    }
    const total = activeRun.steps.length;
    const done = activeRun.steps.filter((s) => s.completed).length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    const milestoneSec = Math.max(60, activeRun.milestoneMinutes * 60);
    const remainingSec = milestoneSec - activeRun.elapsedSeconds;
    const isOvertime = remainingSec < 0;
    const timeRatio = Math.min(100, Math.round((activeRun.elapsedSeconds / milestoneSec) * 100));
    return { done, total, percent, remainingSec, isOvertime, timeRatio };
  }, [activeRun]);

  // ============================================================================
  // TASK RUN ACTIONS
  // ============================================================================

  const openCreateRunModal = (preselectBlueprintId?: string) => {
    const bp =
      data.blueprints.find((b) => b.id === (preselectBlueprintId ?? newRunBlueprintId)) ??
      data.blueprints[0];
    if (!bp) return;
    const suggestedMins = Math.max(
      15,
      bp.steps.reduce((acc, s) => acc + s.estimatedMinutes, 0)
    );
    setNewRunBlueprintId(bp.id);
    setNewRunTitle(`${bp.name} #${data.runs.length + 1}`);
    setMilestoneHours(Math.floor(suggestedMins / 60));
    setMilestoneMins(suggestedMins % 60);
    setShowNewRunModal(true);
  };

  const handleSelectModalBlueprint = (bpId: string) => {
    setNewRunBlueprintId(bpId);
    const bp = data.blueprints.find((b) => b.id === bpId);
    if (!bp) return;
    const suggestedMins = Math.max(
      15,
      bp.steps.reduce((acc, s) => acc + s.estimatedMinutes, 0)
    );
    setNewRunTitle(`${bp.name} #${data.runs.length + 1}`);
    setMilestoneHours(Math.floor(suggestedMins / 60));
    setMilestoneMins(suggestedMins % 60);
  };

  const triggerLaunchAnimation = (title: string, categoryName: string, milestoneMinutes: number) => {
    setLaunchingOverlay({ title, categoryName, milestoneMinutes });
    setTimeout(() => setLaunchingOverlay(null), 1050);
  };

  const handleCreateRun = (mode: 'start_now' | 'save_pending') => {
    const bp = data.blueprints.find((b) => b.id === newRunBlueprintId);
    if (!bp) return;
    if (bp.steps.length === 0) {
      showToast('Add at least 1 window/step in Blueprint Builder first.', 'error');
      return;
    }

    const totalMilestoneMinutes = Math.max(5, milestoneHours * 60 + milestoneMins);
    const cleanTitle = newRunTitle.trim() || `${bp.name} Run`;
    const nowIso = new Date().toISOString();

    const newRun: TaskRun = {
      id: uid('run'),
      title: cleanTitle,
      blueprintId: bp.id,
      categoryName: bp.name,
      accent: bp.accent,
      status: mode === 'start_now' ? 'in_progress' : 'pending',
      milestoneMinutes: totalMilestoneMinutes,
      elapsedSeconds: 0,
      isPaused: mode !== 'start_now',
      pauseCount: 0,
      createdAt: nowIso,
      startedAt: mode === 'start_now' ? nowIso : undefined,
      steps: bp.steps.map((st) => ({
        stepId: st.id,
        title: st.title,
        estimatedMinutes: st.estimatedMinutes,
        workPoints: [...st.workPoints],
        checkedPoints: st.workPoints.map(() => false),
        tools: st.tools.map((t) => ({ ...t })),
        fields: st.fields.map((f) => ({ ...f })),
        submitLabel: st.submitLabel,
        completed: false,
        values: {},
        timeSpentSeconds: 0,
      })),
      currentStepIndex: 0,
    };

    setData((prev) => ({
      ...prev,
      runs: [
        newRun,
        ...prev.runs.map((r) =>
          mode === 'start_now' && r.status === 'in_progress' ? { ...r, isPaused: true } : r
        ),
      ],
      activeRunId: mode === 'start_now' ? newRun.id : prev.activeRunId,
    }));

    setShowNewRunModal(false);

    if (mode === 'start_now') {
      setActiveScreen('focus');
      setTCodeInput('ZF02');
      triggerLaunchAnimation(newRun.title, newRun.categoryName, newRun.milestoneMinutes);
      showToast(`Launched "${newRun.title}" (${totalMilestoneMinutes}m milestone).`, 'success');
    } else {
      showToast(`Saved "${newRun.title}" in Pending Queue (ZF04).`, 'info');
    }
  };

  const handleStartOrResumeRun = (runId: string) => {
    const target = data.runs.find((r) => r.id === runId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const firstIncompleteIdx = target.steps.findIndex((s) => !s.completed);
    const nextIdx = firstIncompleteIdx >= 0 ? firstIncompleteIdx : 0;

    setData((prev) => ({
      ...prev,
      activeRunId: runId,
      runs: prev.runs.map((r) => {
        if (r.id === runId) {
          return {
            ...r,
            status: 'in_progress',
            isPaused: false,
            startedAt: r.startedAt ?? nowIso,
            finishedAt: undefined,
            leftReason: undefined,
            currentStepIndex: nextIdx,
          };
        }
        if (r.status === 'in_progress') return { ...r, isPaused: true };
        return r;
      }),
    }));

    setActiveScreen('focus');
    setTCodeInput('ZF02');
    triggerLaunchAnimation(target.title, target.categoryName, target.milestoneMinutes);
    showToast(`Active task: "${target.title}".`, 'success');
  };

  const handleTogglePause = () => {
    if (!activeRun || activeRun.status !== 'in_progress') return;
    const willPause = !activeRun.isPaused;
    setData((prev) => ({
      ...prev,
      runs: prev.runs.map((r) =>
        r.id === activeRun.id
          ? { ...r, isPaused: willPause, pauseCount: willPause ? r.pauseCount + 1 : r.pauseCount }
          : r
      ),
    }));
    showToast(willPause ? 'Timer paused.' : 'Timer resumed.', 'info');
  };

  const handleToggleWorkPoint = (pointIndex: number) => {
    if (!activeRun || !currentStep) return;
    setData((prev) => ({
      ...prev,
      runs: prev.runs.map((r) => {
        if (r.id !== activeRun.id) return r;
        return {
          ...r,
          steps: r.steps.map((st, idx) =>
            idx === r.currentStepIndex
              ? {
                  ...st,
                  checkedPoints: st.checkedPoints.map((val, pIdx) =>
                    pIdx === pointIndex ? !val : val
                  ),
                }
              : st
          ),
        };
      }),
    }));
  };

  const handleFieldTextChange = (field: BlueprintField, value: string) => {
    setStepFormError(null);
    let nextVal = value;
    if (
      (field.type === 'text_char' || field.type === 'textarea_char') &&
      field.maxLimit &&
      value.length > field.maxLimit
    ) {
      nextVal = value.slice(0, field.maxLimit);
    }
    setDraftValues((prev) => ({
      ...prev,
      [field.id]: { ...prev[field.id], text: nextVal },
    }));
  };

  const handleFieldFileUpload = async (field: BlueprintField, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setStepFormError(null);

    const existing = draftValues[field.id]?.files ?? [];
    const maxAllowed = field.type === 'video_multi' ? field.maxLimit ?? 30 : 1;
    const incoming = Array.from(fileList);

    const newMetas: UploadedFileMeta[] = [];
    for (const file of incoming) {
      if (field.type === 'video_multi' && existing.length + newMetas.length >= maxAllowed) {
        showToast(`Maximum ${maxAllowed} clips allowed.`, 'info');
        break;
      }
      const fileId = uid('file');
      sessionMediaUrlsRef.current[fileId] = URL.createObjectURL(file);

      let previewDataUrl: string | undefined;
      if (field.type === 'image_upload') {
        previewDataUrl = await compressImageToDataUrl(file);
      }

      newMetas.push({
        id: fileId,
        name: file.name,
        size: file.size,
        type: file.type,
        previewDataUrl,
      });
    }

    setMediaVersion((v) => v + 1);
    setDraftValues((prev) => ({
      ...prev,
      [field.id]: {
        ...prev[field.id],
        files: field.type === 'video_multi' ? [...existing, ...newMetas] : newMetas.slice(0, 1),
      },
    }));
  };

  const handleRemoveUploadedFile = (fieldId: string, fileId: string) => {
    setDraftValues((prev) => ({
      ...prev,
      [fieldId]: {
        ...prev[fieldId],
        files: (prev[fieldId]?.files ?? []).filter((f) => f.id !== fileId),
      },
    }));
  };

  // Optional Browser Video Combiner
  const sessionVoiceoverFile = useMemo(() => {
    if (!activeRun) return null;
    for (const st of activeRun.steps) {
      for (const f of st.fields) {
        if (f.type === 'audio_upload') {
          const uploaded = st.values[f.id]?.files?.[0];
          if (uploaded && sessionMediaUrlsRef.current[uploaded.id]) {
            return { meta: uploaded, url: sessionMediaUrlsRef.current[uploaded.id] };
          }
        }
      }
    }
    return null;
  }, [activeRun, mediaVersion]);

  const currentStepVideoClips = useMemo(() => {
    if (!currentStep) return [];
    const clips: { meta: UploadedFileMeta; url: string }[] = [];
    for (const f of currentStep.fields) {
      if (f.type === 'video_multi') {
        for (const fl of draftValues[f.id]?.files ?? []) {
          const url = sessionMediaUrlsRef.current[fl.id];
          if (url) clips.push({ meta: fl, url });
        }
      }
    }
    return clips;
  }, [currentStep, draftValues, mediaVersion]);

  const handleQuickCombineVideoAndAudio = async () => {
    if (currentStepVideoClips.length === 0) {
      showToast('Upload at least 1 video clip first.', 'error');
      return;
    }
    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      showToast('Browser does not support MediaRecorder.', 'error');
      return;
    }

    setIsCombiningVideo(true);
    setCombinedVideoUrl(null);
    setCombineProgress('Initializing browser combiner...');

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const tracks: MediaStreamTrack[] = [...canvas.captureStream(30).getVideoTracks()];
      let audioEl: HTMLAudioElement | null = null;
      let audioCtx: AudioContext | null = null;

      if (sessionVoiceoverFile) {
        audioEl = document.createElement('audio');
        audioEl.src = sessionVoiceoverFile.url;
        audioEl.crossOrigin = 'anonymous';
        audioCtx = new window.AudioContext();
        const source = audioCtx.createMediaElementSource(audioEl);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        source.connect(audioCtx.destination);
        tracks.push(...dest.stream.getAudioTracks());
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';
      const recorder = new MediaRecorder(new MediaStream(tracks), { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      });

      recorder.start(250);
      if (audioEl) await audioEl.play().catch(() => undefined);

      for (let i = 0; i < currentStepVideoClips.length; i++) {
        const clip = currentStepVideoClips[i];
        setCombineProgress(`Merging clip ${i + 1}/${currentStepVideoClips.length}...`);
        await new Promise<void>((resolve) => {
          const vid = document.createElement('video');
          vid.src = clip.url;
          vid.muted = true;
          vid.playsInline = true;
          let rafId = 0;
          const draw = () => {
            if (!vid.paused && !vid.ended) {
              ctx.fillStyle = '#000';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
              rafId = requestAnimationFrame(draw);
            }
          };
          vid.onended = () => {
            cancelAnimationFrame(rafId);
            resolve();
          };
          vid.onerror = () => {
            cancelAnimationFrame(rafId);
            resolve();
          };
          vid.onloadeddata = () => {
            vid
              .play()
              .then(() => draw())
              .catch(() => resolve());
          };
        });
      }

      if (audioEl) audioEl.pause();
      if (audioCtx) await audioCtx.close().catch(() => undefined);

      recorder.stop();
      const blob = await donePromise;
      setCombinedVideoUrl(URL.createObjectURL(blob));
      setCombineProgress('Combined draft ready (.webm)!');
      showToast('Draft video combined locally!', 'success');
    } catch {
      setCombineProgress('');
      showToast('Browser combine skipped — use Window 7 editing software.', 'error');
    } finally {
      setIsCombiningVideo(false);
    }
  };

  const handleCompleteCurrentStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRun || !currentStep) return;

    for (const field of currentStep.fields) {
      const val = draftValues[field.id];
      const text = val?.text?.trim() ?? '';
      const files = val?.files ?? [];

      if (field.type === 'text_char' || field.type === 'textarea_char') {
        if (field.required && !text) {
          setStepFormError(`Required field "${field.label}" cannot be empty.`);
          return;
        }
        if (field.maxLimit && text.length > field.maxLimit) {
          setStepFormError(`"${field.label}" exceeds ${field.maxLimit} characters.`);
          return;
        }
      } else if (field.type === 'script_words') {
        if (field.required && !text) {
          setStepFormError(`Required field "${field.label}" cannot be empty.`);
          return;
        }
        const words = countWords(text);
        if (field.maxLimit && words > field.maxLimit) {
          setStepFormError(`"${field.label}" exceeds ${field.maxLimit} words.`);
          return;
        }
      } else if (field.type === 'url_or_text') {
        if (field.required && !text) {
          setStepFormError(`Required field "${field.label}" cannot be empty.`);
          return;
        }
      } else if (field.required && files.length === 0) {
        setStepFormError(`Required upload "${field.label}" is missing.`);
        return;
      }
    }

    const nowIso = new Date().toISOString();
    const updatedSteps = activeRun.steps.map((st, idx) =>
      idx === activeRun.currentStepIndex
        ? { ...st, completed: true, completedAt: nowIso, values: { ...draftValues } }
        : st
    );

    let nextRunTitle = activeRun.title;
    if (activeRun.currentStepIndex === 0) {
      const firstText = currentStep.fields.find((f) => f.type === 'text_char');
      const entered = firstText ? draftValues[firstText.id]?.text?.trim() : '';
      if (entered) nextRunTitle = entered;
    }

    const nextIncompleteIndex = updatedSteps.findIndex((s) => !s.completed);
    const isDone = nextIncompleteIndex === -1;

    const updatedRun: TaskRun = {
      ...activeRun,
      title: nextRunTitle,
      steps: updatedSteps,
      currentStepIndex: isDone ? activeRun.currentStepIndex : nextIncompleteIndex,
      status: isDone ? 'completed' : 'in_progress',
      isPaused: isDone ? true : activeRun.isPaused,
      finishedAt: isDone ? nowIso : undefined,
    };

    setData((prev) => ({
      ...prev,
      runs: prev.runs.map((r) => (r.id === activeRun.id ? updatedRun : r)),
    }));
    setStepFormError(null);

    if (isDone) {
      const score = calculateRunFocusScore(updatedRun) ?? 100;
      setCompletedCelebration({ run: updatedRun, focusScore: score });
      showToast(`Task "${updatedRun.title}" submitted! Focus Score: ${score}%.`, 'success');
    } else {
      setStepCelebration(`Saved: ${currentStep.title}`);
      setTimeout(() => setStepCelebration(null), 1900);
      showToast(`Saved Window ${activeRun.currentStepIndex + 1} -> Window ${nextIncompleteIndex + 1}.`, 'success');
    }
  };

  const handleJumpToStep = (idx: number) => {
    if (!activeRun || activeRun.status !== 'in_progress') return;
    setData((prev) => ({
      ...prev,
      runs: prev.runs.map((r) => (r.id === activeRun.id ? { ...r, currentStepIndex: idx } : r)),
    }));
  };

  const handleConfirmLeaveTask = () => {
    if (!leaveTargetRunId) return;
    const reason = leaveReasonInput.trim() || 'Stopped midway';
    setData((prev) => ({
      ...prev,
      runs: prev.runs.map((r) =>
        r.id === leaveTargetRunId
          ? { ...r, status: 'left', isPaused: true, finishedAt: new Date().toISOString(), leftReason: reason }
          : r
      ),
    }));
    setLeaveTargetRunId(null);
    setLeaveReasonInput('');
    showToast('Task marked as Left (view in ZR05).', 'info');
  };

  const handleDeleteRun = (runId: string) => {
    setData((prev) => {
      const remaining = prev.runs.filter((r) => r.id !== runId);
      const nextActive =
        prev.activeRunId === runId
          ? remaining.find((r) => r.status === 'in_progress')?.id ?? null
          : prev.activeRunId;
      return { ...prev, runs: remaining, activeRunId: nextActive };
    });
    if (viewingVaultRunId === runId) setViewingVaultRunId(null);
    showToast('Task run removed.', 'info');
  };

  const handleOpenEditMilestone = (run: TaskRun) => {
    setEditMilestoneRunId(run.id);
    setEditMilestoneHours(Math.floor(run.milestoneMinutes / 60));
    setEditMilestoneMins(run.milestoneMinutes % 60);
  };

  const handleSaveEditedMilestone = () => {
    if (!editMilestoneRunId) return;
    const total = Math.max(5, editMilestoneHours * 60 + editMilestoneMins);
    setData((prev) => ({
      ...prev,
      runs: prev.runs.map((r) =>
        r.id === editMilestoneRunId ? { ...r, milestoneMinutes: total } : r
      ),
    }));
    setEditMilestoneRunId(null);
    showToast(`Milestone updated to ${total}m.`, 'success');
  };

  // ============================================================================
  // BLUEPRINT BUILDER ACTIONS
  // ============================================================================

  const handleCreateBlueprint = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newBpName.trim();
    if (!name) return;
    const newBp: SopBlueprint = {
      id: uid('bp'),
      name,
      description: newBpDesc.trim() || 'Custom step-by-step SOP Blueprint process.',
      accent: newBpAccent,
      steps: [
        makeStandardStep(uid('st'), 'Window 1: Initial Research & Setup', 15, [
          'Review objective and gather required links/tools',
          'Fill required fields and click SAVE and Next',
        ]),
      ],
    };
    setData((prev) => ({ ...prev, blueprints: [...prev.blueprints, newBp] }));
    setSelectedBlueprintId(newBp.id);
    setNewBpName('');
    setNewBpDesc('');
    setShowNewBlueprintForm(false);
    showToast(`New Blueprint "${name}" created!`, 'success');
  };

  const handleCloneBlueprint = (bp: SopBlueprint) => {
    const cloned: SopBlueprint = {
      ...bp,
      id: uid('bp'),
      name: `${bp.name} (Copy)`,
      steps: bp.steps.map((s) => ({
        ...s,
        id: uid('st'),
        tools: s.tools.map((t) => ({ ...t, id: uid('tool') })),
        fields: s.fields.map((f) => ({ ...f, id: uid('fld') })),
      })),
    };
    setData((prev) => ({ ...prev, blueprints: [...prev.blueprints, cloned] }));
    setSelectedBlueprintId(cloned.id);
    showToast(`Cloned "${bp.name}".`, 'success');
  };

  const handleDeleteBlueprint = (bpId: string) => {
    if (data.blueprints.length <= 1) {
      showToast('Keep at least one SOP Blueprint.', 'error');
      return;
    }
    setData((prev) => {
      const next = prev.blueprints.filter((b) => b.id !== bpId);
      if (selectedBlueprintId === bpId && next[0]) setSelectedBlueprintId(next[0].id);
      return { ...prev, blueprints: next };
    });
    showToast('Blueprint deleted.', 'info');
  };

  const handleOpenAddStep = () => {
    setEditingStepId(null);
    const nextNum = (selectedBlueprint?.steps.length ?? 0) + 1;
    setStepDraftTitle(`Window ${nextNum}: New Step`);
    setStepDraftMinutes(15);
    setStepDraftWorkPoints('Complete primary work point for this step');
    setStepDraftSubmitLabel('SAVE and Next');
    setStepDraftTools([]);
    setStepDraftFields([
      {
        id: uid('fld'),
        label: 'Work Heading / Output',
        type: 'text_char',
        required: true,
        maxLimit: 150,
        placeholder: 'Enter step heading or output...',
      },
    ]);
    setShowStepEditor(true);
  };

  const handleOpenEditStep = (step: BlueprintStep) => {
    setEditingStepId(step.id);
    setStepDraftTitle(step.title);
    setStepDraftMinutes(step.estimatedMinutes);
    setStepDraftWorkPoints(step.workPoints.join('\n'));
    setStepDraftSubmitLabel(step.submitLabel || 'SAVE and Next');
    setStepDraftTools(step.tools.map((t) => ({ ...t })));
    setStepDraftFields(step.fields.map((f) => ({ ...f })));
    setShowStepEditor(true);
  };

  const handleAddToolToDraft = () => {
    const name = customToolName.trim();
    const url = customToolUrl.trim();
    if (!name || !url) {
      showToast('Enter both Tool Name and URL.', 'error');
      return;
    }
    const cleanUrl = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    setStepDraftTools((prev) => [...prev, { id: uid('tool'), name, url: cleanUrl }]);
    setCustomToolName('');
    setCustomToolUrl('');
  };

  const handleQuickInsertTool = (name: string, url: string) => {
    if (stepDraftTools.some((t) => t.name === name)) return;
    setStepDraftTools((prev) => [...prev, { id: uid('tool'), name, url }]);
  };

  const handleAddFieldToDraft = () => {
    const label = newFieldLabel.trim();
    if (!label) {
      showToast('Enter Field Label first.', 'error');
      return;
    }
    const usesLimit =
      newFieldType === 'text_char' ||
      newFieldType === 'textarea_char' ||
      newFieldType === 'script_words' ||
      newFieldType === 'video_multi';

    setStepDraftFields((prev) => [
      ...prev,
      {
        id: uid('fld'),
        label,
        type: newFieldType,
        required: newFieldRequired,
        maxLimit: usesLimit ? Math.max(1, Number(newFieldLimit) || 150) : undefined,
        placeholder: newFieldPlaceholder.trim() || `Enter ${label}...`,
      },
    ]);
    setNewFieldLabel('');
    setNewFieldPlaceholder('');
  };

  const handleSaveStepToBlueprint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBlueprint) return;
    const cleanTitle = stepDraftTitle.trim();
    if (!cleanTitle || stepDraftFields.length === 0) {
      showToast('Step Title and at least 1 Field are required.', 'error');
      return;
    }

    const parsedPoints = stepDraftWorkPoints
      .split('\n')
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const stepObj: BlueprintStep = {
      id: editingStepId ?? uid('st'),
      title: cleanTitle,
      estimatedMinutes: Math.max(1, Number(stepDraftMinutes) || 10),
      workPoints: parsedPoints.length > 0 ? parsedPoints : ['Complete this procedure step'],
      tools: stepDraftTools,
      fields: stepDraftFields,
      submitLabel: stepDraftSubmitLabel.trim() || 'SAVE and Next',
    };

    setData((prev) => ({
      ...prev,
      blueprints: prev.blueprints.map((bp) => {
        if (bp.id !== selectedBlueprint.id) return bp;
        return editingStepId
          ? { ...bp, steps: bp.steps.map((s) => (s.id === editingStepId ? stepObj : s)) }
          : { ...bp, steps: [...bp.steps, stepObj] };
      }),
    }));

    setShowStepEditor(false);
    setEditingStepId(null);
    showToast(editingStepId ? 'Window updated.' : 'New Window added.', 'success');
  };

  const handleMoveBlueprintStep = (index: number, dir: -1 | 1) => {
    if (!selectedBlueprint) return;
    const target = index + dir;
    if (target < 0 || target >= selectedBlueprint.steps.length) return;
    setData((prev) => ({
      ...prev,
      blueprints: prev.blueprints.map((bp) => {
        if (bp.id !== selectedBlueprint.id) return bp;
        const copy = [...bp.steps];
        const tmp = copy[index];
        copy[index] = copy[target];
        copy[target] = tmp;
        return { ...bp, steps: copy };
      }),
    }));
  };

  const handleDeleteBlueprintStep = (stepId: string) => {
    if (!selectedBlueprint) return;
    setData((prev) => ({
      ...prev,
      blueprints: prev.blueprints.map((bp) =>
        bp.id === selectedBlueprint.id
          ? { ...bp, steps: bp.steps.filter((s) => s.id !== stepId) }
          : bp
      ),
    }));
    showToast('Window removed.', 'info');
  };

  // ============================================================================
  // EXPORTS & BACKUP
  // ============================================================================

  const handleExportFullVaultExcel = () => {
    if (filteredVaultRuns.length === 0) {
      showToast('No task records to export yet.', 'error');
      return;
    }
    const rows = filteredVaultRuns.map((run) => {
      const obj: Record<string, string> = {
        'Task Category': run.categoryName,
        Status: run.status.toUpperCase(),
        Date: formatShortDate(run.createdAt),
        Title: extractRunVaultTitle(run),
        Description: extractRunVaultDescription(run),
        'Time Spent': formatReadableDuration(run.elapsedSeconds),
        'Focus Score': `${calculateRunFocusScore(run) ?? '--'}%`,
      };
      for (let i = 0; i < maxVaultSteps; i++) {
        const st = run.steps[i];
        obj[`Step ${i + 1}`] = st ? summarizeStepOutput(st) : '';
      }
      return obj;
    });
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'FOCUS Work Vault');
    XLSX.writeFile(workbook, `focus-work-vault-${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('Excel report (.xlsx) downloaded!', 'success');
  };

  const handleExportFullVaultCSV = () => {
    if (filteredVaultRuns.length === 0) {
      showToast('No task records to export yet.', 'error');
      return;
    }
    const headers = [
      'Task Category',
      'Status',
      'Date',
      'Title',
      'Description',
      ...Array.from({ length: maxVaultSteps }, (_, i) => `Step ${i + 1}`),
      'Time Spent',
      'Focus Score',
    ];
    const rows = filteredVaultRuns.map((run) => [
      run.categoryName,
      run.status.toUpperCase(),
      formatShortDate(run.createdAt),
      extractRunVaultTitle(run),
      extractRunVaultDescription(run),
      ...Array.from({ length: maxVaultSteps }, (_, i) =>
        run.steps[i] ? summarizeStepOutput(run.steps[i]) : ''
      ),
      formatReadableDuration(run.elapsedSeconds),
      `${calculateRunFocusScore(run) ?? '--'}%`,
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focus-work-vault-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV report downloaded!', 'success');
  };

  const handleExportSingleRunTxt = (run: TaskRun) => {
    const lines: string[] = [
      `====================================================`,
      `FOCUS — SOP TASK CONTENT REPORT`,
      `====================================================`,
      `Category: ${run.categoryName}`,
      `Title: ${extractRunVaultTitle(run)}`,
      `Status: ${run.status.toUpperCase()}`,
      `Date: ${formatShortDate(run.createdAt)}`,
      `Time Spent: ${formatReadableDuration(run.elapsedSeconds)} (Milestone: ${run.milestoneMinutes}m)`,
      `Focus Score: ${calculateRunFocusScore(run) ?? '--'}%`,
      ``,
    ];
    run.steps.forEach((st, idx) => {
      lines.push(`----------------------------------------------------`);
      lines.push(`STEP ${idx + 1}: ${st.title} [${st.completed ? 'COMPLETED' : 'PENDING'}]`);
      lines.push(`----------------------------------------------------`);
      st.fields.forEach((f) => {
        const val = st.values[f.id];
        if (val?.text) lines.push(`${f.label}:\n${val.text}\n`);
        if (val?.files && val.files.length > 0) {
          lines.push(`${f.label} Files: ${val.files.map((fl) => fl.name).join(', ')}\n`);
        }
      });
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${run.title.replace(/[^a-z0-9]/gi, '_').slice(0, 40)}_content.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Task content exported (.txt).', 'success');
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    showToast(`Copied "${label}"!`, 'success');
  };

  const handleBackupJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Full JSON Backup downloaded.', 'success');
  };

  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppData>;
        if (!Array.isArray(parsed.blueprints)) {
          showToast('Invalid backup file.', 'error');
          return;
        }
        const restored: AppData = {
          blueprints: parsed.blueprints.length > 0 ? parsed.blueprints : DEFAULT_BLUEPRINTS,
          runs: Array.isArray(parsed.runs) ? parsed.runs : [],
          activeRunId: typeof parsed.activeRunId === 'string' ? parsed.activeRunId : null,
        };
        setData(restored);
        if (restored.blueprints[0]) setSelectedBlueprintId(restored.blueprints[0].id);
        showToast('JSON Backup restored!', 'success');
      } catch {
        showToast('Could not parse backup file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ============================================================================
  // MASTER SAP T-CODE ROUTER (EVERY SMALL FORM & REPORT DIRECTLY ACCESSIBLE)
  // ============================================================================

  const executeTCode = (rawCode: string) => {
    const cmd = rawCode.trim().toUpperCase();
    const clean = cmd.startsWith('/N') && cmd !== '/NEX' ? cmd.slice(2) : cmd;
    setTCodeInput(cmd || 'SMEN');

    switch (clean) {
      case 'SMEN':
      case 'HOME':
        setActiveScreen('home');
        showToast('Transaction SMEN — FOCUS Easy Access Home.', 'success');
        break;
      case 'ZF01':
      case 'NEW':
        openCreateRunModal();
        showToast('Transaction ZF01 — New Task & Milestone Form.', 'info');
        break;
      case 'ZF02':
      case 'ZSOP_FOCUS':
      case 'FOCUS':
        setActiveScreen('focus');
        showToast('Transaction ZF02 — Active Focus Studio.', 'success');
        break;
      case 'ZF03':
      case 'VIDEO':
        openCreateRunModal('bp-youtube-video-sop');
        showToast('Transaction ZF03 — Launch YouTube Video SOP.', 'info');
        break;
      case 'ZF04':
        setActiveScreen('reports');
        setReportFilter('pending');
        showToast('Transaction ZF04 — Pending Task Queue.', 'info');
        break;
      case 'ZF05':
        setActiveScreen('reports');
        setReportFilter('left');
        showToast('Transaction ZF05 — Resume Left Tasks.', 'info');
        break;
      case 'ZB01':
      case 'ZSOP_BUILDER':
      case 'SPRO':
        setActiveScreen('builder');
        setShowNewBlueprintForm(false);
        setShowStepEditor(false);
        showToast('Transaction ZB01 — SOP Blueprint Developer Studio.', 'success');
        break;
      case 'ZB02':
        setActiveScreen('builder');
        setShowNewBlueprintForm(true);
        setShowStepEditor(false);
        showToast('Transaction ZB02 — Create New Custom Blueprint Form.', 'info');
        break;
      case 'ZB03':
        setActiveScreen('builder');
        setSelectedBlueprintId('bp-youtube-video-sop');
        setShowNewBlueprintForm(false);
        setShowStepEditor(false);
        showToast('Transaction ZB03 — Editing YouTube Video SOP Blueprint.', 'success');
        break;
      case 'ZB04':
        setActiveScreen('builder');
        handleOpenAddStep();
        showToast('Transaction ZB04 — Add New Window / Step Form.', 'info');
        break;
      case 'ZR01':
      case 'ZSOP_REPORT':
        setActiveScreen('reports');
        setReportFilter('all');
        showToast('Transaction ZR01 — All Tasks & Focus Analytics.', 'success');
        break;
      case 'ZR02':
        setActiveScreen('reports');
        setReportFilter('pending');
        showToast('Transaction ZR02 — Pending Tasks Report.', 'success');
        break;
      case 'ZR03':
        setActiveScreen('reports');
        setReportFilter('in_progress');
        showToast('Transaction ZR03 — In Progress Tasks Report.', 'success');
        break;
      case 'ZR04':
        setActiveScreen('reports');
        setReportFilter('completed');
        showToast('Transaction ZR04 — Completed Tasks Report.', 'success');
        break;
      case 'ZR05':
        setActiveScreen('reports');
        setReportFilter('left');
        showToast('Transaction ZR05 — Left / Abandoned Tasks Report.', 'success');
        break;
      case 'ZV01':
      case 'SE16_VAULT':
      case 'VAULT':
        setActiveScreen('vault');
        showToast('Transaction ZV01 — Work Vault Matrix.', 'success');
        break;
      case 'ZV02':
        handleExportFullVaultExcel();
        break;
      case 'ZV03':
        handleExportFullVaultCSV();
        break;
      case 'ZSYS1':
        if (supabaseUser) {
          syncWorkspaceToCloud(supabaseUser.id, data);
          showToast('Transaction ZSYS1 — Syncing workspace to Supabase Cloud...', 'info');
        } else {
          showToast('Currently in Local Offline Mode. Logon to sync cloud.', 'info');
        }
        break;
      case 'ZSYS2':
        handleBackupJson();
        break;
      case 'ZSYS3':
        restoreInputRef.current?.click();
        break;
      case '/NEX':
      case 'LOGOFF':
        handleSapLogoff();
        break;
      default:
        showToast(`Transaction "${cmd}" not found. Check Left Sidebar Tree for valid T-Codes.`, 'error');
    }
  };

  // Filtered Sidebar Tree for quick search
  const filteredSidebarGroups = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return SIDEBAR_TREE;
    return SIDEBAR_TREE.map((g) => ({
      ...g,
      items: g.items.filter(
        (it) =>
          it.tcode.toLowerCase().includes(q) ||
          it.label.toLowerCase().includes(q) ||
          it.description.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [sidebarSearch]);

  const allTCodes = useMemo(
    () => SIDEBAR_TREE.flatMap((g) => g.items),
    []
  );

  // ============================================================================
  // SHARED SAP SIGNATURE STYLES
  // ============================================================================
  const sapGlobalCss = `
    .sap-titlebar {
      background: linear-gradient(180deg, #E3EEF8 0%, #C7DBEE 52%, #B4CCE3 100%);
      border-bottom: 1px solid #8DA6C0;
    }
    .sap-toolbar {
      background: linear-gradient(180deg, #F5F9FC 0%, #E1ECF6 100%);
      border-bottom: 1px solid #9CB2C9;
    }
    .sap-panel-header {
      background: linear-gradient(180deg, #DAE7F4 0%, #C2D6EA 100%);
      border-bottom: 1px solid #8FA7C0;
    }
    .sap-btn {
      background: linear-gradient(180deg, #FAFCFE 0%, #DCE8F4 100%);
      border: 1px solid #86A0BA;
      color: #111827;
    }
    .sap-btn:hover {
      background: linear-gradient(180deg, #FFFCE0 0%, #F8E58C 100%);
      border-color: #B8982E;
    }
    .sap-btn-primary {
      background: linear-gradient(180deg, #EBF5FE 0%, #A9CBEB 100%);
      border: 1px solid #5380AE;
      color: #0B2E52;
    }
    .sap-btn-primary:hover {
      background: linear-gradient(180deg, #FFF7B2 0%, #F5DA6B 100%);
      border-color: #B08D1E;
      color: #111827;
    }
    .sap-btn-green {
      background: linear-gradient(180deg, #E6F6EB 0%, #A7DBB7 100%);
      border: 1px solid #458A59;
      color: #104B22;
    }
    .sap-btn-green:hover {
      background: linear-gradient(180deg, #D2F1DC 0%, #8FD0A3 100%);
    }
    .sap-table-head {
      background: linear-gradient(180deg, #E5EFF8 0%, #C7D9EB 100%);
    }
    @keyframes shimmerMove {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(200%); }
    }
    @keyframes fadeUpIn {
      0% { opacity: 0; transform: translateY(8px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes popScale {
      0% { opacity: 0; transform: scale(0.9); }
      75% { opacity: 1; transform: scale(1.02); }
      100% { opacity: 1; transform: scale(1); }
    }
    @keyframes pulseRing {
      0% { transform: scale(0.88); opacity: 0.85; }
      100% { transform: scale(1.55); opacity: 0; }
    }
    @keyframes confettiFall {
      0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
      100% { transform: translateY(105vh) rotate(540deg); opacity: 0.2; }
    }
    .animate-shimmer { animation: shimmerMove 2.2s linear infinite; }
    .animate-fade-up { animation: fadeUpIn 0.24s ease-out forwards; }
    .animate-pop { animation: popScale 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-pulse-ring { animation: pulseRing 1.3s ease-out infinite; }
  `;

  // ============================================================================
  // VIEW A: AUTH CHECK LOADING SCREEN
  // ============================================================================
  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#DCE8F4] text-[#111827] font-sans">
        <style>{sapGlobalCss}</style>
        <div className="w-full max-w-sm border border-[#7E9AB7] bg-[#EFF5FB] shadow-xl">
          <div className="sap-titlebar px-4 py-2 font-bold italic text-sm">
            FOCUS — SAP GUI Initializing
          </div>
          <div className="p-6 text-center space-y-3">
            <Zap className="mx-auto h-9 w-9 text-[#1C5FA6] animate-pulse" />
            <p className="text-xs font-bold text-[#1F344A]">
              Connecting to FOCUS Workspace & Cloud Session...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW B: AUTHENTIC SAP GUI LOGON SCREEN (SUPABASE AUTH)
  // ============================================================================
  if (!supabaseUser && !offlineMode) {
    const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
    return (
      <div className="min-h-screen flex flex-col bg-[#D8E6F3] text-[#111827] font-sans">
        <style>{sapGlobalCss}</style>

        {/* Top SAP Logon System Header */}
        <div className="sap-titlebar px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center border border-[#5380AE] bg-white">
              <Zap className="h-4 w-4 text-[#1C5FA6]" />
            </div>
            <span className="text-base font-bold italic text-[#0D1B2A]">
              FOCUS — SAP Logon 800
            </span>
          </div>
          <span className="text-xs font-semibold text-[#2E4A66]">
            {supabaseConfigured ? 'Cloud Server: Supabase Online' : 'Local Server Mode'}
          </span>
        </div>

        {/* Classic SAP Logon Centered Window */}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="animate-pop w-full max-w-2xl border border-[#7490AC] bg-[#EDF4FA] shadow-2xl">
            <div className="sap-panel-header px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[#1C5FA6]" />
                {authMode === 'login' ? 'System Logon — FOCUS' : 'Create New User Account — FOCUS'}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-2.5 py-0.5 text-[11px] font-bold border cursor-pointer ${
                    authMode === 'login'
                      ? 'border-[#B8982E] bg-[#FFF5B8] text-[#111827]'
                      : 'sap-btn'
                  }`}
                >
                  Logon
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className={`px-2.5 py-0.5 text-[11px] font-bold border cursor-pointer ${
                    authMode === 'signup'
                      ? 'border-[#B8982E] bg-[#FFF5B8] text-[#111827]'
                      : 'sap-btn'
                  }`}
                >
                  New User
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 bg-[#F5F9FD]">
              {/* Left Column: Authentic SAP Logon Fields */}
              <form
                onSubmit={handleSapLogonSubmit}
                className="md:col-span-7 p-5 space-y-3 border-b md:border-b-0 md:border-r border-[#B6C8DA]"
              >
                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-4 text-xs font-bold text-[#1F344A]">Client</label>
                  <input
                    type="text"
                    value={sapClientCode}
                    onChange={(e) => setSapClientCode(e.target.value)}
                    maxLength={3}
                    className="col-span-4 border border-[#829CB6] bg-white px-2 py-1 text-xs font-mono font-bold outline-none"
                  />
                  <span className="col-span-4 text-[10px] text-[#526B84]">PRD / FOCUS</span>
                </div>

                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-4 text-xs font-bold text-[#1F344A] flex items-center gap-1">
                    <User className="h-3 w-3 text-[#1C5FA6]" /> User (Email)
                  </label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="col-span-8 border border-[#829CB6] bg-[#FFF8C4] px-2.5 py-1.5 text-xs font-semibold text-[#111827] outline-none focus:border-[#B8982E] focus:bg-[#FFF3A1]"
                  />
                </div>

                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-4 text-xs font-bold text-[#1F344A] flex items-center gap-1">
                    <Lock className="h-3 w-3 text-[#1C5FA6]" /> Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="col-span-8 border border-[#829CB6] bg-[#FFF8C4] px-2.5 py-1.5 text-xs font-semibold text-[#111827] outline-none focus:border-[#B8982E] focus:bg-[#FFF3A1]"
                  />
                </div>

                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-4 text-xs font-bold text-[#1F344A]">
                    Logon Language
                  </label>
                  <select
                    value={sapLanguage}
                    onChange={(e) => setSapLanguage(e.target.value)}
                    className="col-span-4 border border-[#829CB6] bg-white px-2 py-1 text-xs font-bold outline-none"
                  >
                    <option value="EN">EN</option>
                    <option value="HI">HI</option>
                  </select>
                </div>

                {authError && (
                  <div className="border border-[#C87878] bg-[#FCE4E4] px-3 py-2 text-xs font-semibold text-[#8F1D1D] flex items-start gap-1.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                {authNotice && (
                  <div className="border border-[#6DA87E] bg-[#E1F3E6] px-3 py-2 text-xs font-semibold text-[#17632E]">
                    {authNotice}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="sap-btn-green flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    {authBusy
                      ? 'Connecting...'
                      : authMode === 'login'
                      ? 'Logon to FOCUS'
                      : 'Register & Logon'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOfflineMode(true);
                      setSyncState('offline');
                      showToast('Entered FOCUS in Local Offline Mode (no cloud sync).', 'info');
                    }}
                    className="sap-btn px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Offline Mode
                  </button>
                </div>
              </form>

              {/* Right Column: SAP System Information Box */}
              <div className="md:col-span-5 p-5 bg-gradient-to-b from-[#E8F2FC] to-[#DCE8F4] flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex h-10 w-10 items-center justify-center border border-[#5380AE] bg-white shadow-xs">
                      <img src="/focus-logo.png" alt="FOCUS Logo" className="h-10 w-10 rounded-sm object-cover" />
                    </div>
                    <div>
                      <h1 className="text-xl font-extrabold italic text-[#0B2E52] leading-none">
                        FOCUS
                      </h1>
                      <p className="text-[11px] font-semibold text-[#3C556E]">
                        SOP Execution & Proof Vault
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-[11px] text-[#223B54] border-t border-[#B6C8DA] pt-3">
                    <p className="font-bold text-[#0B4A7D]">System Capabilities:</p>
                    <p>• 7-Window YouTube Video SOP Blueprint</p>
                    <p>• Custom SOP Blueprint Builder (ZB01)</p>
                    <p>• T-Code Navigation for Every Form & Report</p>
                    <p>• Real-Time Focus Score & Time Milestones</p>
                    <p>• Auto Cloud Sync via Supabase PostgreSQL</p>
                  </div>
                </div>

                <div className="mt-4 border border-[#9CB2C9] bg-white/80 p-2 text-[10px] text-[#435D78]">
                  <strong>First time?</strong> Click <strong>New User</strong> tab above to register
                  your email & password on Supabase, or click <strong>Offline Mode</strong> for
                  local testing.
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="border-t border-[#8FA7C0] bg-[#DCE8F4] px-4 py-1 text-[11px] text-[#2E4A66] flex justify-between">
          <span>SAP GUI Signature Logon — FOCUS System</span>
          <span>Client {sapClientCode} | {sapLanguage}</span>
        </footer>
      </div>
    );
  }

  // ============================================================================
  // VIEW C: MAIN FOCUS WORKSPACE (COMPACT HEADER + LEFT SAP EASY ACCESS SIDEBAR)
  // ============================================================================
  return (
    <div className="h-screen flex flex-col bg-[#E4EEF7] text-[#111827] selection:bg-[#9EE0F5] selection:text-[#000000] font-sans overflow-hidden">
      <style>{sapGlobalCss}</style>

      {/* TASK LAUNCH ANIMATION OVERLAY */}
      {launchingOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C324A]/45 backdrop-blur-[2px] p-4">
          <div className="animate-pop w-full max-w-md border border-[#6E8DAB] bg-[#EDF4FA] shadow-2xl">
            <div className="sap-titlebar px-4 py-1.5 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2E8B57] text-white">
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </span>
              <span className="font-bold italic text-sm">FOCUS — Launching Window 1...</span>
            </div>
            <div className="p-5 text-center bg-gradient-to-b from-[#FFFFFF] to-[#E4EEF7]">
              <div className="relative mx-auto mb-3 flex h-14 w-14 items-center justify-center">
                <div className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-[#2E8B57]" />
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#5B87B4] bg-[#FFF5B8]">
                  <Rocket className="h-6 w-6 text-[#0B4A7D]" />
                </div>
              </div>
              <h2 className="text-base font-bold text-[#111827]">{launchingOverlay.title}</h2>
              <p className="mt-1 text-xs text-[#3A526B]">
                {launchingOverlay.categoryName} • Target Milestone:{' '}
                <strong className="text-[#0B4A7D]">{launchingOverlay.milestoneMinutes} min</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STEP COMPLETION BANNER */}
      {stepCelebration && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-pop">
          <div className="flex items-center gap-2 border border-[#4D8F60] bg-[#E3F5E8] px-4 py-2 shadow-lg">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2A8A47] text-white">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </span>
            <span className="text-xs font-bold text-[#104B22]">
              {stepCelebration} — Moving to Next Window
            </span>
          </div>
        </div>
      )}

      {/* TASK COMPLETION CONFETTI + TROPHY MODAL */}
      {completedCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C324A]/50 backdrop-blur-[2px] p-4">
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            {CONFETTI_PIECES.map((piece, idx) => (
              <div
                key={idx}
                style={{
                  left: piece.left,
                  backgroundColor: piece.color,
                  animation: `confettiFall ${piece.duration} linear ${piece.delay} infinite`,
                  transform: `rotate(${piece.rotate})`,
                }}
                className="absolute -top-4 h-3 w-2 opacity-90"
              />
            ))}
          </div>
          <div className="animate-pop relative z-10 w-full max-w-md border border-[#728FAA] bg-[#EDF4FA] shadow-2xl">
            <div className="sap-titlebar px-4 py-2 flex items-center justify-between">
              <span className="font-bold italic text-sm">FOCUS — Task Completed!</span>
              <button
                onClick={() => setCompletedCelebration(null)}
                className="sap-btn p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="p-5 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border border-[#C9A438] bg-[#FFF5B8]">
                <Trophy className="h-8 w-8 text-[#A67100]" />
              </div>
              <h2 className="text-lg font-bold text-[#111827]">{completedCelebration.run.title}</h2>
              <p className="text-xs text-[#17632E] font-bold mt-0.5">
                All {completedCelebration.run.steps.length} Windows Completed & Synced!
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs">
                <div className="border border-[#9CB2C9] bg-white p-2.5">
                  <p className="text-[10px] font-bold text-[#4B637D]">TIME TAKEN</p>
                  <p className="text-base font-extrabold text-[#0B4A7D]">
                    {formatReadableDuration(completedCelebration.run.elapsedSeconds)}
                  </p>
                </div>
                <div className="border border-[#9CB2C9] bg-[#FFFCE0] p-2.5">
                  <p className="text-[10px] font-bold text-[#6E5300]">FOCUS SCORE</p>
                  <p className="text-base font-extrabold text-[#17632E]">
                    {completedCelebration.focusScore}%
                  </p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => {
                    const id = completedCelebration.run.id;
                    setCompletedCelebration(null);
                    setActiveScreen('vault');
                    setViewingVaultRunId(id);
                  }}
                  className="sap-btn-primary flex-1 py-1.5 text-xs font-bold cursor-pointer"
                >
                  View / Export Content
                </button>
                <button
                  onClick={() => {
                    setCompletedCelebration(null);
                    setActiveScreen('reports');
                  }}
                  className="sap-btn flex-1 py-1.5 text-xs font-bold cursor-pointer"
                >
                  Focus Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          COMPACT 2-ROW TOP HEADER (TABS SHIFTED INTO HEADING FOR MAX WORK SPACE)
      ==================================================================== */}
      <header className="shrink-0 z-30 shadow-xs">
        {/* ROW 1: Compact FOCUS Title + Main Tabs Right Inside Heading + Cloud & Logoff */}
        <div className="sap-titlebar px-2.5 py-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? 'Hide Left SAP Path Sidebar' : 'Show Left SAP Path Sidebar'}
              className="sap-btn p-1 cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-3.5 w-3.5 text-[#0B4A7D]" />
              ) : (
                <PanelLeftOpen className="h-3.5 w-3.5 text-[#0B4A7D]" />
              )}
            </button>
            <div
              onClick={() => executeTCode('SMEN')}
              className="flex items-center gap-1.5 cursor-pointer pr-2 border-r border-[#8FA7C0]"
            >
              <img src="/focus-logo.png" alt="FOCUS" className="h-6 w-6 rounded-sm object-cover border border-[#8FA7C0]" />
              <span className="text-sm sm:text-base font-extrabold italic tracking-tight text-[#0D1B2A]">
                FOCUS
              </span>
            </div>

            {/* Menu Tabs Integrated Directly in the Heading Bar */}
            <nav className="flex items-center gap-1 overflow-x-auto">
              {(
                [
                  { id: 'home', tcode: 'SMEN', label: 'Home', icon: Home },
                  { id: 'focus', tcode: 'ZF02', label: 'Focus Studio', icon: Target },
                  { id: 'builder', tcode: 'ZB01', label: 'Builder', icon: Wrench },
                  { id: 'reports', tcode: 'ZR01', label: 'Reports', icon: BarChart3 },
                  { id: 'vault', tcode: 'ZV01', label: 'Work Vault', icon: Database },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isAct = activeScreen === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => executeTCode(tab.tcode)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold border transition-all whitespace-nowrap cursor-pointer ${
                      isAct
                        ? 'border-[#B8982E] bg-[#FFF5B8] text-[#111827] shadow-xs'
                        : 'border-transparent hover:border-[#8FA7C0] hover:bg-white/60 text-[#1B344D]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#1C5FA6]" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Live Timer Pill + Cloud Sync Badge + Logoff */}
          <div className="flex items-center gap-1.5 text-[11px]">
            {activeRun && activeRun.status === 'in_progress' && (
              <button
                onClick={() => executeTCode('ZF02')}
                className="inline-flex items-center gap-1 border border-[#C9A438] bg-[#FFF5B8] px-2 py-0.5 font-mono font-bold text-[#111827] cursor-pointer"
              >
                <Timer className="h-3 w-3 text-[#8C5B00]" />
                {activeRunProgress.isOvertime ? '+' : ''}
                {formatTimer(Math.abs(activeRunProgress.remainingSec))}
              </button>
            )}

            <button
              onClick={() => executeTCode('ZSYS1')}
              title={
                supabaseUser
                  ? `Logged in as ${supabaseUser.email}. Click to Force Sync.`
                  : 'Offline Local Mode'
              }
              className={`inline-flex items-center gap-1 border px-2 py-0.5 font-bold cursor-pointer ${
                syncState === 'synced'
                  ? 'border-[#6DA87E] bg-[#E1F3E6] text-[#17632E]'
                  : syncState === 'syncing'
                  ? 'border-[#6A9FD1] bg-[#D6ECFA] text-[#0B4A7D]'
                  : syncState === 'error'
                  ? 'border-[#D99595] bg-[#FCE4E4] text-[#8F1D1D]'
                  : 'border-[#9CB2C9] bg-white text-[#475F78]'
              }`}
            >
              {syncState === 'offline' ? (
                <CloudOff className="h-3 w-3" />
              ) : syncState === 'syncing' ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : (
                <Cloud className="h-3 w-3" />
              )}
              <span className="hidden md:inline">
                {syncState === 'synced'
                  ? `Synced ${lastSyncedTime}`
                  : syncState === 'syncing'
                  ? 'Syncing...'
                  : syncState === 'error'
                  ? 'Sync Retry'
                  : 'Local'}
              </span>
            </button>

            <button
              onClick={handleSapLogoff}
              title="Logoff (/NEX)"
              className="sap-btn inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold text-[#8F1D1D] cursor-pointer"
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Logoff</span>
            </button>
          </div>
        </div>

        {/* ROW 2: Slim SAP Standard Toolbar with Green Check + T-Code Command Field */}
        <div className="sap-toolbar px-2.5 py-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeTCode(tCodeInput);
              }}
              className="flex items-center gap-1"
            >
              <button
                type="submit"
                title="Execute T-Code (Enter)"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#246E3C] bg-gradient-to-b from-[#66C47E] to-[#2B8A47] text-white hover:brightness-110 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </button>
              <input
                type="text"
                value={tCodeInput}
                onChange={(e) => setTCodeInput(e.target.value)}
                list="focus-tcode-list"
                placeholder="Enter T-Code..."
                className="h-6 w-32 sm:w-40 border border-[#7F9AB5] bg-white px-2 text-xs font-mono font-bold text-[#111827] outline-none focus:bg-[#FFF5B8] focus:border-[#B8982E]"
              />
              <datalist id="focus-tcode-list">
                {allTCodes.map((it) => (
                  <option key={it.tcode} value={it.tcode}>
                    {it.label}
                  </option>
                ))}
              </datalist>
            </form>

            <div className="h-4 w-px bg-[#9FB5CA] mx-0.5 hidden sm:block" />

            <button
              onClick={() => executeTCode('ZF03')}
              className="sap-btn-primary inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold cursor-pointer"
            >
              <Film className="h-3 w-3 text-[#8F1D1D]" />
              <span>Video SOP (ZF03)</span>
            </button>
            <button
              onClick={() => executeTCode('ZF01')}
              className="sap-btn-green inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold cursor-pointer"
            >
              <Plus className="h-3 w-3 stroke-[2.8]" />
              <span>New Task (ZF01)</span>
            </button>
            <button
              onClick={() => executeTCode('ZB02')}
              className="sap-btn hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold cursor-pointer"
            >
              <Wrench className="h-3 w-3 text-[#0B4A7D]" />
              <span>New Blueprint (ZB02)</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {activeScreen === 'focus' && (
              <button
                onClick={() => setStrictFocus((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold border cursor-pointer ${
                  strictFocus ? 'border-[#B8982E] bg-[#FFF5B8] text-[#111827]' : 'sap-btn'
                }`}
              >
                {strictFocus ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span>Strict Focus</span>
              </button>
            )}
            <button
              onClick={() => executeTCode('ZSYS2')}
              title="JSON Backup (ZSYS2)"
              className="sap-btn p-1 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#1C5FA6]" />
            </button>
            <button
              onClick={() => executeTCode('ZSYS3')}
              title="JSON Restore (ZSYS3)"
              className="sap-btn p-1 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#2A8A47]" />
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept=".json"
              onChange={handleRestoreJson}
              className="hidden"
            />
          </div>
        </div>
      </header>

      {/* ====================================================================
          BODY SPLIT: LEFT SAP EASY ACCESS SIDEBAR + RIGHT MAIN WORK WINDOW
      ==================================================================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT SAP EASY ACCESS PATH & T-CODE SIDEBAR */}
        {sidebarOpen && (
          <aside className="w-64 lg:w-72 shrink-0 border-r border-[#8FA7C0] bg-[#EFF5FB] flex flex-col overflow-hidden">
            <div className="sap-panel-header px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#111827]">
                SAP Easy Access — Paths & T-Codes
              </span>
            </div>

            {/* Sidebar Filter Box */}
            <div className="p-2 border-b border-[#B6C8DA] bg-[#E8F1F9]">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[#526B84]" />
                <input
                  type="text"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder="Find T-Code, form, or report..."
                  className="w-full border border-[#829CB6] bg-white pl-6 pr-2 py-1 text-[11px] outline-none focus:bg-[#FFFCE6]"
                />
              </div>
            </div>

            {/* Expandable SAP Tree Menu */}
            <div className="flex-1 overflow-y-auto p-1.5 space-y-1 bg-white">
              {filteredSidebarGroups.map((grp) => {
                const isOpen = sidebarSearch.trim().length > 0 || expandedGroups[grp.id];
                return (
                  <div key={grp.id} className="select-none">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))
                      }
                      className="w-full flex items-center gap-1.5 px-1.5 py-1 text-left text-xs font-bold text-[#111827] hover:bg-[#EBF5FE] cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 text-[#4A6887] shrink-0" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-[#4A6887] shrink-0" />
                      )}
                      {isOpen ? (
                        <FolderOpen className="h-3.5 w-3.5 text-[#C98A00] shrink-0" />
                      ) : (
                        <Folder className="h-3.5 w-3.5 text-[#C98A00] shrink-0" />
                      )}
                      <span className="truncate">{grp.title}</span>
                    </button>

                    {isOpen && (
                      <div className="ml-4 pl-2 border-l border-[#C3D4E4] space-y-0.5 my-0.5">
                        {grp.items.map((item) => {
                          const isCurrentCode =
                            tCodeInput.trim().toUpperCase() === item.tcode.toUpperCase();
                          return (
                            <button
                              key={item.tcode}
                              type="button"
                              onClick={() => executeTCode(item.tcode)}
                              title={item.description}
                              className={`w-full flex items-center justify-between gap-1.5 px-2 py-1 text-left text-[11px] transition-colors cursor-pointer ${
                                isCurrentCode
                                  ? 'bg-[#FFF5A8] border border-[#C9A438] font-bold text-[#111827]'
                                  : 'hover:bg-[#EBF5FE] text-[#1F344A]'
                              }`}
                            >
                              <span className="truncate">{item.label}</span>
                              <span className="shrink-0 font-mono text-[10px] font-bold text-[#0B4A7D] bg-[#E8F1F9] border border-[#B6C8DA] px-1">
                                {item.tcode}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Logged-in User Footer inside Sidebar */}
            <div className="border-t border-[#9CB2C9] bg-[#E8F1F9] px-2.5 py-1.5 text-[10px] text-[#2E4A66]">
              <div className="font-bold truncate">
                User: {supabaseUser?.email ?? 'Local Offline User'}
              </div>
              <div>
                Client: {sapClientCode} | Lang: {sapLanguage}
              </div>
            </div>
          </aside>
        )}

        {/* RIGHT SCROLLABLE WORK AREA (MAXIMUM HEIGHT AVAILABLE) */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 pb-10">
          {/* ==============================================================
              SCREEN 1: FOCUS EASY ACCESS HOME (T-CODE: SMEN)
          ============================================================== */}
          {activeScreen === 'home' && (
            <div className="animate-fade-up space-y-4 max-w-6xl mx-auto">
              {/* Welcome & Quick KPI Strip */}
              <div className="border border-[#8FA7C0] bg-white">
                <div className="sap-panel-header px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111827]">
                    FOCUS Easy Access — Command Center (T-Code: SMEN)
                  </span>
                  <span className="text-[11px] font-semibold text-[#1B4978]">
                    Click any Path on Left Sidebar or type T-Code above
                  </span>
                </div>
                <div className="p-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <button
                    onClick={() => executeTCode('ZR01')}
                    className="border border-[#9CB2C9] bg-[#FAFDFE] hover:bg-[#FFF9CC] p-3 text-left cursor-pointer"
                  >
                    <p className="text-[10px] font-bold uppercase text-[#4B637D]">Focus Score</p>
                    <p className="mt-1 text-xl font-extrabold text-[#17632E]">
                      {reportStats.hasStartedTasks ? `${reportStats.avgFocusScore}%` : '--'}
                    </p>
                    <p className="text-[10px] text-[#0B4A7D] font-mono">T-Code: ZR01</p>
                  </button>
                  <button
                    onClick={() => executeTCode('ZR03')}
                    className="border border-[#9CB2C9] bg-[#FAFDFE] hover:bg-[#FFF9CC] p-3 text-left cursor-pointer"
                  >
                    <p className="text-[10px] font-bold uppercase text-[#4B637D]">In Progress</p>
                    <p className="mt-1 text-xl font-extrabold text-[#0B4A7D]">
                      {reportStats.inProgress.length}
                    </p>
                    <p className="text-[10px] text-[#0B4A7D] font-mono">T-Code: ZR03</p>
                  </button>
                  <button
                    onClick={() => executeTCode('ZF04')}
                    className="border border-[#9CB2C9] bg-[#FAFDFE] hover:bg-[#FFF9CC] p-3 text-left cursor-pointer"
                  >
                    <p className="text-[10px] font-bold uppercase text-[#4B637D]">Pending Queue</p>
                    <p className="mt-1 text-xl font-extrabold text-[#8C5B00]">
                      {reportStats.pending.length}
                    </p>
                    <p className="text-[10px] text-[#0B4A7D] font-mono">T-Code: ZF04</p>
                  </button>
                  <button
                    onClick={() => executeTCode('ZV01')}
                    className="border border-[#9CB2C9] bg-[#FAFDFE] hover:bg-[#FFF9CC] p-3 text-left cursor-pointer"
                  >
                    <p className="text-[10px] font-bold uppercase text-[#4B637D]">Completed / Vault</p>
                    <p className="mt-1 text-xl font-extrabold text-[#17632E]">
                      {reportStats.completed.length}
                    </p>
                    <p className="text-[10px] text-[#0B4A7D] font-mono">T-Code: ZV01</p>
                  </button>
                </div>
              </div>

              {/* Quick Launch Blueprints Table */}
              <div className="border border-[#8FA7C0] bg-[#ECF3FA]">
                <div className="sap-panel-header px-3 py-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#111827]">
                    Start Work — Configured SOP Blueprints
                  </span>
                  <button
                    onClick={() => executeTCode('ZB02')}
                    className="sap-btn px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                  >
                    + Create Custom Process (ZB02)
                  </button>
                </div>
                <div className="bg-white divide-y divide-[#DCE7F2]">
                  {data.blueprints.map((bp, idx) => (
                    <div
                      key={bp.id}
                      className={`px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[#FFF9CC] ${
                        idx === 0 ? 'bg-[#FFFCE8]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${ACCENT_STYLES[bp.accent].dot}`} />
                        <div>
                          <div className="font-bold text-[#111827]">{bp.name}</div>
                          <div className="text-[11px] text-[#4B637D]">
                            {bp.steps.length} Windows • ~
                            {bp.steps.reduce((a, s) => a + s.estimatedMinutes, 0)}m • {bp.description}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openCreateRunModal(bp.id)}
                          className="sap-btn-green inline-flex items-center gap-1 px-3 py-1 text-xs font-bold cursor-pointer"
                        >
                          <Play className="h-3 w-3" /> Start
                        </button>
                        <button
                          onClick={() => {
                            setSelectedBlueprintId(bp.id);
                            setActiveScreen('builder');
                            setTCodeInput('ZB01');
                          }}
                          className="sap-btn px-2.5 py-1 text-xs font-semibold cursor-pointer"
                        >
                          Configure
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Active / Pending Tasks Quick Resume */}
              {data.runs.length > 0 && (
                <div className="border border-[#8FA7C0] bg-[#ECF3FA]">
                  <div className="sap-panel-header px-3 py-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111827]">
                      Recent Tasks (Quick Resume)
                    </span>
                    <button
                      onClick={() => executeTCode('ZR01')}
                      className="sap-btn px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                    >
                      Open Full Report (ZR01)
                    </button>
                  </div>
                  <div className="bg-white divide-y divide-[#DCE7F2]">
                    {data.runs.slice(0, 5).map((run) => {
                      const done = run.steps.filter((s) => s.completed).length;
                      return (
                        <div
                          key={run.id}
                          className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[#FFF9CC]"
                        >
                          <div>
                            <span className="font-bold text-[#111827]">{run.title}</span>
                            <span className="ml-2 text-[11px] text-[#4B637D]">
                              ({run.categoryName} • {done}/{run.steps.length} steps •{' '}
                              {run.status.replace('_', ' ').toUpperCase()})
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            {run.status === 'completed' ? (
                              <button
                                onClick={() => {
                                  setActiveScreen('vault');
                                  setViewingVaultRunId(run.id);
                                }}
                                className="sap-btn-primary px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                              >
                                View / Export
                              </button>
                            ) : (
                              <button
                                onClick={() => handleStartOrResumeRun(run.id)}
                                className="sap-btn-primary px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                              >
                                {run.status === 'in_progress' ? 'Continue' : 'Launch'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==============================================================
              SCREEN 2: FOCUS STUDIO (T-CODE: ZF02) — MAX VERTICAL SPACE
          ============================================================== */}
          {activeScreen === 'focus' && (
            <div className="animate-fade-up space-y-3 max-w-6xl mx-auto">
              {!activeRun ? (
                <div className="border border-[#8FA7C0] bg-white p-6 text-center space-y-3">
                  <Target className="mx-auto h-9 w-9 text-[#1C5FA6]" />
                  <h2 className="text-base font-bold text-[#111827]">No Active Task Selected</h2>
                  <p className="text-xs text-[#4B637D]">
                    Use T-Code <strong>ZF03</strong> to launch the 7-Window YouTube Video SOP or{' '}
                    <strong>ZF01</strong> to start any Blueprint with a Time Milestone.
                  </p>
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={() => executeTCode('ZF03')}
                      className="sap-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Run Video SOP (ZF03)
                    </button>
                    <button
                      onClick={() => executeTCode('ZF01')}
                      className="sap-btn-green px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      New Task (ZF01)
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* COMPACT SINGLE-LINE TASK CONTROL + PROGRESS BAR */}
                  <div className="border border-[#8FA7C0] bg-white px-3 py-2 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <select
                          value={data.activeRunId ?? ''}
                          onChange={(e) => {
                            const id = e.target.value;
                            if (!id) return;
                            const chosen = data.runs.find((r) => r.id === id);
                            if (chosen?.status === 'pending') handleStartOrResumeRun(id);
                            else setData((prev) => ({ ...prev, activeRunId: id }));
                          }}
                          className="max-w-xs border border-[#829CB6] bg-[#FFF7C2] px-2 py-1 text-xs font-bold text-[#111827] outline-none"
                        >
                          {data.runs.map((r) => (
                            <option key={r.id} value={r.id}>
                              [{r.status.replace('_', ' ').toUpperCase()}] {r.title}
                            </option>
                          ))}
                        </select>
                        <span
                          className={`border px-1.5 py-0.5 text-[10px] font-bold ${ACCENT_STYLES[activeRun.accent].badge}`}
                        >
                          {activeRun.categoryName}
                        </span>
                        <span className="text-[11px] font-semibold text-[#3C556E]">
                          Win {activeRun.currentStepIndex + 1}/{activeRun.steps.length} • Target:{' '}
                          {activeRun.milestoneMinutes}m
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`border px-2 py-0.5 font-mono text-xs font-extrabold ${
                            activeRunProgress.isOvertime
                              ? 'border-[#C86E6E] bg-[#FCE4E4] text-[#8F1D1D]'
                              : 'border-[#7E9BB8] bg-[#F3F8FD] text-[#0B4A7D]'
                          }`}
                        >
                          {activeRunProgress.isOvertime ? 'OVER +' : 'LEFT '}
                          {formatTimer(Math.abs(activeRunProgress.remainingSec))} | ELAPSED{' '}
                          {formatTimer(activeRun.elapsedSeconds)}
                        </span>
                        {activeRun.status === 'in_progress' && (
                          <>
                            <button
                              onClick={handleTogglePause}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                activeRun.isPaused ? 'sap-btn-green' : 'sap-btn'
                              }`}
                            >
                              {activeRun.isPaused ? (
                                <>
                                  <Play className="h-3 w-3" /> Resume
                                </>
                              ) : (
                                <>
                                  <Pause className="h-3 w-3" /> Pause
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setLeaveTargetRunId(activeRun.id);
                                setLeaveReasonInput('');
                              }}
                              className="border border-[#C87878] bg-[#FCE4E4] px-2.5 py-1 text-[11px] font-bold text-[#8F1D1D] cursor-pointer"
                            >
                              Leave
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Slim Animated Progress Bar */}
                    <div className="flex items-center gap-2">
                      <div className="relative h-2.5 flex-1 overflow-hidden border border-[#7F9AB5] bg-[#EDF4FA]">
                        <div
                          style={{ width: `${activeRunProgress.percent}%` }}
                          className={`relative h-full bg-gradient-to-r ${ACCENT_STYLES[activeRun.accent].bar} transition-all duration-500`}
                        >
                          <div className="animate-shimmer absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                        </div>
                      </div>
                      <span className="text-[11px] font-extrabold text-[#0B4A7D] w-10 text-right">
                        {activeRunProgress.percent}%
                      </span>
                    </div>
                  </div>

                  {/* ACTIVE STEP EXECUTION WINDOW + ROADMAP */}
                  {activeRun.status === 'in_progress' && currentStep ? (
                    <div className={`grid grid-cols-1 ${strictFocus ? '' : 'lg:grid-cols-12'} gap-3`}>
                      {/* ACTIVE STEP FORM */}
                      <div
                        className={`${
                          strictFocus ? 'max-w-4xl mx-auto w-full' : 'lg:col-span-9'
                        } border border-[#7C98B6] bg-[#ECF3FA] animate-fade-up`}
                      >
                        <div className="sap-panel-header px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="border border-[#B8982E] bg-[#FFF5B8] px-1.5 py-0 text-[10px] font-extrabold text-[#111827]">
                              WINDOW {activeRun.currentStepIndex + 1}/{activeRun.steps.length}
                            </span>
                            <span className="text-xs font-bold text-[#0D1B2A]">
                              {currentStep.title}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-[#2E4A66]">
                            Est. {currentStep.estimatedMinutes}m | Step Time:{' '}
                            {formatTimer(currentStep.timeSpentSeconds)}
                          </span>
                        </div>

                        <div className="p-3 space-y-3 bg-[#F5F9FD]">
                          {/* CLICKABLE TOOLS STRIP */}
                          {currentStep.tools.length > 0 && (
                            <div className="border border-[#9CB2C9] bg-[#E8F1F9] px-2.5 py-2 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-bold text-[#0B4A7D] mr-1">
                                Tools:
                              </span>
                              {currentStep.tools.map((tool) => (
                                <a
                                  key={tool.id}
                                  href={tool.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="sap-btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold"
                                >
                                  <span>{tool.name}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ))}
                            </div>
                          )}

                          {/* COMPACT STANDARD WORK POINTS CHECKLIST */}
                          {currentStep.workPoints.length > 0 && (
                            <div className="border border-[#9CB2C9] bg-white">
                              <div className="sap-table-head px-2.5 py-1 border-b border-[#9CB2C9] flex items-center justify-between text-[11px]">
                                <span className="font-bold text-[#111827] flex items-center gap-1">
                                  <ListChecks className="h-3.5 w-3.5 text-[#1C5FA6]" /> Standard Work Points
                                </span>
                                <span className="font-bold text-[#17632E]">
                                  {currentStep.checkedPoints.filter(Boolean).length}/
                                  {currentStep.workPoints.length}
                                </span>
                              </div>
                              <div className="divide-y divide-[#E5EEF6]">
                                {currentStep.workPoints.map((point, pIdx) => {
                                  const isChecked = currentStep.checkedPoints[pIdx] ?? false;
                                  return (
                                    <button
                                      key={pIdx}
                                      type="button"
                                      onClick={() => handleToggleWorkPoint(pIdx)}
                                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                                        isChecked
                                          ? 'bg-[#E8F6EC] text-[#17632E]'
                                          : 'bg-white text-[#111827] hover:bg-[#FFF9CC]'
                                      }`}
                                    >
                                      <span
                                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
                                          isChecked
                                            ? 'border-[#2A8A47] bg-[#2A8A47] text-white'
                                            : 'border-[#7F9AB5] bg-white'
                                        }`}
                                      >
                                        {isChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                                      </span>
                                      <span className={isChecked ? 'line-through opacity-80' : ''}>
                                        {point}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* DYNAMIC INPUT FIELDS FORM */}
                          <form onSubmit={handleCompleteCurrentStep} className="space-y-2.5">
                            {currentStep.fields.map((field) => {
                              const val = draftValues[field.id] ?? {};
                              const text = val.text ?? '';
                              const files = val.files ?? [];

                              return (
                                <div
                                  key={field.id}
                                  className="border border-[#A7BDD3] bg-white p-2.5 space-y-1.5"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <label className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                                      <span>{field.label}</span>
                                      {field.required ? (
                                        <span className="border border-[#D99595] bg-[#FCE4E4] px-1 text-[10px] font-bold text-[#8F1D1D]">
                                          *
                                        </span>
                                      ) : (
                                        <span className="text-[10px] font-semibold text-[#5B728A]">
                                          (Optional)
                                        </span>
                                      )}
                                    </label>

                                    {(field.type === 'text_char' ||
                                      field.type === 'textarea_char') &&
                                      field.maxLimit && (
                                        <span className="text-[11px] font-mono font-bold text-[#3C556E]">
                                          {text.length}/{field.maxLimit} char
                                        </span>
                                      )}

                                    {field.type === 'script_words' && field.maxLimit && (
                                      <span className="text-[11px] font-mono font-bold text-[#0B4A7D]">
                                        {countWords(text)}/{field.maxLimit} words
                                      </span>
                                    )}

                                    {field.type === 'video_multi' && (
                                      <span className="text-[11px] font-mono font-bold text-[#0B4A7D]">
                                        {files.length}/{field.maxLimit ?? 30} clips
                                      </span>
                                    )}
                                  </div>

                                  {field.type === 'text_char' && (
                                    <input
                                      type="text"
                                      value={text}
                                      onChange={(e) => handleFieldTextChange(field, e.target.value)}
                                      placeholder={field.placeholder}
                                      className="w-full border border-[#829CB6] bg-[#FFF8C4] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#B8982E]"
                                    />
                                  )}

                                  {field.type === 'textarea_char' && (
                                    <textarea
                                      rows={4}
                                      value={text}
                                      onChange={(e) => handleFieldTextChange(field, e.target.value)}
                                      placeholder={field.placeholder}
                                      className="w-full border border-[#829CB6] bg-white px-2.5 py-1.5 text-xs outline-none focus:bg-[#FFFCE6] resize-y"
                                    />
                                  )}

                                  {field.type === 'script_words' && (
                                    <textarea
                                      rows={8}
                                      value={text}
                                      onChange={(e) => handleFieldTextChange(field, e.target.value)}
                                      placeholder={field.placeholder}
                                      className="w-full border border-[#829CB6] bg-white px-2.5 py-1.5 text-xs font-mono leading-relaxed outline-none focus:bg-[#FFFCE6] resize-y"
                                    />
                                  )}

                                  {field.type === 'url_or_text' && (
                                    <div className="flex items-center gap-1.5">
                                      <Link2 className="h-3.5 w-3.5 text-[#1C5FA6] shrink-0" />
                                      <input
                                        type="text"
                                        value={text}
                                        onChange={(e) =>
                                          handleFieldTextChange(field, e.target.value)
                                        }
                                        placeholder={field.placeholder}
                                        className={`w-full border px-2.5 py-1.5 text-xs outline-none ${
                                          field.required
                                            ? 'border-[#B8982E] bg-[#FFF8C4]'
                                            : 'border-[#829CB6] bg-white focus:bg-[#FFFCE6]'
                                        }`}
                                      />
                                    </div>
                                  )}

                                  {field.type === 'audio_upload' && (
                                    <div className="space-y-1.5">
                                      <label className="sap-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold cursor-pointer">
                                        <FileAudio className="h-3.5 w-3.5 text-[#1C5FA6]" />
                                        <span>Upload Voiceover Audio</span>
                                        <input
                                          type="file"
                                          accept="audio/*"
                                          onChange={(e) =>
                                            handleFieldFileUpload(field, e.target.files)
                                          }
                                          className="hidden"
                                        />
                                      </label>
                                      {files.map((fl) => (
                                        <div
                                          key={fl.id}
                                          className="border border-[#9CB2C9] bg-[#F4F8FC] p-2 space-y-1"
                                        >
                                          <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-[#0B4A7D] truncate">
                                              {fl.name} ({formatFileSize(fl.size)})
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleRemoveUploadedFile(field.id, fl.id)
                                              }
                                              className="text-[#8F1D1D] cursor-pointer"
                                            >
                                              <X className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                          {sessionMediaUrlsRef.current[fl.id] && (
                                            <audio
                                              controls
                                              src={sessionMediaUrlsRef.current[fl.id]}
                                              className="w-full h-7"
                                            />
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {field.type === 'video_multi' && (
                                    <div className="space-y-2">
                                      <label className="sap-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold cursor-pointer">
                                        <FileVideo className="h-3.5 w-3.5 text-[#1C5FA6]" />
                                        <span>Upload Video Clips (Max {field.maxLimit ?? 30})</span>
                                        <input
                                          type="file"
                                          accept="video/*"
                                          multiple
                                          onChange={(e) =>
                                            handleFieldFileUpload(field, e.target.files)
                                          }
                                          className="hidden"
                                        />
                                      </label>
                                      {files.length > 0 && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-40 overflow-y-auto border border-[#C3D4E4] bg-[#F4F8FC] p-1.5">
                                          {files.map((fl, fIdx) => (
                                            <div
                                              key={fl.id}
                                              className="flex items-center justify-between gap-1 border border-[#B6C8DA] bg-white px-2 py-0.5 text-[11px]"
                                            >
                                              <span className="truncate font-semibold">
                                                #{fIdx + 1}: {fl.name}
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveUploadedFile(field.id, fl.id)
                                                }
                                                className="text-[#8F1D1D] cursor-pointer"
                                              >
                                                <X className="h-3 w-3" />
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                      {currentStepVideoClips.length > 0 && (
                                        <div className="border border-[#7EAAD0] bg-[#EBF5FE] p-2 space-y-1.5">
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[11px] font-bold text-[#0B4A7D] flex items-center gap-1">
                                              <Wand2 className="h-3.5 w-3.5" /> Local Draft Combiner (
                                              {currentStepVideoClips.length} clips
                                              {sessionVoiceoverFile ? ' + Voiceover' : ''})
                                            </span>
                                            <button
                                              type="button"
                                              disabled={isCombiningVideo}
                                              onClick={handleQuickCombineVideoAndAudio}
                                              className="sap-btn-green px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                                            >
                                              {isCombiningVideo ? 'Combining...' : 'Combine & Export'}
                                            </button>
                                          </div>
                                          {combineProgress && (
                                            <p className="text-[11px] font-semibold text-[#17632E]">
                                              {combineProgress}
                                            </p>
                                          )}
                                          {combinedVideoUrl && (
                                            <div className="space-y-1">
                                              <video
                                                controls
                                                src={combinedVideoUrl}
                                                className="w-full max-h-40 bg-black border border-[#7E9BB8]"
                                              />
                                              <a
                                                href={combinedVideoUrl}
                                                download={`focus-draft-${Date.now()}.webm`}
                                                className="sap-btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold"
                                              >
                                                <Download className="h-3 w-3" /> Download Draft (.webm)
                                              </a>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {field.type === 'image_upload' && (
                                    <div className="space-y-1.5">
                                      <label className="sap-btn-primary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold cursor-pointer">
                                        <ImageIcon className="h-3.5 w-3.5" />
                                        <span>
                                          {files.length > 0 ? 'Replace Thumbnail' : 'Upload Image'}
                                        </span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          onChange={(e) =>
                                            handleFieldFileUpload(field, e.target.files)
                                          }
                                          className="hidden"
                                        />
                                      </label>
                                      {files.map((fl) => (
                                        <div
                                          key={fl.id}
                                          className="flex items-center gap-2 border border-[#9CB2C9] bg-[#F4F8FC] p-1.5"
                                        >
                                          {(fl.previewDataUrl ||
                                            sessionMediaUrlsRef.current[fl.id]) && (
                                            <img
                                              src={
                                                fl.previewDataUrl ||
                                                sessionMediaUrlsRef.current[fl.id]
                                              }
                                              alt={fl.name}
                                              className="h-12 w-20 object-cover border border-[#7E9BB8]"
                                            />
                                          )}
                                          <span className="flex-1 truncate text-xs font-bold">
                                            {fl.name}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveUploadedFile(field.id, fl.id)
                                            }
                                            className="sap-btn p-1 text-[#8F1D1D] cursor-pointer"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {field.type === 'file_upload' && (
                                    <div className="space-y-1">
                                      <label className="sap-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold cursor-pointer">
                                        <Upload className="h-3.5 w-3.5 text-[#1C5FA6]" />
                                        <span>Attach File</span>
                                        <input
                                          type="file"
                                          onChange={(e) =>
                                            handleFieldFileUpload(field, e.target.files)
                                          }
                                          className="hidden"
                                        />
                                      </label>
                                      {files.map((fl) => (
                                        <div
                                          key={fl.id}
                                          className="flex items-center justify-between border border-[#9CB2C9] bg-[#F4F8FC] px-2 py-1 text-xs"
                                        >
                                          <span>
                                            {fl.name} ({formatFileSize(fl.size)})
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveUploadedFile(field.id, fl.id)
                                            }
                                            className="text-[#8F1D1D] cursor-pointer"
                                          >
                                            <X className="h-3 w-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {stepFormError && (
                              <div className="flex items-center gap-2 border border-[#C87878] bg-[#FCE4E4] px-3 py-1.5 text-xs font-semibold text-[#8F1D1D]">
                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                <span>{stepFormError}</span>
                              </div>
                            )}

                            <div className="pt-1 flex items-center justify-between gap-2">
                              {activeRun.currentStepIndex > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => handleJumpToStep(activeRun.currentStepIndex - 1)}
                                  className="sap-btn px-3 py-1.5 text-xs font-bold cursor-pointer"
                                >
                                  ← Previous Window
                                </button>
                              ) : (
                                <div />
                              )}
                              <button
                                type="submit"
                                className="sap-btn-green inline-flex items-center gap-1.5 px-5 py-1.5 text-xs font-extrabold cursor-pointer"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {activeRun.currentStepIndex === activeRun.steps.length - 1
                                  ? currentStep.submitLabel || 'Submit the Task'
                                  : currentStep.submitLabel || 'SAVE and Next'}
                              </button>
                            </div>
                          </form>
                        </div>
                      </div>

                      {/* COMPACT RIGHT STEP ROADMAP */}
                      {!strictFocus && (
                        <div className="lg:col-span-3 border border-[#8FA7C0] bg-[#ECF3FA] h-fit">
                          <div className="sap-panel-header px-2.5 py-1.5 flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-[#1B4978]" />
                            <span className="text-[11px] font-bold text-[#111827]">
                              Window Sequence
                            </span>
                          </div>
                          <div className="bg-white divide-y divide-[#DCE7F2]">
                            {activeRun.steps.map((st, idx) => {
                              const isAct = idx === activeRun.currentStepIndex;
                              const canJump = st.completed || isAct;
                              return (
                                <div
                                  key={st.stepId + idx}
                                  onClick={() => canJump && handleJumpToStep(idx)}
                                  className={`px-2.5 py-2 text-[11px] ${
                                    canJump ? 'cursor-pointer' : 'opacity-65'
                                  } ${
                                    isAct
                                      ? 'bg-[#FFF5A8] border-l-4 border-l-[#C99A10] font-bold'
                                      : st.completed
                                      ? 'bg-[#EAF6EE] text-[#17632E]'
                                      : ''
                                  }`}
                                >
                                  <div className="flex items-start gap-1.5">
                                    <span className="font-mono font-bold">
                                      {st.completed ? '✓' : `${idx + 1}.`}
                                    </span>
                                    <span className="line-clamp-2">{st.title}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-[#8FA7C0] bg-white p-6 text-center space-y-2">
                      <h3 className="text-sm font-bold">
                        Task Status: {activeRun.status.toUpperCase()}
                      </h3>
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => {
                            setActiveScreen('vault');
                            setViewingVaultRunId(activeRun.id);
                          }}
                          className="sap-btn-primary px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          View / Export Content
                        </button>
                        <button
                          onClick={() => executeTCode('ZF01')}
                          className="sap-btn-green px-3 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          New Task (ZF01)
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ==============================================================
              SCREEN 3: BLUEPRINT BUILDER STUDIO (T-CODE: ZB01 / ZB02 / ZB04)
          ============================================================== */}
          {activeScreen === 'builder' && (
            <div className="animate-fade-up grid grid-cols-1 lg:grid-cols-12 gap-3 max-w-6xl mx-auto">
              {/* Left: Blueprints List */}
              <div className="lg:col-span-4 border border-[#8FA7C0] bg-[#ECF3FA] h-fit">
                <div className="sap-panel-header px-3 py-1.5 flex items-center justify-between">
                  <span className="text-xs font-bold">SOP Blueprints (ZB01)</span>
                  <button
                    onClick={() => setShowNewBlueprintForm((v) => !v)}
                    className="sap-btn-green px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                  >
                    + New (ZB02)
                  </button>
                </div>

                {showNewBlueprintForm && (
                  <form
                    onSubmit={handleCreateBlueprint}
                    className="p-3 border-b border-[#8FA7C0] bg-[#FFFCE6] space-y-2"
                  >
                    <input
                      type="text"
                      value={newBpName}
                      onChange={(e) => setNewBpName(e.target.value)}
                      placeholder="Custom Process Name..."
                      className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs font-bold outline-none"
                    />
                    <input
                      type="text"
                      value={newBpDesc}
                      onChange={(e) => setNewBpDesc(e.target.value)}
                      placeholder="Short description..."
                      className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs outline-none"
                    />
                    <div className="flex items-center gap-1.5">
                      {(['cyan', 'amber', 'emerald', 'violet', 'rose'] as AccentColor[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setNewBpAccent(c)}
                          className={`h-4 w-4 rounded-full ${ACCENT_STYLES[c].dot} cursor-pointer ${
                            newBpAccent === c ? 'ring-2 ring-[#111827]' : 'opacity-65'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="submit"
                        className="sap-btn-green flex-1 py-1 text-xs font-bold cursor-pointer"
                      >
                        Create
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewBlueprintForm(false)}
                        className="sap-btn px-3 py-1 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="bg-white divide-y divide-[#DCE7F2]">
                  {data.blueprints.map((bp) => {
                    const isSel = selectedBlueprint?.id === bp.id;
                    return (
                      <div
                        key={bp.id}
                        onClick={() => {
                          setSelectedBlueprintId(bp.id);
                          setShowStepEditor(false);
                        }}
                        className={`p-2.5 cursor-pointer ${
                          isSel
                            ? 'bg-[#9EE0F5]/60 border-l-4 border-l-[#1C5FA6]'
                            : 'hover:bg-[#FFF9CC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{bp.name}</span>
                          <div className="flex gap-1 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCloneBlueprint(bp);
                              }}
                              className="p-0.5 text-[#1C5FA6] cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteBlueprint(bp.id);
                              }}
                              className="p-0.5 text-[#8F1D1D] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#4B637D] mt-0.5">
                          {bp.steps.length} Windows •{' '}
                          {bp.steps.reduce((a, s) => a + s.tools.length, 0)} Tools
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Selected Blueprint Editor */}
              <div className="lg:col-span-8 border border-[#8FA7C0] bg-[#ECF3FA]">
                {selectedBlueprint && (
                  <>
                    <div className="sap-panel-header px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold">{selectedBlueprint.name}</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => openCreateRunModal(selectedBlueprint.id)}
                          className="sap-btn-green px-2.5 py-1 text-xs font-bold cursor-pointer"
                        >
                          Execute
                        </button>
                        <button
                          onClick={handleOpenAddStep}
                          className="sap-btn-primary px-2.5 py-1 text-xs font-bold cursor-pointer"
                        >
                          + Add Window (ZB04)
                        </button>
                      </div>
                    </div>

                    <div className="p-3 bg-white space-y-3">
                      {showStepEditor && (
                        <form
                          onSubmit={handleSaveStepToBlueprint}
                          className="border-2 border-[#5380AE] bg-[#EDF4FA] p-3 space-y-3"
                        >
                          <div className="flex justify-between items-center border-b border-[#9CB2C9] pb-1.5">
                            <span className="text-xs font-bold text-[#0B4A7D]">
                              {editingStepId ? 'Configure Window' : 'Add New Blueprint Window (ZB04)'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowStepEditor(false)}
                              className="sap-btn p-0.5 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              value={stepDraftTitle}
                              onChange={(e) => setStepDraftTitle(e.target.value)}
                              placeholder="Window Title *"
                              className="sm:col-span-6 border border-[#829CB6] bg-[#FFF8C4] px-2 py-1 text-xs font-bold"
                            />
                            <input
                              type="number"
                              min={1}
                              value={stepDraftMinutes}
                              onChange={(e) => setStepDraftMinutes(Number(e.target.value))}
                              placeholder="Est Min"
                              className="sm:col-span-3 border border-[#829CB6] bg-white px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              value={stepDraftSubmitLabel}
                              onChange={(e) => setStepDraftSubmitLabel(e.target.value)}
                              placeholder="Button Text"
                              className="sm:col-span-3 border border-[#829CB6] bg-white px-2 py-1 text-xs"
                            />
                          </div>

                          <textarea
                            rows={2}
                            value={stepDraftWorkPoints}
                            onChange={(e) => setStepDraftWorkPoints(e.target.value)}
                            placeholder="Standard Work Points (1 per line)"
                            className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs"
                          />

                          {/* Tools Section */}
                          <div className="border border-[#9CB2C9] bg-white p-2.5 space-y-2">
                            <div className="text-[11px] font-bold text-[#0B4A7D]">
                              Clickable Tools (Opens in New Window)
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {stepDraftTools.map((t) => (
                                <span
                                  key={t.id}
                                  className="inline-flex items-center gap-1 border border-[#7EAAD0] bg-[#EBF5FE] px-1.5 py-0.5 text-[10px] font-bold"
                                >
                                  {t.name}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setStepDraftTools((p) => p.filter((x) => x.id !== t.id))
                                    }
                                    className="text-[#8F1D1D] cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1">
                              <input
                                type="text"
                                value={customToolName}
                                onChange={(e) => setCustomToolName(e.target.value)}
                                placeholder="Tool Name"
                                className="sm:col-span-4 border border-[#829CB6] px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={customToolUrl}
                                onChange={(e) => setCustomToolUrl(e.target.value)}
                                placeholder="https://..."
                                className="sm:col-span-6 border border-[#829CB6] px-2 py-1 text-xs"
                              />
                              <button
                                type="button"
                                onClick={handleAddToolToDraft}
                                className="sap-btn sm:col-span-2 py-1 text-xs font-bold cursor-pointer"
                              >
                                + Add
                              </button>
                            </div>
                            <div className="max-h-24 overflow-y-auto space-y-1 border-t border-[#DCE7F2] pt-1.5">
                              {QUICK_TOOL_LIBRARY.map((grp) => (
                                <div key={grp.group} className="flex flex-wrap gap-1 items-center">
                                  <span className="text-[10px] font-bold text-[#4B637D]">
                                    {grp.group}:
                                  </span>
                                  {grp.tools.map((tl) => (
                                    <button
                                      key={tl.name}
                                      type="button"
                                      onClick={() => handleQuickInsertTool(tl.name, tl.url)}
                                      className="border border-[#B6C8DA] bg-[#F4F8FC] hover:bg-[#FFF5B8] px-1.5 py-0 text-[10px] cursor-pointer"
                                    >
                                      + {tl.name}
                                    </button>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Fields Builder */}
                          <div className="border border-[#9CB2C9] bg-white p-2.5 space-y-2">
                            <div className="text-[11px] font-bold text-[#0B4A7D]">
                              Window Fields (Char/Word Limits, Uploads, Required *)
                            </div>
                            <div className="divide-y divide-[#DCE7F2] border border-[#C3D4E4]">
                              {stepDraftFields.map((f, fIdx) => (
                                <div
                                  key={f.id}
                                  className="flex flex-wrap items-center justify-between gap-1 px-2 py-1 text-[11px]"
                                >
                                  <span>
                                    <strong>
                                      {fIdx + 1}. {f.label}
                                    </strong>{' '}
                                    [{FIELD_TYPE_LABELS[f.type]}
                                    {f.maxLimit ? ` • ${f.maxLimit}` : ''}]
                                    {f.required ? ' *' : ' (Opt)'}
                                  </span>
                                  <div className="flex gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setStepDraftFields((p) =>
                                          p.map((x) =>
                                            x.id === f.id ? { ...x, required: !x.required } : x
                                          )
                                        )
                                      }
                                      className="sap-btn px-1.5 text-[10px] cursor-pointer"
                                    >
                                      Toggle *
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setStepDraftFields((p) => p.filter((x) => x.id !== f.id))
                                      }
                                      className="text-[#8F1D1D] px-1 cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 bg-[#F4F8FC] p-1.5 border border-[#C3D4E4]">
                              <input
                                type="text"
                                value={newFieldLabel}
                                onChange={(e) => setNewFieldLabel(e.target.value)}
                                placeholder="Field Label"
                                className="sm:col-span-4 border border-[#829CB6] bg-white px-2 py-1 text-xs"
                              />
                              <select
                                value={newFieldType}
                                onChange={(e) => {
                                  const t = e.target.value as BlueprintFieldType;
                                  setNewFieldType(t);
                                  if (t === 'text_char') setNewFieldLimit(150);
                                  else if (t === 'textarea_char') setNewFieldLimit(5000);
                                  else if (t === 'script_words') setNewFieldLimit(10000);
                                  else if (t === 'video_multi') setNewFieldLimit(30);
                                }}
                                className="sm:col-span-4 border border-[#829CB6] bg-white px-2 py-1 text-xs"
                              >
                                {(Object.keys(FIELD_TYPE_LABELS) as BlueprintFieldType[]).map(
                                  (k) => (
                                    <option key={k} value={k}>
                                      {FIELD_TYPE_LABELS[k]}
                                    </option>
                                  )
                                )}
                              </select>
                              <input
                                type="number"
                                min={1}
                                value={newFieldLimit}
                                onChange={(e) => setNewFieldLimit(Number(e.target.value))}
                                className="sm:col-span-2 border border-[#829CB6] bg-white px-2 py-1 text-xs"
                              />
                              <label className="sm:col-span-2 inline-flex items-center justify-center gap-1 text-[11px] font-bold">
                                <input
                                  type="checkbox"
                                  checked={newFieldRequired}
                                  onChange={(e) => setNewFieldRequired(e.target.checked)}
                                />
                                Req *
                              </label>
                              <input
                                type="text"
                                value={newFieldPlaceholder}
                                onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                                placeholder="Placeholder text..."
                                className="sm:col-span-9 border border-[#829CB6] bg-white px-2 py-1 text-xs"
                              />
                              <button
                                type="button"
                                onClick={handleAddFieldToDraft}
                                className="sap-btn-primary sm:col-span-3 py-1 text-xs font-bold cursor-pointer"
                              >
                                + Add Field
                              </button>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="sap-btn-green px-4 py-1.5 text-xs font-bold cursor-pointer"
                            >
                              Save Window
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowStepEditor(false)}
                              className="sap-btn px-3 py-1.5 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Windows List */}
                      <div className="divide-y divide-[#C8D8E8] border border-[#9CB2C9]">
                        {selectedBlueprint.steps.map((step, idx) => (
                          <div
                            key={step.id}
                            className={`p-2.5 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F9FD]'}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-[#111827]">
                                  {idx + 1}. {step.title}
                                </div>
                                <div className="text-[11px] text-[#4B637D]">
                                  Est. {step.estimatedMinutes}m • {step.tools.length} Tools •{' '}
                                  {step.fields.length} Fields
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleMoveBlueprintStep(idx, -1)}
                                  disabled={idx === 0}
                                  className="sap-btn p-1 disabled:opacity-35 cursor-pointer"
                                >
                                  <ChevronUp className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => handleMoveBlueprintStep(idx, 1)}
                                  disabled={idx === selectedBlueprint.steps.length - 1}
                                  className="sap-btn p-1 disabled:opacity-35 cursor-pointer"
                                >
                                  <ChevronDown className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditStep(step)}
                                  className="sap-btn-primary px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteBlueprintStep(step.id)}
                                  className="sap-btn p-1 text-[#8F1D1D] cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ==============================================================
              SCREEN 4: REPORTS & FOCUS ANALYTICS (T-CODES: ZR01 - ZR05)
          ============================================================== */}
          {activeScreen === 'reports' && (
            <div className="animate-fade-up space-y-3 max-w-6xl mx-auto">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="border border-[#8FA7C0] bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-[#4B637D]">Focus Score</p>
                  <p className="mt-1 text-xl font-extrabold text-[#17632E]">
                    {reportStats.hasStartedTasks ? `${reportStats.avgFocusScore}%` : '--'}
                  </p>
                  <p className="text-[11px] text-[#5B728A]">
                    {reportStats.hasStartedTasks
                      ? getFocusLabel(reportStats.avgFocusScore).label
                      : 'No tasks started'}
                  </p>
                </div>
                <div className="border border-[#8FA7C0] bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-[#4B637D]">Avg Task Time</p>
                  <p className="mt-1 text-xl font-extrabold text-[#0B4A7D]">
                    {reportStats.completed.length > 0
                      ? formatReadableDuration(reportStats.avgCompletionSeconds)
                      : '0m'}
                  </p>
                  <p className="text-[11px] text-[#0B4A7D]">
                    {reportStats.milestoneHitRate}% within milestone
                  </p>
                </div>
                <div className="border border-[#8FA7C0] bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-[#4B637D]">Completed vs Left</p>
                  <p className="mt-1 text-xl font-extrabold">
                    <span className="text-[#17632E]">{reportStats.completed.length}</span> /{' '}
                    <span className="text-[#8F1D1D]">{reportStats.left.length}</span>
                  </p>
                  <p className="text-[11px] text-[#4B637D]">
                    Reliability: {reportStats.completionRate}%
                  </p>
                </div>
                <div className="border border-[#8FA7C0] bg-white p-3">
                  <p className="text-[10px] font-bold uppercase text-[#4B637D]">Total Focus Time</p>
                  <p className="mt-1 text-xl font-extrabold text-[#111827]">
                    {formatReadableDuration(reportStats.totalFocusedSeconds)}
                  </p>
                  <p className="text-[11px] text-[#4B637D]">
                    Pending: {reportStats.pending.length} | Active: {reportStats.inProgress.length}
                  </p>
                </div>
              </div>

              <div className="border border-[#8FA7C0] bg-[#ECF3FA]">
                <div className="sap-panel-header px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold">Task Status & Focus Report</span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { id: 'all', tcode: 'ZR01', label: `All (${data.runs.length})` },
                        { id: 'pending', tcode: 'ZR02', label: `Pending (${reportStats.pending.length})` },
                        { id: 'in_progress', tcode: 'ZR03', label: `Active (${reportStats.inProgress.length})` },
                        { id: 'completed', tcode: 'ZR04', label: `Done (${reportStats.completed.length})` },
                        { id: 'left', tcode: 'ZR05', label: `Left (${reportStats.left.length})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => executeTCode(f.tcode)}
                        className={`px-2 py-0.5 text-[11px] font-bold border cursor-pointer ${
                          reportFilter === f.id
                            ? 'border-[#B8982E] bg-[#FFF5B8] text-[#111827]'
                            : 'sap-btn'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredReportRuns.length === 0 ? (
                  <div className="p-8 text-center bg-white text-xs text-[#4B637D]">
                    No tasks found in this status filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-white">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="sap-table-head border-b border-[#8FA7C0] text-left font-bold">
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5">Status</th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5">Task & Category</th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5">Progress</th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5">Milestone</th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5">Spent</th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5">Focus</th>
                          <th className="px-2.5 py-1.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D6E2EE]">
                        {filteredReportRuns.map((run, idx) => {
                          const done = run.steps.filter((s) => s.completed).length;
                          const pct =
                            run.steps.length > 0 ? Math.round((done / run.steps.length) * 100) : 0;
                          const score = calculateRunFocusScore(run);
                          return (
                            <tr
                              key={run.id}
                              className={`hover:bg-[#FFF9CC] ${
                                idx % 2 === 0 ? 'bg-white' : 'bg-[#F4F8FC]'
                              }`}
                            >
                              <td className="border-r border-[#DCE7F2] px-2.5 py-1.5 whitespace-nowrap">
                                <span
                                  className={`border px-1.5 py-0 text-[10px] font-bold uppercase ${
                                    run.status === 'completed'
                                      ? 'border-[#6DA87E] bg-[#E1F3E6] text-[#17632E]'
                                      : run.status === 'in_progress'
                                      ? 'border-[#6A9FD1] bg-[#D6ECFA] text-[#0B4A7D]'
                                      : run.status === 'left'
                                      ? 'border-[#D99595] bg-[#FCE4E4] text-[#8F1D1D]'
                                      : 'border-[#D4B44C] bg-[#FFF5B8] text-[#7A5400]'
                                  }`}
                                >
                                  {run.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="border-r border-[#DCE7F2] px-2.5 py-1.5">
                                <div className="font-bold">{run.title}</div>
                                <div className="text-[11px] text-[#4B637D]">
                                  {run.categoryName} • {formatShortDate(run.createdAt)}
                                  {run.leftReason ? ` • Left: ${run.leftReason}` : ''}
                                </div>
                              </td>
                              <td className="border-r border-[#DCE7F2] px-2.5 py-1.5 whitespace-nowrap">
                                {done}/{run.steps.length} ({pct}%)
                              </td>
                              <td className="border-r border-[#DCE7F2] px-2.5 py-1.5">
                                {run.milestoneMinutes}m
                              </td>
                              <td className="border-r border-[#DCE7F2] px-2.5 py-1.5 font-bold text-[#0B4A7D]">
                                {formatReadableDuration(run.elapsedSeconds)}
                              </td>
                              <td className="border-r border-[#DCE7F2] px-2.5 py-1.5 font-extrabold">
                                {score !== null ? `${score}%` : '--'}
                              </td>
                              <td className="px-2.5 py-1.5 text-right whitespace-nowrap">
                                <div className="inline-flex gap-1">
                                  {run.status === 'pending' && (
                                    <>
                                      <button
                                        onClick={() => handleStartOrResumeRun(run.id)}
                                        className="sap-btn-green px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                                      >
                                        Start
                                      </button>
                                      <button
                                        onClick={() => handleOpenEditMilestone(run)}
                                        className="sap-btn px-2 py-0.5 text-[11px] cursor-pointer"
                                      >
                                        Time
                                      </button>
                                    </>
                                  )}
                                  {run.status === 'in_progress' && (
                                    <button
                                      onClick={() => {
                                        setData((p) => ({ ...p, activeRunId: run.id }));
                                        setActiveScreen('focus');
                                      }}
                                      className="sap-btn-primary px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                                    >
                                      Open
                                    </button>
                                  )}
                                  {run.status === 'left' && (
                                    <button
                                      onClick={() => handleStartOrResumeRun(run.id)}
                                      className="sap-btn-primary px-2 py-0.5 text-[11px] font-bold cursor-pointer"
                                    >
                                      Resume
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteRun(run.id)}
                                    className="sap-btn p-1 text-[#8F1D1D] cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==============================================================
              SCREEN 5: WORK VAULT MATRIX (T-CODE: ZV01 / ZV02 / ZV03)
          ============================================================== */}
          {activeScreen === 'vault' && (
            <div className="animate-fade-up space-y-3 max-w-full">
              <div className="border border-[#8FA7C0] bg-[#ECF3FA]">
                <div className="sap-panel-header px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold">
                    Work Vault Matrix Report (ZV01) — {filteredVaultRuns.length} Tasks
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={handleExportFullVaultCSV}
                      className="sap-btn px-2.5 py-0.5 text-[11px] font-bold cursor-pointer"
                    >
                      CSV (ZV03)
                    </button>
                    <button
                      onClick={handleExportFullVaultExcel}
                      className="sap-btn-green px-2.5 py-0.5 text-[11px] font-bold cursor-pointer"
                    >
                      Excel .xlsx (ZV02)
                    </button>
                  </div>
                </div>

                <div className="p-2.5 bg-[#F3F8FD] border-b border-[#B6C8DA] flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={vaultSearch}
                    onChange={(e) => setVaultSearch(e.target.value)}
                    placeholder="Search title, description, script, links..."
                    className="flex-1 border border-[#829CB6] bg-white px-2.5 py-1 text-xs outline-none"
                  />
                  <select
                    value={vaultCategoryFilter}
                    onChange={(e) => setVaultCategoryFilter(e.target.value)}
                    className="border border-[#829CB6] bg-white px-2.5 py-1 text-xs font-semibold outline-none"
                  >
                    <option value="ALL">All Categories</option>
                    {uniqueVaultCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredVaultRuns.length === 0 ? (
                  <div className="p-8 text-center bg-white text-xs text-[#4B637D]">
                    No records in Work Vault yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-white">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="sap-table-head border-b border-[#8FA7C0] text-left font-bold">
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5 whitespace-nowrap">
                            Task Category
                          </th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5 min-w-[160px]">
                            Title
                          </th>
                          <th className="border-r border-[#C3D4E4] px-2.5 py-1.5 min-w-[180px]">
                            Description
                          </th>
                          {Array.from({ length: maxVaultSteps }, (_, i) => (
                            <th
                              key={i}
                              className="border-r border-[#C3D4E4] px-2 py-1.5 whitespace-nowrap min-w-[115px]"
                            >
                              Step {i + 1}
                            </th>
                          ))}
                          <th className="px-2.5 py-1.5 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D6E2EE]">
                        {filteredVaultRuns.map((run, idx) => (
                          <tr
                            key={run.id}
                            className={`align-top hover:bg-[#FFF9CC] ${
                              idx % 2 === 0 ? 'bg-white' : 'bg-[#F4F8FC]'
                            }`}
                          >
                            <td className="border-r border-[#DCE7F2] px-2.5 py-1.5 whitespace-nowrap">
                              <div className="font-bold text-[#0B4A7D]">{run.categoryName}</div>
                              <div className="text-[10px] text-[#5B728A]">
                                {formatShortDate(run.createdAt)}
                              </div>
                            </td>
                            <td className="border-r border-[#DCE7F2] px-2.5 py-1.5 font-bold">
                              {extractRunVaultTitle(run)}
                            </td>
                            <td className="border-r border-[#DCE7F2] px-2.5 py-1.5">
                              <div className="line-clamp-2 text-[11px]">
                                {extractRunVaultDescription(run)}
                              </div>
                            </td>
                            {Array.from({ length: maxVaultSteps }, (_, i) => {
                              const st = run.steps[i];
                              if (!st) {
                                return (
                                  <td
                                    key={i}
                                    className="border-r border-[#DCE7F2] px-2 py-1.5 text-[#9BAAB8]"
                                  >
                                    —
                                  </td>
                                );
                              }
                              return (
                                <td
                                  key={i}
                                  className={`border-r border-[#DCE7F2] px-2 py-1.5 ${
                                    st.completed ? 'bg-[#F1FAF4]/60' : ''
                                  }`}
                                >
                                  <div className="line-clamp-2 text-[11px]">
                                    {summarizeStepOutput(st)}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="px-2.5 py-1.5 text-right whitespace-nowrap">
                              <button
                                onClick={() => setViewingVaultRunId(run.id)}
                                className="sap-btn-primary px-2 py-1 text-[11px] font-bold cursor-pointer"
                              >
                                View / Export
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ====================================================================
          SLIM CLASSIC SAP STATUS BAR
      ==================================================================== */}
      <footer className="shrink-0 border-t border-[#8FA7C0] bg-[#DCE8F4] px-3 py-1 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 truncate">
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white ${
              statusMessage.type === 'error'
                ? 'bg-[#B53131]'
                : statusMessage.type === 'info'
                ? 'bg-[#2B6CB0]'
                : 'bg-[#2A8A47]'
            }`}
          >
            {statusMessage.type === 'error' ? (
              <X className="h-3 w-3 stroke-[3]" />
            ) : (
              <Check className="h-3 w-3 stroke-[3]" />
            )}
          </span>
          <span className="font-semibold truncate">{statusMessage.text}</span>
        </div>
        <div className="font-mono text-[#2E4A66] shrink-0 flex items-center gap-2">
          <span>FOCUS ({sapClientCode})</span>
          <span className="hidden sm:inline">|</span>
          <span className="hidden sm:inline">T-Code: {tCodeInput}</span>
        </div>
      </footer>

      {/* ====================================================================
          MODALS (CREATE TASK ZF01, VAULT VIEWER, LEAVE TASK, EDIT MILESTONE)
      ==================================================================== */}
      {showNewRunModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C324A]/45 backdrop-blur-[2px] p-4">
          <div className="animate-pop w-full max-w-lg border border-[#728FAA] bg-[#ECF3FA] shadow-2xl">
            <div className="sap-titlebar px-4 py-2 flex items-center justify-between">
              <span className="font-bold italic text-sm">
                ZF01 — Start Blueprint & Set Time Milestone
              </span>
              <button onClick={() => setShowNewRunModal(false)} className="sap-btn p-0.5 cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="p-4 space-y-3 bg-[#F5F9FD]">
              <div>
                <label className="block text-xs font-bold text-[#1F344A] mb-1">
                  Select SOP Blueprint
                </label>
                <select
                  value={newRunBlueprintId}
                  onChange={(e) => handleSelectModalBlueprint(e.target.value)}
                  className="w-full border border-[#829CB6] bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                >
                  {data.blueprints.map((bp) => (
                    <option key={bp.id} value={bp.id}>
                      {bp.name} ({bp.steps.length} windows)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1F344A] mb-1">
                  Task / Project Name
                </label>
                <input
                  type="text"
                  value={newRunTitle}
                  onChange={(e) => setNewRunTitle(e.target.value)}
                  className="w-full border border-[#829CB6] bg-[#FFF8C4] px-2.5 py-1.5 text-xs font-bold outline-none"
                />
              </div>
              <div className="border border-[#9CB2C9] bg-[#E8F1F9] p-3 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0B4A7D]">
                  <Timer className="h-3.5 w-3.5" /> Decide Time Period Milestone
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[30, 45, 60, 90, 120, 180].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setMilestoneHours(Math.floor(preset / 60));
                        setMilestoneMins(preset % 60);
                      }}
                      className={`px-2.5 py-1 text-xs font-bold border cursor-pointer ${
                        milestoneHours * 60 + milestoneMins === preset
                          ? 'border-[#B8982E] bg-[#FFF5B8]'
                          : 'sap-btn'
                      }`}
                    >
                      {preset >= 60 ? `${preset / 60}h` : `${preset}m`}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold">Hours</label>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={milestoneHours}
                      onChange={(e) => setMilestoneHours(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold">Minutes</label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={milestoneMins}
                      onChange={(e) =>
                        setMilestoneMins(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                      }
                      className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs font-bold"
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleCreateRun('start_now')}
                  className="sap-btn-green flex-1 py-2 text-xs font-extrabold cursor-pointer"
                >
                  Execute & Launch Window 1
                </button>
                <button
                  onClick={() => handleCreateRun('save_pending')}
                  className="sap-btn flex-1 py-2 text-xs font-bold cursor-pointer"
                >
                  Save as Pending
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingVaultRun && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C324A]/55 backdrop-blur-[2px] p-4">
          <div className="animate-pop w-full max-w-3xl max-h-[88vh] flex flex-col border border-[#728FAA] bg-[#ECF3FA] shadow-2xl">
            <div className="sap-titlebar px-4 py-2 flex items-center justify-between shrink-0">
              <span className="font-bold italic text-sm truncate pr-3">
                Work Vault Content: {extractRunVaultTitle(viewingVaultRun)}
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => handleExportSingleRunTxt(viewingVaultRun)}
                  className="sap-btn-green px-2.5 py-1 text-xs font-bold cursor-pointer"
                >
                  Export .TXT
                </button>
                <button onClick={() => setViewingVaultRunId(null)} className="sap-btn p-1 cursor-pointer">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="p-4 overflow-y-auto bg-[#F5F9FD] space-y-2.5">
              {viewingVaultRun.steps.map((st, idx) => (
                <div key={st.stepId + idx} className="border border-[#9CB2C9] bg-white">
                  <div className="sap-table-head px-3 py-1 border-b border-[#9CB2C9] flex justify-between text-xs font-bold">
                    <span>
                      Step {idx + 1}: {st.title}
                    </span>
                    <span>{st.completed ? 'COMPLETED' : 'PENDING'}</span>
                  </div>
                  <div className="p-3 space-y-2 text-xs">
                    {st.fields.map((f) => {
                      const val = st.values[f.id];
                      return (
                        <div key={f.id}>
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="font-bold text-[#2E4A66]">{f.label}</span>
                            {val?.text && (
                              <button
                                onClick={() => handleCopyText(val.text!, f.label)}
                                className="sap-btn px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                              >
                                Copy
                              </button>
                            )}
                          </div>
                          {val?.text && (
                            <p className="whitespace-pre-wrap bg-[#FAFDFE] border border-[#DCE7F2] p-2 max-h-40 overflow-y-auto">
                              {val.text}
                            </p>
                          )}
                          {val?.files && val.files.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-1">
                              {val.files.map((fl) => (
                                <div
                                  key={fl.id}
                                  className="border border-[#B6C8DA] bg-[#F4F8FC] p-1 flex items-center gap-2"
                                >
                                  {fl.previewDataUrl && (
                                    <img
                                      src={fl.previewDataUrl}
                                      alt={fl.name}
                                      className="h-12 w-20 object-cover"
                                    />
                                  )}
                                  <span className="text-[11px] font-semibold">{fl.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {leaveTargetRunId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C324A]/45 p-4">
          <div className="animate-pop w-full max-w-md border border-[#A86262] bg-[#ECF3FA] shadow-2xl">
            <div className="sap-titlebar px-4 py-2 font-bold italic text-sm">Confirm Leave Task</div>
            <div className="p-4 bg-[#F5F9FD] space-y-3">
              <p className="text-xs">Mark this task as LEFT in Reports?</p>
              <input
                type="text"
                value={leaveReasonInput}
                onChange={(e) => setLeaveReasonInput(e.target.value)}
                placeholder="Optional reason..."
                className="w-full border border-[#829CB6] bg-white px-2.5 py-1.5 text-xs"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleConfirmLeaveTask}
                  className="flex-1 border border-[#9E2E2E] bg-[#FCE4E4] py-1.5 text-xs font-bold text-[#8F1D1D] cursor-pointer"
                >
                  Mark as Left
                </button>
                <button
                  onClick={() => setLeaveTargetRunId(null)}
                  className="sap-btn flex-1 py-1.5 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editMilestoneRunId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1C324A]/45 p-4">
          <div className="animate-pop w-full max-w-sm border border-[#728FAA] bg-[#ECF3FA] shadow-2xl">
            <div className="sap-titlebar px-4 py-2 font-bold italic text-sm">
              Update Time Milestone
            </div>
            <div className="p-4 bg-[#F5F9FD] space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold">Hours</label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={editMilestoneHours}
                    onChange={(e) => setEditMilestoneHours(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold">Minutes</label>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={editMilestoneMins}
                    onChange={(e) =>
                      setEditMilestoneMins(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                    }
                    className="w-full border border-[#829CB6] bg-white px-2 py-1 text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSaveEditedMilestone}
                  className="sap-btn-green flex-1 py-1.5 text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditMilestoneRunId(null)}
                  className="sap-btn px-4 py-1.5 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
