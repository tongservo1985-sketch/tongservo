import { MarketTrend, ProjectTask } from "../types";

export interface VirtualFile {
  name: string;
  content: string;
  language: string;
  agent: string;
}

export const parseArtifacts = (tasks: ProjectTask[]): VirtualFile[] => {
  const extractedFiles: VirtualFile[] = [];
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  
  safeTasks.forEach(task => {
    if (!task || !task.output || task.status !== 'completed') return;

    // Use a more robust split mechanism that isn't fooled by leading/trailing text
    const chunks = task.output.split(/###\s+/);
    
    chunks.forEach(chunk => {
      const trimmedChunk = chunk.trim();
      if (!trimmedChunk) return;

      const lines = trimmedChunk.split(/\r?\n/);
      const filename = lines[0].trim().replace(/^['"]|['"]$/g, ""); // Remove potential quotes
      
      // Look for the code block specifically within this chunk
      const codeMatch = /```[a-zA-Z0-9#+]*\s*([\s\S]*?)```/.exec(trimmedChunk);
      
      if (filename && filename.includes('.') && codeMatch) {
        extractedFiles.push({
          name: filename,
          content: codeMatch[1].trim(),
          language: 'code',
          agent: task.assignedAgentId
        });
      }
    });
  });
  
  return extractedFiles;
};

export const generateMarkdownReport = (
  trend: MarketTrend,
  vision: { vision: string; kpis: string[] },
  tasks: ProjectTask[]
): string => {
  let md = `# ${trend?.trend || 'AI Generated Swarm Project'}\n\n`;
  md += `> **Project Identity:** ${trend?.projectName || 'unnamed'}\n`;
  md += `> **System State:** Deployment Successful\n\n`;

  md += `## 🎯 Mission Vision\n${vision?.vision || 'N/A'}\n\n`;
  
  md += `## 📊 Core Performance Metrics\n`;
  (vision?.kpis || []).forEach(kpi => md += `- ${kpi}\n`);
  md += `\n`;

  md += `## 🛠️ Tactical Execution Log\n`;
  md += `| Deployment Step | Responsible Agent | Outcome |\n|---|---|---|\n`;
  tasks.forEach(t => {
    md += `| ${t.title} | ${t.assignedAgentId} | ${t.status.toUpperCase()} |\n`;
  });

  return md;
};

export const getAuthenticatedUser = async (token: string) => {
  if (!token) throw new Error("GitHub Token required for this action.");
  const res = await fetch('https://api.github.com/user', {
    headers: { 
      'Authorization': `token ${token.trim()}`, 
      'Accept': 'application/vnd.github.v3+json' 
    }
  });
  if (res.status === 401) throw new Error("GitHub Authentication Failed: Invalid Token.");
  if (!res.ok) throw new Error(`GitHub API Error: ${res.statusText}`);
  return res.json();
};

export const createGitHubRepo = async (token: string, name: string, description: string) => {
  const res = await fetch('https://api.github.com/user/repos', {
    method: 'POST',
    headers: { 
      'Authorization': `token ${token.trim()}`, 
      'Content-Type': 'application/json' 
    },
    body: JSON.stringify({ name, description, auto_init: true })
  });
  if (res.status === 422) throw new Error(`GitHub: Repository name '${name}' already exists.`);
  if (!res.ok) {
    const err = await res.json();
    throw new Error(`GitHub Repo Creation Failed: ${err.message || res.statusText}`);
  }
  return res.json();
};

export const uploadFile = async (token: string, owner: string, repo: string, path: string, content: string) => {
  let sha = undefined;
  try {
    const getRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
       headers: { 'Authorization': `token ${token.trim()}` }
    });
    if (getRes.ok) {
       const data = await getRes.json();
       sha = data.sha;
    }
  } catch (e) {
    // File likely doesn't exist, proceed to create
  }

  const base64 = btoa(unescape(encodeURIComponent(content)));
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: { 
      'Authorization': `token ${token.trim()}`, 
      'Content-Type': 'application/json' 
    },
    body: JSON.stringify({ message: `SWARM_SYNC: Update ${path}`, content: base64, sha })
  });
  
  if (!res.ok) {
    const err = await res.json();
    throw new Error(`Failed to upload ${path}: ${err.message}`);
  }
  return true;
};

export const updateRepoReadme = async (token: string, owner: string, repo: string, content: string) => {
  return uploadFile(token, owner, repo, 'README.md', content);
};