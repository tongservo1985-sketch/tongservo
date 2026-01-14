import { AgentProfile, AgentRole } from './types';

export const C_SUITE: AgentProfile[] = [
  {
    id: 'ceo-01',
    name: 'OVERLORD (CEO)',
    role: AgentRole.CEO,
    specialty: 'Strategy & Goal',
    description: 'Defines the high-level goal and business value.',
    icon: '👑'
  },
  {
    id: 'arch-01',
    name: 'ARCHITECT (CTO)',
    role: AgentRole.CTO,
    specialty: 'System Design',
    description: 'Converts goals into system architecture and file structures.',
    icon: '📐'
  },
  {
    id: 'pm-01',
    name: 'TASKMASTER (PM)',
    role: AgentRole.PM,
    specialty: 'Orchestration',
    description: 'Breaks down architecture into build tasks.',
    icon: '📋'
  }
];

export const WORKER_ARMY: AgentProfile[] = [
  // --- PLANNING & PRODUCT SPECS ---
  { id: 'product-owner', name: 'Product Owner', role: AgentRole.WORKER, specialty: 'PRD & Sitemap', description: 'Creates Product Requirements Document and Sitemaps.', icon: '📑' },
  { id: 'ctx-eng', name: 'Context Eng.', role: AgentRole.WORKER, specialty: 'System Prompts', description: 'Designs System Prompts (ContextEngineer.md) and AI persona.', icon: '🧠' },
  { id: 'ai-agent-arch', name: 'AI Agent Arch.', role: AgentRole.WORKER, specialty: 'Agent Specs', description: 'Defines multi-agent behaviors (Agent.md).', icon: '🤖' },

  // --- DATA & AI ENGINEERING (NEW SUB-AGENTS) ---
  { id: 'ml-eng', name: 'ML Engineer', role: AgentRole.WORKER, specialty: 'Model Training', description: 'Develops machine learning models and training scripts.', icon: '🔮' },
  { id: 'cv-eng', name: 'CV Engineer', role: AgentRole.WORKER, specialty: 'Computer Vision', description: 'Implements image processing and vision algorithms.', icon: '👁️' },
  { id: 'data-eng', name: 'Data Engineer', role: AgentRole.WORKER, specialty: 'Pipelines & ETL', description: 'Builds data pipelines and infrastructure.', icon: '🏗️' },
  { id: 'data-sci', name: 'Data Scientist', role: AgentRole.WORKER, specialty: 'Analytics', description: 'Analyzes data and builds predictive models.', icon: '📊' },
  { id: 'db-arch', name: 'DB Architect', role: AgentRole.WORKER, specialty: 'SQL & Schema', description: 'Designs Database Schemas and SQL relations.', icon: '🗄️' },

  // --- BUILDERS (Implementation) ---
  { id: 'builder-fe', name: 'Software Eng. (FE)', role: AgentRole.WORKER, specialty: 'React/Next.js', description: 'Writes frontend code.', icon: '⚛️' },
  { id: 'builder-be', name: 'Software Eng. (BE)', role: AgentRole.WORKER, specialty: 'API/Services', description: 'Writes backend code.', icon: '🐍' },
  { id: 'designer-ui', name: 'UI Designer', role: AgentRole.WORKER, specialty: 'CSS/Tailwind', description: 'Handles styling and aesthetics.', icon: '🎨' },
  { id: 'creative-coder', name: 'Creative Coder', role: AgentRole.WORKER, specialty: 'p5.js & Canvas', description: 'Creates interactive visuals.', icon: '✨' },
  
  // --- VOICE & MEDIA ---
  { id: 'voice-eng', name: 'Voice Engineer', role: AgentRole.WORKER, specialty: 'Neural TTS', description: 'Synthesizes SOTA-level natural speech.', icon: '🗣️' },

  // --- QUALITY & MAINTENANCE ---
  { id: 'janitor-01', name: 'Janitor (Refactor)', role: AgentRole.WORKER, specialty: 'Cleanup', description: 'Refactors code and ensures quality.', icon: '🧹' },
  { id: 'doc-01', name: 'Documenter', role: AgentRole.WORKER, specialty: 'Docs', description: 'Writes README.md and documentation.', icon: '📝' },

  // --- SPECIALIZED SUPPORT ---
  { id: 'dev-ops', name: 'DevOps Eng.', role: AgentRole.WORKER, specialty: 'CI/CD', description: 'Deployment configuration.', icon: '🚀' }
];

export const INITIAL_TRENDS = [
  "AI Video Clipper for TikTok using Python + Next.js",
  "LinkedIn Lead Gen Scraper using Selenium + FastAPI",
  "Interactive Generative Art NFT Gallery with p5.js",
  "Real-time Dashboard with Bootstrap and SQL Analytics"
];