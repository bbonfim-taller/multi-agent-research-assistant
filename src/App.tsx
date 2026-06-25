/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot,
  Search,
  FileText,
  ClipboardCheck,
  Play,
  History,
  Info,
  Trash2,
  Sliders,
  Sparkles,
  RefreshCw,
  X,
  LayoutGrid,
  Award,
  AlertCircle,
  HelpCircle,
  CheckCircle,
  ArrowUpRight
} from 'lucide-react';
import { AgentRole, AgentStep, SavedResearch } from './types.js';
import AgentActivityFeed from './components/AgentActivityFeed.js';
import TaskHistory from './components/TaskHistory.js';
import FinalOutput from './components/FinalOutput.js';

const SAMPLE_TASKS = [
  {
    title: 'Quantum Computing Milestones',
    prompt: 'Research the key milestones in quantum computing development since 2020. Highlight hardware advances and major programming frameworks.',
    icon: Sparkles,
  },
  {
    title: 'Web2 vs Web3 Evolution',
    prompt: 'Analyze the architectural and commercial differences between Web2 and Web3 protocols, providing an executive summary comparing both.',
    icon: Bot,
  },
  {
    title: 'Solid State Batteries',
    prompt: 'Research solid state battery technology progress, explain why they are considered the future of EVs, and highlight current commercialization bottlenecks.',
    icon: Search,
  }
];

export default function App() {
  const [taskInput, setTaskInput] = useState('');
  const [maxIterations, setMaxIterations] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active execution results
  const [activeTask, setActiveTask] = useState('');
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [finalResult, setFinalResult] = useState('');
  const [totalIterations, setTotalIterations] = useState(0);
  const [totalTimeMs, setTotalTimeMs] = useState(0);

  // Visual status trackers during loading
  const [activeAgent, setActiveAgent] = useState<AgentRole | null>(null);
  const [loadingPhase, setLoadingPhase] = useState('');

  // History / Saved Runs
  const [history, setHistory] = useState<SavedResearch[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  // Active tab in details display
  const [activeTab, setActiveTab] = useState<'report' | 'activity' | 'steps'>('report');

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('research_history');
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load history:', e);
    }
  }, []);

  // Handle running a new research task
  const handleRunResearch = async (promptText: string) => {
    if (!promptText || promptText.trim() === '') return;

    setIsLoading(true);
    setError(null);
    setSteps([]);
    setFinalResult('');
    setActiveTask(promptText);
    setSelectedRunId(null);
    setActiveAgent('Supervisor');
    setLoadingPhase('Supervisor is analyzing your objective and assembling the specialist team...');
    setActiveTab('report');

    const startTime = Date.now();
    let isCancelled = false;

    // Simulate agent timeline phases to keep the screen reactive
    const phaseIntervals = [
      { delay: 1500, agent: 'Supervisor' as AgentRole, phase: 'Supervisor: Formulating optimal research path and initial worker queries...' },
      { delay: 4500, agent: 'Researcher' as AgentRole, phase: 'Researcher Agent: Actively pulling deep historical milestones and factual references...' },
      { delay: 9000, agent: 'Writer' as AgentRole, phase: 'Writer Agent: Composing full report, organizing sections, and polishing headers...' },
      { delay: 14000, agent: 'Reviewer' as AgentRole, phase: 'Reviewer Agent: Quality checks: auditing draft accuracy and checking grammatical tone...' },
      { delay: 18000, agent: 'Supervisor' as AgentRole, phase: 'Supervisor: Packaging feedback loop, executing final synthesis, and rendering...' },
    ];

    const timeouts: NodeJS.Timeout[] = [];
    phaseIntervals.forEach((item) => {
      const t = setTimeout(() => {
        if (!isCancelled) {
          setActiveAgent(item.agent);
          setLoadingPhase(item.phase);
        }
      }, item.delay);
      timeouts.push(t);
    });

    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: promptText, max_iterations: maxIterations }),
      });

      const data = await response.json();
      
      // Stop simulated phase timers
      isCancelled = true;
      timeouts.forEach(clearTimeout);

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to complete multi-agent execution.');
      }

      setSteps(data.steps);
      setFinalResult(data.finalResult);
      setTotalIterations(data.totalIterations);
      setTotalTimeMs(Date.now() - startTime);

      // Save to local list & persistence
      const newRun: SavedResearch = {
        id: Math.random().toString(36).substring(2, 9),
        task: promptText,
        timestamp: new Date().toISOString(),
        steps: data.steps,
        finalResult: data.finalResult,
      };

      const updatedHistory = [newRun, ...history];
      setHistory(updatedHistory);
      localStorage.setItem('research_history', JSON.stringify(updatedHistory));

    } catch (err: any) {
      isCancelled = true;
      timeouts.forEach(clearTimeout);
      setError(err.message || 'An unexpected error occurred during research.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load a historic research run
  const handleLoadRun = (run: SavedResearch) => {
    setSelectedRunId(run.id);
    setActiveTask(run.task);
    setSteps(run.steps);
    setFinalResult(run.finalResult);
    setTotalIterations(run.steps.filter(s => s.agent === 'Supervisor' && s.action === 'final').length || 1);
    setTotalTimeMs(run.steps.reduce((acc, curr) => acc + (curr.durationMs || 0), 0));
    setActiveTab('report');
  };

  // Delete an item from history
  const handleDeleteRun = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter((item) => item.id !== id);
    setHistory(updated);
    localStorage.setItem('research_history', JSON.stringify(updated));
    if (selectedRunId === id) {
      setSelectedRunId(null);
      setSteps([]);
      setFinalResult('');
    }
  };

  const handleClearAllHistory = () => {
    localStorage.removeItem('research_history');
    setHistory([]);
    setSelectedRunId(null);
    setSteps([]);
    setFinalResult('');
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-12">
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200/60 shadow-xs px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-600/10 flex items-center justify-center">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-sans font-bold text-slate-900 text-lg md:text-xl tracking-tight">
                Multi-Agent Orchestrator
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Supervisor Coordination Pattern • Lab 05
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center space-x-1 bg-slate-100 rounded-lg p-1 text-xs text-slate-600 font-medium">
              <span className="bg-white text-slate-800 px-2 py-0.5 rounded shadow-xs border border-slate-200/50">
                gemini-3.5-flash
              </span>
              <span className="px-2">Server Core</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Hand: Controls & Prompting */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Main Task Submission Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              <h2 className="font-sans font-semibold text-slate-900 text-base">New Research Directive</h2>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Define your objective. The system will activate the Supervisor Agent to plan, fetch research details, compile reports, and self-review.
            </p>

            <div className="space-y-3">
              <textarea
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="Enter what you would like to research (e.g., Progress in solid state batteries since 2024...)"
                className="w-full h-32 px-4 py-3 bg-slate-50/50 hover:bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                disabled={isLoading}
              />
              
              {/* Sliders and Iterations config */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100/85">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-1.5 text-xs text-slate-600 font-medium">
                    <Sliders className="h-3.5 w-3.5 text-slate-400" />
                    <span>Max Orchestration Steps</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-blue-600 bg-white border border-slate-200/60 px-2 py-0.5 rounded">
                    {maxIterations} runs
                  </span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="10"
                  value={maxIterations}
                  onChange={(e) => setMaxIterations(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
                  disabled={isLoading}
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                  <span>2 (Minimum)</span>
                  <span>5 (Default)</span>
                  <span>10 (Safety Limit)</span>
                </div>
              </div>

              {/* Run Trigger */}
              <button
                onClick={() => handleRunResearch(taskInput)}
                disabled={isLoading || !taskInput.trim()}
                className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
                  isLoading || !taskInput.trim()
                    ? 'bg-slate-100 text-slate-400 border border-slate-200/50 cursor-not-allowed'
                    : 'bg-blue-600 text-white shadow-md shadow-blue-600/10 hover:bg-blue-700 active:scale-98'
                }`}
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Assembling Agent Team...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Initialize Team Workflow</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Suggestions Cards */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h3 className="font-sans font-semibold text-slate-900 text-sm flex items-center space-x-1.5">
              <Info className="h-4 w-4 text-slate-400" />
              <span>Suggested Objectives</span>
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {SAMPLE_TASKS.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.title}
                    onClick={() => {
                      setTaskInput(item.prompt);
                    }}
                    className="flex text-left p-3 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-slate-50 hover:border-blue-100 transition-all text-xs cursor-pointer group"
                    disabled={isLoading}
                  >
                    <div className="p-2 bg-white rounded-lg border border-slate-100 group-hover:border-blue-200 mr-3 text-slate-500 group-hover:text-blue-600 flex items-center justify-center h-8 w-8 shrink-0">
                      <ItemIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800 flex items-center">
                        {item.title}
                        <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 ml-1 text-blue-500 transition-opacity" />
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{item.prompt}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* History Drawer */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <History className="h-4 w-4 text-slate-500" />
                <h3 className="font-sans font-semibold text-slate-900 text-sm">Stored Syntheses</h3>
              </div>
              {history.length > 0 && (
                <button
                  onClick={handleClearAllHistory}
                  className="text-[11px] text-slate-400 hover:text-red-500 flex items-center font-mono cursor-pointer"
                  title="Clear storage history"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Clear
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs font-sans">
                No past runs stored in your browser cache.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {history.map((run) => (
                  <div
                    key={run.id}
                    onClick={() => handleLoadRun(run)}
                    className={`flex items-center justify-between p-2.5 rounded-lg border text-xs transition-all cursor-pointer group ${
                      selectedRunId === run.id
                        ? 'bg-blue-50 border-blue-200 hover:bg-blue-50'
                        : 'bg-slate-50/50 border-slate-100 hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-3">
                      <p className="font-semibold text-slate-800 truncate">{run.task}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        {new Date(run.timestamp).toLocaleDateString()} at {new Date(run.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteRun(run.id, e)}
                      className="text-slate-300 hover:text-red-500 p-1 rounded hover:bg-white transition-all shrink-0 cursor-pointer"
                      title="Delete synthesis"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Hand: Output Panel */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* If the system is executing or results are available */}
          {isLoading || finalResult || steps.length > 0 ? (
            <div className="space-y-6">
              
              {/* Dynamic activity feed section */}
              <AgentActivityFeed
                isLoading={isLoading}
                activeAgent={activeAgent}
                loadingPhase={loadingPhase}
                totalSteps={steps.length}
              />

              {/* Results Tab Panel */}
              {!isLoading && (
                <div className="flex bg-slate-200/60 p-1 rounded-xl">
                  <button
                    onClick={() => setActiveTab('report')}
                    className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'report'
                        ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>Synthesized Report</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('steps')}
                    className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'steps'
                        ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>Timeline ({steps.length} steps)</span>
                  </button>
                </div>
              )}

              {/* Display View Content based on Tab */}
              <div className="min-h-[400px]">
                {activeTab === 'report' && finalResult && (
                  <FinalOutput
                    finalResult={finalResult}
                    taskTitle={activeTask}
                    totalIterations={totalIterations}
                    totalTimeMs={totalTimeMs}
                  />
                )}

                {activeTab === 'steps' && steps.length > 0 && (
                  <TaskHistory steps={steps} />
                )}
              </div>
            </div>
          ) : (
            /* Elegant Empty State */
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 text-center flex flex-col items-center justify-center min-h-[500px]">
              <div className="h-16 w-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-6">
                <Bot className="h-8 w-8" />
              </div>
              
              <h2 className="font-sans font-bold text-slate-900 text-lg">
                Orchestrate Specialized Agents
              </h2>
              <p className="text-slate-500 text-sm max-w-md mt-2 leading-relaxed">
                Provide a prompt on the left to start the multi-agent synthesis. A Supervisor agent will guide Researcher, Writer, and Reviewer workers to compile a validated final report.
              </p>

              <div className="mt-8 border-t border-slate-100 pt-8 w-full max-w-md grid grid-cols-3 gap-4 text-left">
                <div className="text-center p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-center text-emerald-600 h-8 w-8 bg-emerald-50 rounded-lg mx-auto mb-2">
                    <Search className="h-4 w-4" />
                  </div>
                  <span className="block font-sans font-semibold text-[11px] text-slate-800">1. Research</span>
                  <span className="text-[10px] text-slate-400">Deep-dive facts</span>
                </div>
                <div className="text-center p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-center text-amber-500 h-8 w-8 bg-amber-50 rounded-lg mx-auto mb-2">
                    <FileText className="h-4 w-4" />
                  </div>
                  <span className="block font-sans font-semibold text-[11px] text-slate-800">2. Synthesis</span>
                  <span className="text-[10px] text-slate-400">Polish layout</span>
                </div>
                <div className="text-center p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-center text-indigo-500 h-8 w-8 bg-indigo-50 rounded-lg mx-auto mb-2">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                  <span className="block font-sans font-semibold text-[11px] text-slate-800">3. Audit</span>
                  <span className="text-[10px] text-slate-400">Review & verify</span>
                </div>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl flex items-start space-x-3"
            >
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm">Orchestration Error</h4>
                <p className="text-xs text-rose-600 mt-1 leading-relaxed">{error}</p>
                <div className="mt-3 flex space-x-2">
                  <button
                    onClick={() => handleRunResearch(activeTask)}
                    className="text-[11px] font-semibold bg-rose-100 hover:bg-rose-200/80 text-rose-800 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
                  >
                    Retry Workflow
                  </button>
                  <button
                    onClick={() => setError(null)}
                    className="text-[11px] font-medium hover:underline text-rose-700 px-2 py-1.5 transition-colors cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </motion.div>
          )}

        </div>
      </main>
    </div>
  );
}
