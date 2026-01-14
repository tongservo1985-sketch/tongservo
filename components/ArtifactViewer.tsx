import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import { ProjectTask } from '../types';
import { parseArtifacts, VirtualFile } from '../services/githubService';
import { 
  FileIcon, 
  CodeIcon, 
  DownloadIcon, 
  XIcon, 
  CopyIcon,
  CheckCircleIcon,
  TerminalIcon
} from './Icons';

interface ArtifactViewerProps {
  tasks: ProjectTask[];
  projectName?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ArtifactViewer: React.FC<ArtifactViewerProps> = ({ 
  tasks, 
  projectName = "ai-project", 
  isOpen, 
  onClose 
}) => {
  const [files, setFiles] = useState<VirtualFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<VirtualFile | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const extracted = parseArtifacts(tasks);
      setFiles(extracted);
      if (extracted.length > 0 && !selectedFile) setSelectedFile(extracted[0]);
    }
  }, [isOpen, tasks]);

  const downloadZip = async () => {
    const zip = new JSZip();
    files.forEach(f => zip.file(f.name, f.content));
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName}_source.zip`;
    a.click();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 md:p-12">
      <div className="bg-[#0a0a0a] border border-yellow-500/30 w-full h-full rounded-xl overflow-hidden flex flex-col shadow-[0_0_80px_rgba(0,0,0,0.8)]">
        
        {/* IDE Header */}
        <div className="h-14 bg-black/80 border-b border-yellow-500/10 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
            </div>
            <div className="h-4 w-px bg-yellow-500/20 mx-2"></div>
            <TerminalIcon className="w-4 h-4 text-yellow-500/60" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-500/80">ARTIFACT_EXPLORER_V2.0</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={downloadZip} className="flex items-center gap-2 px-4 py-1.5 bg-yellow-500 text-black text-[10px] font-black rounded hover:bg-yellow-400 transition-all">
              <DownloadIcon className="w-3.5 h-3.5" /> DOWNLOAD_ZIP
            </button>
            <button onClick={onClose} className="p-2 text-yellow-500/40 hover:text-yellow-500 transition-colors">
              <XIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* File Sidebar */}
          <div className="w-72 border-r border-yellow-500/5 bg-black/40 flex flex-col">
            <div className="p-4 border-b border-yellow-500/5 text-[9px] font-bold text-yellow-500/40 uppercase tracking-widest">Workspace</div>
            <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
              {files.length > 0 ? files.map((file, i) => (
                <button 
                  key={i} 
                  onClick={() => setSelectedFile(file)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded text-[10px] font-bold transition-all mb-1 ${selectedFile === file ? 'bg-yellow-500 text-black shadow-lg' : 'text-yellow-500/60 hover:bg-yellow-500/5'}`}
                >
                  <FileIcon className="w-3.5 h-3.5" />
                  <span className="truncate">{file.name}</span>
                </button>
              )) : (
                <div className="p-8 text-center text-[10px] text-yellow-500/20 italic">No files generated yet...</div>
              )}
            </div>
          </div>

          {/* Code Area */}
          <div className="flex-1 bg-black/60 flex flex-col relative">
            {selectedFile ? (
              <>
                <div className="flex justify-between items-center px-6 py-2 border-b border-yellow-500/5 bg-yellow-500/2">
                  <span className="text-[10px] text-white/40 font-mono italic">{selectedFile.name}</span>
                  <button 
                    onClick={() => { navigator.clipboard.writeText(selectedFile.content); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                    className="flex items-center gap-2 text-[9px] text-yellow-500/40 hover:text-yellow-500 font-bold"
                  >
                    {copied ? <CheckCircleIcon className="w-3 h-3" /> : <CopyIcon className="w-3 h-3" />}
                    {copied ? 'COPIED' : 'COPY_CODE'}
                  </button>
                </div>
                <div className="flex-1 overflow-auto p-8 font-mono text-[12px] leading-relaxed custom-scrollbar">
                  <pre className="text-yellow-500/80 whitespace-pre-wrap"><code>{selectedFile.content}</code></pre>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center opacity-10">
                <CodeIcon className="w-32 h-32 mb-4" />
                <p className="text-sm font-black tracking-widest">AWAITING_CONTENT</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
