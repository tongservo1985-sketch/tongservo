import React from 'react';
import { ProcessingState } from '../types';
import { CheckCircleIcon, ActivityIcon } from './Icons';

interface MissionStatusReportProps {
  state: ProcessingState;
}

export const MissionStatusReport: React.FC<MissionStatusReportProps> = ({ state }) => {
  const steps = [
    {
      id: 'analyzing_market',
      label: 'INTELLIGENCE_GATHERING',
      description: 'Market trend analysis & opportunities',
      states: ['analyzing_market']
    },
    {
      id: 'c_suite_planning',
      label: 'STRATEGIC_COMMAND',
      description: 'Vision definition & KPIs set',
      states: ['c_suite_planning']
    },
    {
      id: 'delegating',
      label: 'OPERATIONAL_DESIGN',
      description: 'Architecture & task delegation',
      states: ['delegating']
    },
    {
      id: 'executing',
      label: 'TACTICAL_EXECUTION',
      description: 'Agent swarm mission execution',
      states: ['executing']
    },
    {
      id: 'finished',
      label: 'DEPLOYMENT_READY',
      description: 'Final review & GitHub release',
      states: ['finished']
    }
  ];

  const getStatus = (stepStates: string[], stepIndex: number) => {
    const currentStateIndex = steps.findIndex(s => s.states.includes(state));
    if (state === 'idle') return 'pending';
    if (stepStates.includes(state)) return 'active';
    if (currentStateIndex > stepIndex || state === 'finished') return 'completed';
    return 'pending';
  };

  return (
    <div className="p-8 border-b border-yellow-500/10">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-[10px] font-black text-white tracking-[0.3em] uppercase flex items-center gap-3">
          <ActivityIcon className="w-4 h-4 text-yellow-500" />
          SWARM_STATUS_REPORT
        </h2>
        <span className="text-[8px] text-yellow-500/30 font-bold">REV.01.2</span>
      </div>

      <div className="space-y-6">
        {steps.map((step, index) => {
          const status = getStatus(step.states, index);
          return (
            <div key={step.id} className="relative flex items-start gap-4">
              {index < steps.length - 1 && (
                <div className={`absolute left-3 top-7 w-[1px] h-8 ${status === 'completed' ? 'bg-yellow-500' : 'bg-yellow-500/10'}`} />
              )}
              
              <div className={`mt-1 shrink-0 w-6 h-6 rounded-full border flex items-center justify-center z-10 transition-all duration-500 ${
                status === 'completed' ? 'bg-yellow-500 border-yellow-500 text-black' :
                status === 'active' ? 'bg-yellow-500/10 border-yellow-500 text-yellow-500 animate-pulse' :
                'border-yellow-500/20 text-yellow-500/20'
              }`}>
                {status === 'completed' ? <CheckCircleIcon className="w-3.5 h-3.5" /> : <span className="text-[10px] font-black">{index + 1}</span>}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className={`text-[10px] font-black tracking-widest ${status === 'pending' ? 'text-yellow-500/20' : 'text-white'}`}>
                    {step.label}
                  </h3>
                </div>
                <p className={`text-[9px] font-medium leading-tight mt-1 ${status === 'pending' ? 'text-yellow-500/5' : 'text-yellow-500/40'}`}>
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
