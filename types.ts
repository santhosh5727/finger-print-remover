export enum ProjectType {
  LANDING = 'landing',
  SAAS = 'saas',
  BUSINESS = 'business',
  PORTFOLIO = 'portfolio'
}

export interface ProcessingLog {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'ai';
}

export interface SanitizeOptions {
  projectType: ProjectType;
  humanizeCopy: boolean;
  restructureFolders: boolean;
  removeAttribution: boolean;
}

export interface FileData {
  name: string;
  content: string | ArrayBuffer;
  isBinary: boolean;
}

export interface SanitizerState {
  isProcessing: boolean;
  progress: number;
  logs: ProcessingLog[];
  completed: boolean;
  error: string | null;
}