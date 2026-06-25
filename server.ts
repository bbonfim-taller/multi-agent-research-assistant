/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { AgentStep, AgentRole } from './src/types.js';

// Load environment variables
dotenv.config();

// Port constraints
const PORT = 3000;

// Helper to generate a unique ID
function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

// Lazy initializer for Gemini to avoid crashing on startup if the key is missing
let aiClient: GoogleGenAI | null = null;
function getAi(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// System instructions for the agents
const SYSTEM_PROMPTS = {
  Supervisor: `You are the Supervisor Agent in a Multi-Agent coordination system.
Your job is to orchestrate specialized worker agents to solve a research and compilation task:
1. Researcher Agent: Gathers detailed facts, data points, and context.
2. Writer Agent: Synthesizes raw research into a polished, structured markdown document.
3. Reviewer Agent: Critically reviews written drafts for gaps, clarity, and issues, providing suggestions or approval.

You operate in a loop. In each step, you receive:
- The user's original objective.
- The history of previous iterations (what was delegated, what the worker returned).
- The current iteration count (e.g. step 2 of 5).

In your response, you must make a decision:
- If we do not have enough raw research, delegate to Researcher to fetch and compile facts.
- If we have gathered research but do not have a formatted/written document yet, delegate to Writer to draft the report.
- If we have a written document but have not verified its quality, delegate to Reviewer to review it.
- If the Reviewer found issues or requested revisions, delegate to Writer to revise the document.
- If the Reviewer has approved the document or if you have a completed, highly polished, and verified document, compile the final answer.

YOUR RESPONSE MUST FOLLOW ONE OF THESE TWO FORMATS EXACTLY. DO NOT OUTPUT ANY PREFACE OR EXPLANATIONS OUTSIDE THIS FORMAT:

To delegate to a worker:
DELEGATE: <Researcher|Writer|Reviewer>
TASK: <A detailed instruction explaining what the worker should do. Provide all necessary context or findings from previous steps so the worker can perform their job effectively.>

To finish and output the final synthesized results:
FINAL: <The complete, synthesized final output in clean, gorgeous markdown format. Make sure it is comprehensive and answers the user's task perfectly.>

Guidelines:
- Always start by delegating to Researcher to gather facts.
- Once facts are gathered, delegate to Writer to draft the content.
- Once a draft is ready, delegate to Reviewer to assess quality.
- Keep the loop progressing logically. Do not delegate back and forth endlessly.`,

  Researcher: `You are the Researcher Agent.
Your role is to perform deep, structured research on a given task, leveraging any existing context or previous research findings.
Analyze the user's objective and the specific task instructions given by the Supervisor.
Provide a detailed, structured, and factual research summary. Include:
- Key facts, dates, names, and verified details.
- Structured sections with bullet points.
- Core technical, historical, or scientific explanations.
- A section outlining any limitations or areas where more research could be done.

Keep your response completely factual, clear, and objective. Do not try to write a polished final narrative or article—focus on gathering and laying out the raw facts and high-quality notes.`,

  Writer: `You are the Writer Agent.
Your role is to translate raw research notes, bullet points, and factual summaries into a polished, structured, and beautiful document (e.g., an article, report, guide, or essay).
You must use the specific instructions from the Supervisor and the gathered research context.
Follow these writing guidelines:
- Organize with clear heading structures (#, ##, ###).
- Use professional, engaging, and clear language tailored to the objective.
- Use bold text for key terms and italic text for emphasis.
- Present data using clean Markdown tables or structured lists where applicable.
- Ensure smooth transitions between sections.
- Keep the content comprehensive—do not summarize or truncate important details unless requested.

Focus strictly on style, structure, presentation, and clarity. Do not invent facts that were not present in the research, but feel free to synthesize and expand the explanations professionally.`,

  Reviewer: `You are the Reviewer Agent.
Your role is to critically evaluate a drafted document based on the original task objective and the collected research notes.
Read the draft carefully and check for:
- Completeness: Does it address all parts of the user's task?
- Accuracy: Are the facts presented correctly according to the research context?
- Clarity & Tone: Is it professional, easy to read, and well-structured?
- Formatting: Are headings, lists, tables, and spacing clean and correct?

Provide a constructive evaluation.
YOUR RESPONSE MUST END WITH EITHER:
1. "STATUS: REVISIONS_NEEDED" followed by a numbered list of specific actionable suggestions for the Writer to improve the document.
2. "STATUS: APPROVED" with a brief explanation of why the document is excellent and ready.`
};

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health check endpoints
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // POST /run and POST /api/run
  const runHandler = async (req: express.Request, res: express.Response) => {
    const { task, max_iterations } = req.body;

    if (!task || typeof task !== 'string' || task.trim() === '') {
       res.status(400).json({ success: false, error: 'Task is required and must be a non-empty string.' });
       return;
    }

    const maxIterations = Math.min(Math.max(Number(max_iterations) || 5, 1), 10);
    const steps: AgentStep[] = [];
    let currentIteration = 1;
    let completed = false;
    let finalResult = '';

    try {
      const ai = getAi();

      while (currentIteration <= maxIterations && !completed) {
        // Prepare Supervisor prompt
        const supervisorStartTime = Date.now();
        const historyText = steps.length > 0 
          ? steps.map(s => `[Step ${s.iteration}] ${s.agent} (${s.action}):\n${s.output}`).join('\n\n---\n\n')
          : 'No steps have been run yet.';

        const supervisorPrompt = `User's Original Objective:
"${task}"

Current Iteration: ${currentIteration} of ${maxIterations}

History of work done so far:
${historyText}

Based on the objective and the work history, decide the next action. Remember your response must start with either:
DELEGATE: <Researcher|Writer|Reviewer>
TASK: <Your instructions>
OR
FINAL: <Your final output>`;

        // Call Supervisor
        const supervisorResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: supervisorPrompt,
          config: {
            systemInstruction: SYSTEM_PROMPTS.Supervisor,
            temperature: 0.2,
          }
        });

        const supervisorOutput = supervisorResponse.text || '';
        const supervisorDuration = Date.now() - supervisorStartTime;

        // Parse Supervisor output
        let action: 'delegate' | 'final' = 'final';
        let targetWorker: 'Researcher' | 'Writer' | 'Reviewer' | undefined = undefined;
        let taskDescription = '';
        let outputText = supervisorOutput;

        if (supervisorOutput.includes('DELEGATE:')) {
          action = 'delegate';
          const workerMatch = supervisorOutput.match(/DELEGATE:\s*(Researcher|Writer|Reviewer)/i);
          if (workerMatch) {
            const matched = workerMatch[1].toLowerCase();
            if (matched === 'researcher') targetWorker = 'Researcher';
            else if (matched === 'writer') targetWorker = 'Writer';
            else if (matched === 'reviewer') targetWorker = 'Reviewer';
          }
          
          const taskMatch = supervisorOutput.match(/TASK:\s*([\s\S]+)/i);
          if (taskMatch) {
            taskDescription = taskMatch[1].trim();
          } else {
            taskDescription = supervisorOutput.replace(/DELEGATE:\s*(Researcher|Writer|Reviewer)/i, '').trim();
          }
        } else if (supervisorOutput.includes('FINAL:')) {
          action = 'final';
          outputText = supervisorOutput.replace(/FINAL:\s*/i, '').trim();
        } else {
          // Fallback parser if LLM failed exact syntax but implied action
          if (supervisorOutput.toLowerCase().includes('researcher')) {
            action = 'delegate';
            targetWorker = 'Researcher';
            taskDescription = supervisorOutput;
          } else if (supervisorOutput.toLowerCase().includes('writer')) {
            action = 'delegate';
            targetWorker = 'Writer';
            taskDescription = supervisorOutput;
          } else if (supervisorOutput.toLowerCase().includes('reviewer')) {
            action = 'delegate';
            targetWorker = 'Reviewer';
            taskDescription = supervisorOutput;
          } else {
            action = 'final';
            outputText = supervisorOutput;
          }
        }

        // Record Supervisor Step
        const supervisorStepId = generateId();
        steps.push({
          id: supervisorStepId,
          iteration: currentIteration,
          agent: 'Supervisor',
          action,
          targetWorker,
          taskDescription: action === 'delegate' ? taskDescription : undefined,
          output: supervisorOutput,
          timestamp: new Date().toISOString(),
          durationMs: supervisorDuration
        });

        if (action === 'final') {
          finalResult = outputText;
          completed = true;
          break;
        }

        // If delegation requested, call the respective worker
        if (action === 'delegate' && targetWorker) {
          const workerStartTime = Date.now();
          const workerContext = steps.length > 0
            ? `Original Task: ${task}\n\nRelevant past findings and drafts:\n` + 
              steps.filter(s => s.agent !== 'Supervisor').map(s => `[${s.agent} Output]:\n${s.output}`).join('\n\n')
            : `Original Task: ${task}`;

          const workerPrompt = `Supervisor's specific instruction for you:
"${taskDescription}"

Context and previous work:
${workerContext}`;

          const workerResponse = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: workerPrompt,
            config: {
              systemInstruction: SYSTEM_PROMPTS[targetWorker],
              temperature: 0.3,
            }
          });

          const workerOutput = workerResponse.text || '';
          const workerDuration = Date.now() - workerStartTime;

          // Record Worker Step
          steps.push({
            id: generateId(),
            iteration: currentIteration,
            agent: targetWorker,
            action: 'work',
            output: workerOutput,
            timestamp: new Date().toISOString(),
            durationMs: workerDuration
          });
        } else {
          // Fallback in case targetWorker was undefined but supervisor action was delegate
          const fallbackStartTime = Date.now();
          steps.push({
            id: generateId(),
            iteration: currentIteration,
            agent: 'Researcher',
            action: 'work',
            output: 'Failed to delegate: Worker name could not be parsed properly. Defaulting to state review.',
            timestamp: new Date().toISOString(),
            durationMs: Date.now() - fallbackStartTime
          });
        }

        currentIteration++;
      }

      // If max iterations reached without completion, force supervisor to output FINAL
      if (!completed) {
        const finalForceStartTime = Date.now();
        const finalForcePrompt = `You have reached the maximum iteration limit (${maxIterations}). 
You must immediately synthesize all research notes and draft revisions completed so far into a single final, polished markdown document.
Start your response with "FINAL:" followed by the polished final document. Do not delegate anymore.

Completed work history:
${steps.map(s => `[${s.agent}]:\n${s.output}`).join('\n\n---\n\n')}`;

        const supervisorResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: finalForcePrompt,
          config: {
            systemInstruction: SYSTEM_PROMPTS.Supervisor,
            temperature: 0.1,
          }
        });

        const supervisorOutput = supervisorResponse.text || '';
        finalResult = supervisorOutput.replace(/FINAL:\s*/i, '').trim();

        steps.push({
          id: generateId(),
          iteration: maxIterations,
          agent: 'Supervisor',
          action: 'final',
          output: supervisorOutput,
          timestamp: new Date().toISOString(),
          durationMs: Date.now() - finalForceStartTime
        });
      }

       res.json({
        task,
        max_iterations: maxIterations,
        steps,
        finalResult,
        totalIterations: currentIteration - 1,
        success: true
      });

    } catch (error: any) {
      console.error('Error running multi-agent loop:', error);
       res.status(500).json({
        success: false,
        error: error.message || 'An internal error occurred during orchestration.'
      });
    }
  };

  app.post('/run', runHandler);
  app.post('/api/run', runHandler);

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
