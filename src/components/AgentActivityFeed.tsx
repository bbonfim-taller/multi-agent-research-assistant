/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { Bot, Search, FileText, ClipboardCheck, ArrowRight, Zap, RefreshCw } from 'lucide-react';
import { AgentRole } from '../types.js';

interface AgentActivityFeedProps {
  isLoading: boolean;
  activeAgent: AgentRole | null;
  loadingPhase: string;
  totalSteps: number;
}

export default function AgentActivityFeed({
  isLoading,
  activeAgent,
  loadingPhase,
  totalSteps,
}: AgentActivityFeedProps) {
  const agents = [
    {
      role: 'Researcher' as AgentRole,
      name: 'Researcher Agent',
      desc: 'Gathers raw facts & data points',
      icon: Search,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-500',
      borderColor: 'border-emerald-200',
      glowColor: 'shadow-emerald-500/20',
    },
    {
      role: 'Supervisor' as AgentRole,
      name: 'Supervisor Agent',
      desc: 'Orchestrates & synthesizes workflows',
      icon: Bot,
      color: 'bg-blue-600',
      textColor: 'text-blue-600',
      borderColor: 'border-blue-200',
      glowColor: 'shadow-blue-600/20',
    },
    {
      role: 'Writer' as AgentRole,
      name: 'Writer Agent',
      desc: 'Drafts elegant, cohesive reports',
      icon: FileText,
      color: 'bg-amber-500',
      textColor: 'text-amber-500',
      borderColor: 'border-amber-200',
      glowColor: 'shadow-amber-500/20',
    },
    {
      role: 'Reviewer' as AgentRole,
      name: 'Reviewer Agent',
      desc: 'Audits drafts for absolute quality',
      icon: ClipboardCheck,
      color: 'bg-indigo-500',
      textColor: 'text-indigo-500',
      borderColor: 'border-indigo-200',
      glowColor: 'shadow-indigo-500/20',
    },
  ];

  // Order of display: Researcher, Supervisor, Writer, Reviewer
  // Supervisor sits in the center structurally

  return (
    <div id="agent-activity-feed" className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 overflow-hidden">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-blue-50 rounded-lg">
            <Zap className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="font-sans font-semibold text-slate-950 text-base">Orchestration Diagram</h2>
            <p className="text-xs font-mono text-slate-500">Supervisor / Worker Coordination Pattern</p>
          </div>
        </div>
        {isLoading && (
          <div className="flex items-center space-x-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-mono font-medium animate-pulse">
            <RefreshCw className="h-3 w-3 animate-spin mr-1" />
            Active: {activeAgent || 'Supervisor'}
          </div>
        )}
      </div>

      {/* Grid of Agents */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
        {/* Connection Lines (Desktop-only visual) */}
        <div className="hidden md:block absolute top-1/2 left-0 right-0 h-0.5 bg-slate-100 -translate-y-1/2 z-0" />

        {agents.map((agent) => {
          const isActive = isLoading && (activeAgent === agent.role || (!activeAgent && agent.role === 'Supervisor'));
          const AgentIcon = agent.icon;

          return (
            <div
              key={agent.role}
              id={`agent-node-${agent.role.toLowerCase()}`}
              className={`relative z-10 bg-white rounded-xl border p-4 transition-all duration-300 ${
                isActive
                  ? `${agent.borderColor} shadow-lg ${agent.glowColor} scale-[1.03] ring-2 ring-offset-2 ${
                      agent.role === 'Supervisor' ? 'ring-blue-500/30' : 'ring-slate-500/10'
                    }`
                  : 'border-slate-100 shadow-sm hover:border-slate-200'
              }`}
            >
              {/* Active Pulse Animation */}
              {isActive && (
                <div className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${agent.color}`} />
                  <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${agent.color}`} />
                </div>
              )}

              <div className="flex items-center space-x-3 mb-2">
                <div className={`p-2.5 rounded-lg ${isActive ? `${agent.color} text-white` : 'bg-slate-50 text-slate-500'}`}>
                  <AgentIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className={`font-sans font-medium text-sm ${isActive ? 'text-slate-950 font-semibold' : 'text-slate-800'}`}>
                    {agent.name}
                  </h3>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                    {agent.role}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500 font-sans leading-relaxed mt-2">{agent.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Real-time Status Banner */}
      {isLoading ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start space-x-3"
        >
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-mono text-xs font-semibold mt-0.5">
            {totalSteps + 1}
          </div>
          <div className="flex-1">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-blue-600">
              System Running Workflow
            </p>
            <p className="text-sm font-sans text-slate-700 mt-1">{loadingPhase}</p>
            <div className="w-full bg-slate-200 h-1.5 rounded-full mt-3 overflow-hidden">
              <motion.div
                className="bg-blue-600 h-full"
                initial={{ width: '0%' }}
                animate={{ width: '92%' }}
                transition={{ duration: 15, ease: 'easeOut' }}
              />
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="mt-6 text-center text-xs text-slate-400 font-mono flex items-center justify-center space-x-2 bg-slate-50/50 rounded-xl py-2.5 border border-slate-100">
          <span>● Systems idle</span>
          <span className="text-slate-300">|</span>
          <span>Supervisor waiting for task input</span>
        </div>
      )}
    </div>
  );
}
