import React from 'react';
import { ProjectTask } from '../types';
import { WORKER_ARMY, C_SUITE } from '../constants';

interface GanttChartProps {
  tasks: ProjectTask[];
}

export const GanttChart: React.FC<GanttChartProps> = ({ tasks }) => {
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  if (safeTasks.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-yellow-500/20 border border-yellow-500/5 bg-black/20 rounded-lg p-10 text-center">
        <div className="w-16 h-16 border border-yellow-500/10 rounded-full flex items-center justify-center mb-4 animate-pulse">
           <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="10" x2="21" y2="10"></line><line x1="9" y1="4" x2="9" y2="22"></line></svg>
        </div>
        <p className="text-[10px] font-black tracking-widest uppercase">Operational Plan Pending...</p>
        <p className="text-[9px] opacity-40 mt-2">Initialize Swarm Protocol to generate timeline</p>
      </div>
    );
  }

  // Calculate total timeline width
  const maxTime = Math.max(...safeTasks.map(t => (t.startOffset || 0) + (t.duration || 1)), 10) || 10;
  const ALL_AGENTS = [...C_SUITE, ...WORKER_ARMY];

  return (
    <div className="w-full h-full flex flex-col bg-black/30 p-2 rounded border border-yellow-500/10">
      <div className="flex justify-between items-center mb-4 px-4 py-2 bg-yellow-500/5 border-b border-yellow-500/10">
        <span className="text-[10px] font-black text-yellow-500 uppercase flex items-center gap-2 tracking-[0.2em]">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10"></line><line x1="18" y1="20" x2="18" y2="4"></line><line x1="6" y1="20" x2="6" y2="16"></line></svg>
          Resource Allocation Grid
        </span>
        <span className="text-[9px] text-yellow-500/40 uppercase font-mono">{maxTime} CYCLES</span>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar pr-2 relative">
        <div className="min-w-[500px]">
          {/* Timeline header */}
          <div className="flex border-b border-white/5 mb-4 pb-1 sticky top-0 bg-black/90 z-20">
            <div className="w-32 shrink-0 border-r border-white/5 mr-4 text-[9px] font-bold text-yellow-500/40 uppercase px-2">Operator</div>
            <div className="flex-1 flex relative h-4">
              {[...Array(Math.floor(maxTime) + 1)].map((_, i) => (
                <div key={i} className="absolute h-full border-l border-white/5 text-[8px] text-yellow-500/20 pl-1" style={{ left: `${(i / maxTime) * 100}%` }}>
                  {i}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pb-8">
            {safeTasks.map((task) => {
              const agent = ALL_AGENTS.find(a => a.id === task.assignedAgentId) || { name: 'UNKNOWN', icon: '❓' };
              const leftPercent = ((task.startOffset || 0) / maxTime) * 100;
              const widthPercent = ((task.duration || 1) / maxTime) * 100;

              let statusColor = "bg-white/5 border-white/10 text-white/30";
              let glow = "";
              
              if (task.status === 'in-progress') {
                statusColor = "bg-yellow-500 text-black border-yellow-500 font-bold";
                glow = "shadow-[0_0_15px_rgba(234,179,8,0.4)] animate-pulse";
              } else if (task.status === 'completed') {
                statusColor = "bg-green-500/20 border-green-500/40 text-green-400 font-bold";
              } else if (task.status === 'failed') {
                statusColor = "bg-red-500/20 border-red-500/40 text-red-500";
              }

              return (
                <div key={task.id} className="flex items-center group">
                  <div className="w-32 shrink-0 flex items-center gap-2 border-r border-white/5 mr-4 px-2">
                    <span className="text-sm shrink-0">{agent.icon}</span>
                    <span className="text-[9px] font-black text-white/60 truncate uppercase tracking-tighter">{agent.name}</span>
                  </div>
                  <div className="flex-1 relative h-6 bg-white/[0.02] rounded-full border border-white/5 overflow-hidden">
                    <div 
                      className={`absolute top-0 bottom-0 border rounded-full flex items-center px-3 transition-all duration-700 ${statusColor} ${glow}`}
                      style={{ left: `${leftPercent}%`, width: `${Math.max(widthPercent, 2)}%` }}
                    >
                      <span className="text-[8px] truncate block font-mono uppercase tracking-widest">
                        {task.status === 'in-progress' ? '>>> ' : ''}
                        {task.title}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
