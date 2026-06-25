/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, Search, FileText, ClipboardCheck, Clock, ChevronDown, ChevronUp, CheckCircle, AlertCircle } from 'lucide-react';
import { AgentStep, AgentRole } from '../types.js';
import ReactMarkdown from 'react-markdown';

interface TaskHistoryProps {
  steps: AgentStep[];
}

const AGENT_CONFIGS = {
  Supervisor: {
    name: 'Supervisor',
    icon: Bot,
    colorClass: 'text-blue-600 bg-blue-50 border-blue-100',
    headerBg: 'bg-blue-50/50',
    titleColor: 'text-blue-900',
  },
  Researcher: {
    name: 'Researcher',
    icon: Search,
    colorClass: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    headerBg: 'bg-emerald-50/50',
    titleColor: 'text-emerald-900',
  },
  Writer: {
    name: 'Writer',
    icon: FileText,
    colorClass: 'text-amber-600 bg-amber-50 border-amber-100',
    headerBg: 'bg-amber-50/50',
    titleColor: 'text-amber-900',
  },
  Reviewer: {
    name: 'Reviewer',
    icon: ClipboardCheck,
    colorClass: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    headerBg: 'bg-indigo-50/50',
    titleColor: 'text-indigo-900',
  },
};

export default function TaskHistory({ steps }: TaskHistoryProps) {
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});

  const toggleStep = (id: string) => {
    setExpandedSteps((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const formatDuration = (ms?: number) => {
    if (ms === undefined) return '';
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const getStepHeaderSummary = (step: AgentStep) => {
    if (step.agent === 'Supervisor') {
      if (step.action === 'delegate') {
        return (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
            <span>Orchestrated step & delegated to</span>
            <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
              {step.targetWorker} Agent
            </span>
          </div>
        );
      }
      return <span className="text-xs text-blue-700 font-semibold font-mono">Completed final synthesis</span>;
    }

    if (step.agent === 'Reviewer') {
      const isApproved = step.output.includes('STATUS: APPROVED');
      return (
        <div className="flex items-center space-x-1.5 text-xs">
          <span className="text-slate-600">Reviewed the written draft:</span>
          {isApproved ? (
            <span className="flex items-center text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
              <CheckCircle className="h-3 w-3 mr-1" /> APPROVED
            </span>
          ) : (
            <span className="flex items-center text-rose-700 font-semibold bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100">
              <AlertCircle className="h-3 w-3 mr-1" /> REVISIONS REQUIRED
            </span>
          )}
        </div>
      );
    }

    if (step.agent === 'Researcher') {
      return <span className="text-xs text-slate-600">Assembled factual brief and structured context notes</span>;
    }

    if (step.agent === 'Writer') {
      return <span className="text-xs text-slate-600">Drafted and polished report from research data</span>;
    }

    return null;
  };

  if (steps.length === 0) {
    return null;
  }

  return (
    <div id="task-history-timeline" className="space-y-6">
      <div className="flex items-center space-x-2">
        <Clock className="h-5 w-5 text-slate-500" />
        <h2 className="font-sans font-semibold text-slate-900 text-base">Execution Timeline</h2>
        <span className="text-xs font-mono bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full border border-slate-200">
          {steps.length} steps recorded
        </span>
      </div>

      <div className="relative border-l border-slate-200/80 ml-4 pl-6 space-y-6">
        {steps.map((step, index) => {
          const config = AGENT_CONFIGS[step.agent] || AGENT_CONFIGS.Supervisor;
          const AgentIcon = config.icon;
          const isExpanded = expandedSteps[step.id] ?? (index === steps.length - 1); // Expand the latest step by default

          return (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              key={step.id}
              className="relative"
            >
              {/* Timeline Connector node */}
              <div
                className={`absolute -left-[35px] top-4 flex h-6 w-6 items-center justify-center rounded-full border bg-white ${config.colorClass}`}
              >
                <AgentIcon className="h-3.5 w-3.5" />
              </div>

              {/* Collapsible Card */}
              <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
                {/* Header */}
                <div
                  onClick={() => toggleStep(step.id)}
                  className={`flex items-center justify-between p-4 cursor-pointer select-none transition-colors duration-150 ${config.headerBg} hover:bg-slate-50`}
                >
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className={`font-sans font-semibold text-sm ${config.titleColor}`}>
                        {config.name} Agent
                      </span>
                      <span className="text-[10px] font-mono font-medium text-slate-400 uppercase tracking-wider bg-white px-1.5 py-0.5 rounded border border-slate-100">
                        Iter {step.iteration}
                      </span>
                      {step.durationMs !== undefined && (
                        <span className="flex items-center text-[10px] font-mono text-slate-500 bg-slate-100/50 px-1.5 py-0.5 rounded">
                          <Clock className="h-2.5 w-2.5 mr-0.5" />
                          {formatDuration(step.durationMs)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1">{getStepHeaderSummary(step)}</div>
                  </div>
                  <div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Collapsible Content */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      transition={{ duration: 0.2, ease: 'easeInOut' }}
                      className="border-t border-slate-100 overflow-hidden"
                    >
                      <div className="p-4 bg-white space-y-4">
                        {/* If Supervisor delegating, show worker instruction callout */}
                        {step.agent === 'Supervisor' && step.action === 'delegate' && step.taskDescription && (
                          <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100/50">
                            <span className="block text-[10px] font-mono font-bold text-blue-800 uppercase tracking-wider mb-1">
                              Instruction Delegated to {step.targetWorker}:
                            </span>
                            <p className="text-xs font-sans text-slate-700 leading-relaxed italic">
                              "{step.taskDescription}"
                            </p>
                          </div>
                        )}

                        {/* Raw agent output */}
                        <div>
                          <span className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
                            Agent Output Log:
                          </span>
                          <div className="prose prose-slate prose-xs max-w-none font-sans text-xs text-slate-700 bg-slate-50/50 rounded-xl p-4 border border-slate-100 leading-relaxed overflow-x-auto max-h-96 overflow-y-auto">
                            <ReactMarkdown>{step.output}</ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
