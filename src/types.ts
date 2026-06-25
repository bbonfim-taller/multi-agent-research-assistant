/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AgentRole = 'Supervisor' | 'Researcher' | 'Writer' | 'Reviewer';

export interface AgentStep {
  id: string;
  iteration: number;
  agent: AgentRole;
  action: 'delegate' | 'final' | 'work';
  targetWorker?: 'Researcher' | 'Writer' | 'Reviewer';
  taskDescription?: string;
  output: string;
  timestamp: string;
  durationMs?: number;
}

export interface TaskRequest {
  task: string;
  max_iterations?: number;
}

export interface TaskResponse {
  task: string;
  max_iterations: number;
  steps: AgentStep[];
  finalResult: string;
  totalIterations: number;
  success: boolean;
  error?: string;
}

export interface SavedResearch {
  id: string;
  task: string;
  timestamp: string;
  steps: AgentStep[];
  finalResult: string;
}
