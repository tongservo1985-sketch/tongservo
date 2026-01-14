
import React, { useState, useEffect, useRef } from 'react';
import { 
  TerminalIcon, 
  CpuIcon, 
  BriefcaseIcon, 
  ActivityIcon, 
  CheckCircleIcon, 
  RefreshCwIcon,
  GithubIcon,
  Volume2Icon,
  VolumeXIcon,
  CodeIcon,
  EyeIcon,
  XIcon,
  HelpIcon,
  InfoIcon
} from './components/Icons';
import { GanttChart } from './components/GanttChart';
import { AgentNetworkVisualizer } from './components/AgentNetworkVisualizer';
import { ArtifactViewer } from './components/ArtifactViewer';
import { MissionStatusReport } from './components/MissionStatusReport';
import { 
  AgentProfile, 
  AgentRole, 
  LogEntry, 
  MarketTrend, 
  ProcessingState, 
  ProjectTask 
} from './types';
import { C_SUITE, WORKER_ARMY } from './constants';
import { 
  generateMarketTrend, 
  getCEODecision, 
  getPMPlan, 
  executeAgentTask,
  generateSpeech
} from './services/geminiService';
import { 
  createGitHubRepo, 
  updateRepoReadme, 
  uploadFile, 
  parseArtifacts,
  generateMarkdownReport,
  getAuthenticatedUser
} from './services/githubService';

const App = () => {
  // --- CORE STATE ---
  const [processingState, setProcessingState] = useState<ProcessingState>('idle');
  const [marketTrend, setMarketTrend] = useState<MarketTrend | null>(null);
  const [ceoVision, setCeoVision] = useState<{vision: string, kpis: string[]} | null>(null);
  const [projectTasks, setProjectTasks] = useState<ProjectTask[]>([]);
  const [activeAgents, setActiveAgents] = useState<Set<string>>(new Set());
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [totalTokens, setTotalTokens] = useState(0);

  // --- CONFIG STATE ---
  const [githubToken, setGithubToken] = useState("");
  const [githubMode, setGithubMode] = useState<'create' | 'update'>('create');
  const [customRepoName, setCustomRepoName] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  
  // --- UI STATE ---
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [showArtifactViewer, setShowArtifactViewer] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);

  const logsEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Sync Repo Name automatically when a trend is generated
  useEffect(() => {
    if (marketTrend?.projectName) {
      setCustomRepoName(marketTrend.projectName);
      addLog({ 
        agentName: 'SYSTEM', 
        role: AgentRole.WORKER, 
        message: `Deployment target updated: ${marketTrend.projectName}`, 
        type: 'info' 
      });
    }
  }, [marketTrend]);

  const addLog = (entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    setLogs(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), timestamp: new Date().toLocaleTimeString(), ...entry }].slice(-40));
  };

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [logs]);

  // Enhanced speak function to handle raw PCM from Gemini TTS correctly
  const speak = async (text: string) => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') await ctx.resume();
      
      const audioData = await generateSpeech(text);
      if (audioData) {
        const binaryString = atob(audioData);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        
        const dataInt16 = new Int16Array(bytes.buffer);
        const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
        const channelData = buffer.getChannelData(0);
        
        for (let i = 0; i < dataInt16.length; i++) {
          channelData[i] = dataInt16[i] / 32768.0;
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start();
        
        // Wait slightly for audio to start or provide gapless experience
        return new Promise(resolve => {
           source.onended = resolve;
           // If we don't want to wait for the whole speech, we can resolve immediately
           // But for sequential reporting, waiting is better.
        });
      }
    } catch (e) { 
      console.warn("Audio feedback error", e); 
    }
  };

  const startSimulation = async () => {
    if (processingState !== 'idle' && processingState !== 'finished') return;
    setProcessingState('analyzing_market');
    setLogs([]); 
    setProjectTasks([]); 
    setUploadStatus("");
    setMarketTrend(null); // Reset trend to trigger the auto-naming useEffect later
    
    await speak("เริ่มต้นระบบปฏิบัติการอัจฉริยะ กำลังรวบรวมข้อมูลและวิเคราะห์แนวโน้มตลาด");
    try {
      addLog({ agentName: 'SYSTEM', role: AgentRole.WORKER, message: "Initiating market intelligence scan...", type: 'info' });
      const trend = await generateMarketTrend();
      setMarketTrend(trend);
      addLog({ agentName: 'SYSTEM', role: AgentRole.WORKER, message: `Market Insight: ${trend.trend}`, type: 'success' });

      setProcessingState('c_suite_planning');
      setActiveAgents(new Set(['ceo-01']));
      await speak("วิเคราะห์เสร็จสิ้น ส่งต่อข้อมูลให้คณะผู้บริหารเพื่อกำหนดวิสัยทัศน์ทางธุรกิจ");
      const vision = await getCEODecision(trend);
      setCeoVision(vision);
      addLog({ agentName: 'CEO', role: AgentRole.CEO, message: "Strategy established.", type: 'success' });
      await speak(`CEO กำหนดวิสัยทัศน์แล้ว: ${vision.vision.substring(0, 40)}`);

      setProcessingState('delegating');
      setActiveAgents(new Set(['ceo-01', 'pm-01', 'arch-01']));
      await speak("กำลังวางแผนยุทธวิธีและมอบหมายงานให้หน่วยปฏิบัติการกองทัพเอไอ");
      const plan = await getPMPlan(vision.vision, vision.kpis);
      setProjectTasks(plan);
      addLog({ agentName: 'PM', role: AgentRole.PM, message: `Operational plan with ${plan.length} phases confirmed.`, type: 'info' });
      await speak("แผนปฏิบัติการพร้อมแล้ว เริ่มต้นการทำงานตามภารกิจหลัก");

      setProcessingState('executing');
      await runExecutionLoop(plan, vision.vision);
    } catch (e: any) {
      addLog({ agentName: 'SYSTEM', role: AgentRole.WORKER, message: `CRITICAL FAILURE: ${e.message}`, type: 'error' });
      setProcessingState('finished');
      await speak("เกิดข้อผิดพลาดรุนแรงในการปฏิบัติการ ระบบปิดตัวลงเพื่อความปลอดภัย");
    }
  };

  const runExecutionLoop = async (tasks: ProjectTask[], vision: string) => {
    const updated = [...tasks];
    for (let i = 0; i < updated.length; i++) {
      const task = updated[i];
      const agent = [...C_SUITE, ...WORKER_ARMY].find(a => a.id === task.assignedAgentId);
      if (!agent) continue;

      task.status = 'in-progress';
      setProjectTasks([...updated]);
      setActiveAgents(prev => new Set(prev).add(agent.id));
      
      addLog({ agentName: agent.name, role: agent.role, message: `Mission: ${task.title}`, type: 'thinking' });
      await speak(`เอเจนท์ ${agent.name} กำลังดำเนินการภารกิจ: ${task.title}`);

      try {
        const out = await executeAgentTask(agent, task, vision, updated);
        task.status = 'completed'; 
        task.output = out;
        setTotalTokens(prev => prev + Math.ceil(out.length / 3));
        addLog({ agentName: agent.name, role: agent.role, message: `Success: Mission objective achieved.`, type: 'success' });
      } catch (e: any) { 
        task.status = 'failed';
        addLog({ agentName: agent.name, role: agent.role, message: `Failure: ${e.message}`, type: 'error' });
        await speak(`ภารกิจล้มเหลวโดยเอเจนท์ ${agent.name}`);
      }

      setProjectTasks([...updated]);
      setActiveAgents(prev => {
        const n = new Set(prev);
        if (agent.role === AgentRole.WORKER) n.delete(agent.id);
        return n;
      });
      // Small delay between agents for natural pacing
      await new Promise(r => setTimeout(r, 800));
    }
    setProcessingState('finished');
    await speak("ปฏิบัติการเสร็จสมบูรณ์ กองทัพเอไอทำภารกิจสำเร็จลุล่วงทุกขั้นตอน");
  };

  const handleDeploy = async () => {
    if (!githubToken) {
       setShowSettings(true);
       return alert("Please configure GitHub Access Token in settings first.");
    }
    if (!customRepoName) return alert("Requires Repository Name");
    
    setIsUploading(true); 
    setUploadStatus("CONNECTING TO GITHUB...");
    await speak("เริ่มกระบวนการจัดส่งซอร์สโค้ดไปยังคลาวด์ กิ๊ตฮับ");
    
    try {
      addLog({ agentName: 'DEVOPS', role: AgentRole.WORKER, message: `Initiating GitHub deployment to ${customRepoName}...`, type: 'info' });
      const user = await getAuthenticatedUser(githubToken);
      const repo = githubMode === 'create' 
        ? await createGitHubRepo(githubToken, customRepoName, `AI Swarm Project: ${marketTrend?.trend}`) 
        : { name: customRepoName, owner: { login: user.login }, html_url: `https://github.com/${user.login}/${customRepoName}` };

      const files = parseArtifacts(projectTasks);
      if (files.length === 0) throw new Error("No artifacts found to deploy. Ensure simulation completed.");

      for (const f of files) {
        setUploadStatus(`PUSHING: ${f.name}...`);
        await uploadFile(githubToken, repo.owner.login, repo.name, f.name, f.content);
      }
      const report = generateMarkdownReport(marketTrend!, ceoVision!, projectTasks);
      await updateRepoReadme(githubToken, repo.owner.login, repo.name, report);
      
      setUploadStatus("DEPLOYMENT SUCCESSFUL");
      await speak("จัดส่งโค้ดสำเร็จ ปฏิบัติการกิ๊ตฮับเสร็จสมบูรณ์");
      addLog({ agentName: 'DEVOPS', role: AgentRole.WORKER, message: `Deployment to ${repo.html_url} successful!`, type: 'success' });
      window.open(repo.html_url, '_blank');
    } catch (e: any) { 
      setUploadStatus(`ERROR: ${e.message}`);
      addLog({ agentName: 'DEVOPS', role: AgentRole.WORKER, message: `Deployment Error: ${e.message}`, type: 'error' });
      await speak("เกิดข้อผิดพลาดในการจัดส่งโค้ด โปรดตรวจสอบโทเค็นและชื่อพื้นที่เก็บข้อมูล");
    } finally { 
      setIsUploading(false); 
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-yellow-500 font-mono flex flex-col relative overflow-hidden text-[13px]">
      <div className="absolute inset-0 scanline opacity-5 pointer-events-none z-50"></div>
      
      <ArtifactViewer isOpen={showArtifactViewer} onClose={() => setShowArtifactViewer(false)} tasks={projectTasks} projectName={marketTrend?.projectName} />

      {/* Settings Sidebar Overlay */}
      {showSettings && (
        <div className="fixed inset-0 z-[110] flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSettings(false)}></div>
          <div className="w-[400px] h-full bg-[#0a0a0a] border-l border-yellow-500/20 p-8 shadow-2xl relative animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="flex justify-between items-center mb-10 shrink-0">
              <h2 className="text-sm font-black tracking-widest uppercase flex items-center gap-2">
                <CpuIcon className="w-5 h-5" /> 
                System Configuration
              </h2>
              <button onClick={() => setShowSettings(false)} className="text-yellow-500/40 hover:text-yellow-500"><XIcon className="w-5 h-5" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-8 pr-2">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase font-bold text-yellow-500/60">GitHub Access Token</label>
                  <a href="https://github.com/settings/tokens/new" target="_blank" className="text-[9px] text-blue-400 hover:underline flex items-center gap-1">
                    <HelpIcon className="w-3 h-3" /> Get Token
                  </a>
                </div>
                <input type="password" placeholder="ghp_xxxxxxxxxxxx" className="w-full bg-black border border-yellow-500/20 rounded px-3 py-2 outline-none focus:border-yellow-500 text-white" value={githubToken} onChange={e => setGithubToken(e.target.value)} />
                <div className="bg-yellow-500/5 border border-yellow-500/10 p-3 rounded text-[10px] text-yellow-500/40 leading-relaxed">
                   <p className="font-bold text-yellow-500/60 mb-1 flex items-center gap-1"><InfoIcon className="w-3 h-3" /> Guide:</p>
                   1. Use a <strong>Personal Access Token (Classic)</strong>.<br/>
                   2. Ensure the <strong>'repo'</strong> scope is checked.<br/>
                   3. Copy and paste it here to enable Cloud Deployment.
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase font-bold text-yellow-500/60">Target Repository Name</label>
                  {marketTrend?.projectName && <span className="text-[8px] bg-yellow-500/10 text-yellow-500 px-1.5 py-0.5 rounded border border-yellow-500/20">AUTO-SYNCED</span>}
                </div>
                <input type="text" placeholder="my-ai-swarm-project" className="w-full bg-black border border-yellow-500/20 rounded px-3 py-2 outline-none focus:border-yellow-500 text-white font-bold" value={customRepoName} onChange={e => setCustomRepoName(e.target.value)} />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] uppercase font-bold text-yellow-500/60">Deployment Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setGithubMode('create')} className={`px-2 py-3 rounded border text-[10px] font-black tracking-widest transition-all ${githubMode === 'create' ? 'bg-yellow-500 text-black border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'border-yellow-500/10 opacity-40 hover:opacity-100'}`}>CREATE NEW</button>
                  <button onClick={() => setGithubMode('update')} className={`px-2 py-3 rounded border text-[10px] font-black tracking-widest transition-all ${githubMode === 'update' ? 'bg-yellow-500 text-black border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'border-yellow-500/10 opacity-40 hover:opacity-100'}`}>UPDATE EXISTING</button>
                </div>
              </div>

              <div className="pt-8 border-t border-yellow-500/5">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-yellow-500/40 mb-4">Neural Audio Settings</h3>
                <button onClick={() => setAudioEnabled(!audioEnabled)} className="w-full flex items-center justify-between px-4 py-3 bg-white/5 rounded hover:bg-white/10 transition-all border border-white/5">
                   <span className="text-[10px] font-bold">Operation Reporting</span>
                   {audioEnabled ? <Volume2Icon className="w-4 h-4 text-green-500" /> : <VolumeXIcon className="w-4 h-4 text-red-500" />}
                </button>
              </div>
            </div>
            
            <div className="pt-6 mt-6 border-t border-yellow-500/10 shrink-0">
               <button onClick={() => setShowSettings(false)} className="w-full py-4 bg-yellow-500 text-black font-black uppercase tracking-widest hover:bg-yellow-400 transition-all">
                  Apply Configuration
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Header */}
      <header className="h-20 border-b border-yellow-500/20 bg-black/60 backdrop-blur-xl flex items-center justify-between px-10 z-50 shadow-[0_4px_30px_rgba(0,0,0,0.5)] shrink-0">
        <div className="flex items-center gap-8">
          <div className="w-12 h-12 bg-yellow-500 text-black flex items-center justify-center font-black text-2xl rounded-xl shadow-[0_0_20px_#eab308]">SW</div>
          <div className="space-y-1">
            <h1 className="text-xl font-black tracking-[0.25em] text-white uppercase leading-none">AI SOFTWARE ARMY</h1>
            <div className="flex items-center gap-4">
              <span className={`w-2.5 h-2.5 rounded-full ${processingState === 'idle' ? 'bg-red-600 shadow-[0_0_10px_red]' : 'bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]'}`}></span>
              <span className="text-[10px] text-yellow-500/50 font-bold uppercase tracking-widest">Protocol: {processingState.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <button onClick={() => setShowSettings(true)} className={`flex items-center gap-2 px-4 py-2 border rounded hover:bg-yellow-500/5 transition-all ${githubToken ? 'border-green-500/40 text-green-500' : 'border-yellow-500/20'}`}>
            <GithubIcon className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-widest">{githubToken ? 'GITHUB_LINKED' : 'LINK_GITHUB'}</span>
          </button>
          
          <button onClick={setAudioEnabled.bind(null, !audioEnabled)} className={`p-3 border rounded-full transition-all ${audioEnabled ? 'border-yellow-500/40 bg-yellow-500/10' : 'border-white/10 opacity-30'}`}>
            {audioEnabled ? <Volume2Icon className="w-5 h-5" /> : <VolumeXIcon className="w-5 h-5" />}
          </button>
          
          <button onClick={startSimulation} disabled={processingState !== 'idle' && processingState !== 'finished'} className="px-10 py-4 bg-yellow-500 text-black font-black text-sm hover:scale-105 active:scale-95 disabled:opacity-30 transition-all shadow-[0_0_30px_rgba(234,179,8,0.5)] uppercase tracking-widest">
            Execute Swarm
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Diagnostic Panel */}
        <aside className="w-[440px] border-r border-yellow-500/10 flex flex-col bg-black/40 backdrop-blur-md shrink-0">
          <MissionStatusReport state={processingState} />
          
          <div className="flex-1 flex flex-col min-h-0 border-t border-yellow-500/10">
            <div className="p-5 border-b border-yellow-500/5 bg-yellow-500/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TerminalIcon className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">Diagnostic Terminal</span>
              </div>
              <span className="text-[8px] opacity-30">PROTOTYPE REV.01.3</span>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar font-mono">
              {logs.length === 0 && (
                <div className="h-full flex items-center justify-center text-[10px] text-yellow-500/20 italic">Awaiting operational initialization...</div>
              )}
              {logs.map(log => (
                <div key={log.id} className="animate-in fade-in slide-in-from-left-4 duration-500">
                  <div className="flex justify-between text-[8px] opacity-40 mb-2">
                    <span className="uppercase">{log.agentName}</span>
                    <span>{log.timestamp}</span>
                  </div>
                  <div className={`text-[11px] leading-relaxed flex gap-3 ${log.type === 'success' ? 'text-green-400' : log.type === 'error' ? 'text-red-500' : 'text-yellow-500/80'}`}>
                    <span className="opacity-30 tracking-tighter">[{log.type.charAt(0).toUpperCase()}]</span>
                    <span className="flex-1">{log.message}</span>
                  </div>
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </div>

          <div className="p-8 bg-black/60 border-t border-yellow-500/10 grid grid-cols-2 gap-8 shrink-0">
            <div className="space-y-2">
              <div className="text-[9px] font-black opacity-30 uppercase tracking-widest">Neural Complexity</div>
              <div className="text-2xl font-black text-white">{(activeAgents.size * 18.5).toFixed(1)}%</div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-yellow-500 transition-all duration-1000" style={{ width: `${activeAgents.size * 18.5}%` }}></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-[9px] font-black opacity-30 uppercase tracking-widest">Cognitive Load</div>
              <div className="text-2xl font-black text-white">{totalTokens.toLocaleString()}</div>
              <div className="text-[8px] text-yellow-500/40 uppercase">Tokens Consumed</div>
            </div>
          </div>
        </aside>

        {/* Tactical Map */}
        <section className="flex-1 relative bg-black flex flex-col min-w-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(234,179,8,0.06),transparent)] pointer-events-none"></div>
          {marketTrend && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 z-10 px-10 py-4 bg-black/80 border border-yellow-500/20 rounded-xl backdrop-blur-2xl shadow-2xl flex items-center gap-6 border-l-4 border-l-yellow-500 animate-in fade-in zoom-in duration-500 max-w-[90%]">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-ping shrink-0"></div>
              <div>
                <div className="text-[8px] opacity-40 uppercase tracking-[0.3em] mb-1">Active Mission Directive</div>
                <div className="text-sm font-black tracking-widest text-white uppercase truncate">{marketTrend.trend}</div>
              </div>
            </div>
          )}
          
          <div className="flex-1">
             <AgentNetworkVisualizer activeAgents={activeAgents} tasks={projectTasks} />
          </div>

          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-8 z-20">
            <button onClick={() => setShowArtifactViewer(true)} disabled={projectTasks.length === 0} className="flex items-center gap-4 px-10 py-4 bg-black border border-yellow-500/40 font-black text-xs hover:bg-yellow-500 hover:text-black hover:border-yellow-500 transition-all disabled:opacity-30 shadow-2xl group uppercase tracking-widest whitespace-nowrap">
              <CodeIcon className="w-5 h-5 group-hover:rotate-12 transition-transform" /> Repository Inspector
            </button>
            <button onClick={handleDeploy} disabled={isUploading || processingState !== 'finished'} className="flex items-center gap-4 px-10 py-4 bg-green-950/20 border border-green-500/40 text-green-400 font-black text-xs hover:bg-green-500 hover:text-black transition-all disabled:opacity-30 shadow-2xl group uppercase tracking-widest whitespace-nowrap">
              {isUploading ? <RefreshCwIcon className="w-5 h-5 animate-spin" /> : <GithubIcon className="w-5 h-5 group-hover:scale-110 transition-transform" />}
              {isUploading ? 'Pushing Data...' : 'Relocate to GitHub'}
            </button>
          </div>

          {uploadStatus && (
            <div className="absolute bottom-32 left-1/2 -translate-x-1/2 bg-black border border-yellow-500/40 px-8 py-3 text-[10px] font-bold rounded-lg animate-pulse backdrop-blur-md shadow-2xl z-30 whitespace-nowrap">
              <span className="opacity-50 mr-2 uppercase">Network Status:</span> {uploadStatus}
            </div>
          )}
        </section>

        {/* Operations Sidebar */}
        <aside className="w-[560px] border-l border-yellow-500/10 flex flex-col bg-black/40 backdrop-blur-md shrink-0">
          <div className="p-5 border-b border-yellow-500/10 bg-yellow-500/5 flex items-center gap-3">
            <ActivityIcon className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em]">Deployment Mission Timeline</span>
          </div>
          <div className="flex-1 overflow-hidden p-6">
            <GanttChart tasks={projectTasks} />
          </div>

          {ceoVision && (
            <div className="p-10 border-t border-yellow-500/10 bg-black/60 shrink-0">
              <div className="text-[10px] font-black text-white/40 mb-6 tracking-[0.3em] uppercase flex items-center gap-3">
                <div className="w-4 h-px bg-yellow-500/30"></div> Strategy KPI targets
              </div>
              <div className="grid grid-cols-2 gap-4">
                {ceoVision.kpis.map((kpi, i) => (
                  <div key={i} className="flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 duration-700" style={{ animationDelay: `${i*100}ms` }}>
                    <CheckCircleIcon className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                    <span className="text-[10px] font-bold leading-tight text-yellow-500/70">{kpi}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};

export default App;
