import React, { useState, useEffect, useRef } from 'react';
import { Shield, FileUp, Code, Download, RefreshCw, Terminal, Layers, Info, CheckCircle2, AlertCircle } from 'lucide-react';
import { ProjectType, ProcessingLog, SanitizeOptions, SanitizerState } from './types';
import { SanitizerProcessor } from './services/sanitizerService';
import ProgressTerminal from './components/ProgressTerminal';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'zip' | 'code'>('zip');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [rawCode, setRawCode] = useState('');
  const [options, setOptions] = useState<SanitizeOptions>({
    projectType: ProjectType.LANDING,
    humanizeCopy: true,
    restructureFolders: true,
    removeAttribution: true
  });

  const [state, setState] = useState<SanitizerState>({
    isProcessing: false,
    progress: 0,
    logs: [],
    completed: false,
    error: null
  });

  const addLog = (log: ProcessingLog) => {
    setState(prev => ({ ...prev, logs: [...prev.logs, log] }));
  };

  const updateProgress = (p: number) => {
    setState(prev => ({ ...prev, progress: p }));
  };

  const handleSanitize = async () => {
    if (activeTab === 'zip' && !zipFile) return;
    if (activeTab === 'code' && !rawCode) return;

    setState({
      isProcessing: true,
      progress: 0,
      logs: [],
      completed: false,
      error: null
    });

    const processor = new SanitizerProcessor(options, addLog, updateProgress);

    try {
      if (activeTab === 'zip' && zipFile) {
        const resultBlob = await processor.processZip(zipFile);
        const url = URL.createObjectURL(resultBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `sanitized_${zipFile.name}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setState(prev => ({ ...prev, isProcessing: false, completed: true, progress: 100 }));
      } else if (activeTab === 'code') {
        const result = await processor.processRawCode(rawCode, 'snippet.tsx');
        setRawCode(result);
        setState(prev => ({ ...prev, isProcessing: false, completed: true, progress: 100 }));
      }
    } catch (err) {
      console.error(err);
      setState(prev => ({ 
        ...prev, 
        isProcessing: false, 
        error: 'Processing failed. Check console for details.' 
      }));
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <Shield className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Agency Sanitizer <span className="text-zinc-500 font-normal">v2.1.0</span></h1>
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-medium">Internal Production Tool</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1 bg-zinc-800 rounded-full border border-zinc-700">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] text-zinc-300 font-mono">NODE_ENV: PRODUCTION</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Settings */}
        <aside className="lg:col-span-3 flex flex-col gap-6">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-400" />
              Project Settings
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-500 mb-1.5 block font-medium">Website Type</label>
                <select 
                  value={options.projectType}
                  onChange={(e) => setOptions(prev => ({ ...prev, projectType: e.target.value as ProjectType }))}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all cursor-pointer"
                >
                  <option value={ProjectType.LANDING}>Landing Page</option>
                  <option value={ProjectType.SAAS}>SaaS Dashboard</option>
                  <option value={ProjectType.BUSINESS}>Corporate/Business</option>
                  <option value={ProjectType.PORTFOLIO}>Creative Portfolio</option>
                </select>
              </div>

              <div className="space-y-3 pt-2">
                <ToggleOption 
                  label="Humanize Copy" 
                  description="Rewrites AI-typical phrasing"
                  checked={options.humanizeCopy}
                  onChange={(val) => setOptions(prev => ({ ...prev, humanizeCopy: val }))}
                />
                <ToggleOption 
                  label="Restructure Folders" 
                  description="Standardize directory hierarchy"
                  checked={options.restructureFolders}
                  onChange={(val) => setOptions(prev => ({ ...prev, restructureFolders: val }))}
                />
                <ToggleOption 
                  label="Remove Attribution" 
                  description="Wipe AI builder metadata"
                  checked={options.removeAttribution}
                  onChange={(val) => setOptions(prev => ({ ...prev, removeAttribution: val }))}
                />
              </div>
            </div>
          </div>

          <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <Info className="w-4 h-4 text-zinc-500 mt-0.5" />
              <div className="text-xs text-zinc-500 leading-relaxed">
                <p className="font-semibold text-zinc-400 mb-1">Confidential Tool</p>
                This environment processes code locally. Large ZIPs may take time. Ensure the project is fully exported before uploading.
              </div>
            </div>
          </div>
        </aside>

        {/* Main Interface */}
        <div className="lg:col-span-9 flex flex-col gap-6">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden flex flex-col min-h-[500px]">
            {/* Tabs */}
            <div className="flex border-b border-zinc-800">
              <button 
                onClick={() => setActiveTab('zip')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-all ${activeTab === 'zip' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <FileUp className="w-4 h-4" />
                ZIP Project
              </button>
              <button 
                onClick={() => setActiveTab('code')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-all ${activeTab === 'code' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <Code className="w-4 h-4" />
                Raw Code Paste
              </button>
            </div>

            <div className="flex-1 p-6 flex flex-col">
              {activeTab === 'zip' ? (
                <div 
                  className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl transition-all ${zipFile ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/20'}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.[0]) setZipFile(e.dataTransfer.files[0]);
                  }}
                >
                  <input 
                    type="file" 
                    id="zip-upload" 
                    accept=".zip" 
                    className="hidden" 
                    onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                  />
                  <label htmlFor="zip-upload" className="cursor-pointer flex flex-col items-center gap-4 text-center px-6">
                    <div className="bg-zinc-800 p-4 rounded-full">
                      <FileUp className={`w-8 h-8 ${zipFile ? 'text-emerald-500' : 'text-zinc-500'}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-zinc-200">
                        {zipFile ? zipFile.name : 'Click to upload or drag & drop ZIP'}
                      </h3>
                      <p className="text-sm text-zinc-500 mt-1">Full exported project archives from Bolt, , or Gemini</p>
                    </div>
                  </label>
                  {zipFile && (
                    <button 
                      onClick={() => setZipFile(null)}
                      className="mt-4 text-xs text-red-400 hover:text-red-300 underline underline-offset-4"
                    >
                      Remove file
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col">
                  <textarea 
                    value={rawCode}
                    onChange={(e) => setRawCode(e.target.value)}
                    placeholder="Paste AI-generated code snippets (React, HTML, CSS)..."
                    className="flex-1 bg-zinc-950/50 border border-zinc-800 rounded-xl p-4 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none text-emerald-100 placeholder:text-zinc-700"
                  ></textarea>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-zinc-800 bg-zinc-900/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {state.isProcessing && (
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-emerald-500 animate-spin" />
                    <span className="text-xs font-mono text-emerald-500">PROCESSING... {state.progress}%</span>
                  </div>
                )}
                {state.completed && !state.isProcessing && (
                  <div className="flex items-center gap-2 text-emerald-500">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">Project Neutralized</span>
                  </div>
                )}
                {state.error && (
                  <div className="flex items-center gap-2 text-red-500">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-xs font-mono">{state.error}</span>
                  </div>
                )}
              </div>
              <button 
                onClick={handleSanitize}
                disabled={state.isProcessing || (activeTab === 'zip' && !zipFile) || (activeTab === 'code' && !rawCode)}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-600 px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 text-white"
              >
                {state.isProcessing ? (
                  <>Processing Engine...</>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Sanitize Project
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Terminal / Logs */}
          <ProgressTerminal logs={state.logs} isProcessing={state.isProcessing} />
        </div>
      </main>

      <footer className="border-t border-zinc-800 py-4 px-6 bg-black/40">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-[10px] text-zinc-600 font-mono">
          <span>&copy; 2024 INTERNAL INFRASTRUCTURE // NO EXTERNAL DISTRIBUTION</span>
          <div className="flex gap-6">
            <span>SECURE_SESSION_ACTIVE</span>
            <span>SYSTEM_READY</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

interface ToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}

const ToggleOption: React.FC<ToggleProps> = ({ label, description, checked, onChange }) => (
  <button 
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-zinc-800/50 transition-colors text-left group"
  >
    <div className="flex flex-col">
      <span className={`text-sm font-medium ${checked ? 'text-zinc-200' : 'text-zinc-500'}`}>{label}</span>
      <span className="text-[10px] text-zinc-600 group-hover:text-zinc-500 transition-colors">{description}</span>
    </div>
    <div className={`w-8 h-4 rounded-full relative transition-colors ${checked ? 'bg-emerald-600' : 'bg-zinc-700'}`}>
      <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`}></div>
    </div>
  </button>
);

export default App;