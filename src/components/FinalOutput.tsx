/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Check, Download, Share2, Award, Zap, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface FinalOutputProps {
  finalResult: string;
  taskTitle: string;
  totalIterations: number;
  totalTimeMs: number;
}

export default function FinalOutput({
  finalResult,
  taskTitle,
  totalIterations,
  totalTimeMs,
}: FinalOutputProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalResult);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([finalResult], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${taskTitle.toLowerCase().replace(/[^a-z0-9]/g, '_')}_research_report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formattedTime = (totalTimeMs / 1000).toFixed(1);

  return (
    <div id="final-output-card" className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Header and Stats */}
      <div className="bg-slate-900 text-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400 border border-blue-500/30">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-blue-400 font-semibold">
                Synthesized Report
              </span>
              <h2 className="font-sans font-bold text-lg md:text-xl text-white mt-0.5 truncate max-w-md">
                {taskTitle}
              </h2>
            </div>
          </div>
          <div className="flex items-center space-x-3 text-xs font-mono">
            <div className="bg-slate-800 border border-slate-700/60 px-3 py-1.5 rounded-lg flex items-center">
              <Zap className="h-3.5 w-3.5 text-amber-400 mr-1.5" />
              <span>{totalIterations} Iterations</span>
            </div>
            <div className="bg-slate-800 border border-slate-700/60 px-3 py-1.5 rounded-lg flex items-center">
              <RefreshCw className="h-3.5 w-3.5 text-blue-400 mr-1.5 animate-pulse" />
              <span>{formattedTime}s elapsed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Action Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-3.5">
        <span className="text-xs font-mono text-slate-500">FORMAT: MARKDOWN REPORT</span>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="flex items-center space-x-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 shadow-sm rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Raw</span>
              </>
            )}
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center space-x-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 shadow-sm rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download .md</span>
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="p-6 md:p-8">
        <div className="prose prose-slate max-w-none prose-headings:font-sans prose-headings:font-bold prose-headings:tracking-tight prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-p:leading-relaxed prose-li:leading-relaxed prose-strong:text-slate-900 text-slate-800 text-sm md:text-base selection:bg-blue-100">
          <ReactMarkdown>{finalResult}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
