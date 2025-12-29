import React, { useRef, useEffect } from 'react';
import { Terminal as TerminalIcon } from 'lucide-react';
import { ProcessingLog } from '../types';

interface Props {
  logs: ProcessingLog[];
  isProcessing: boolean;
}

const ProgressTerminal: React.FC<Props> = ({ logs, isProcessing }) => {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-black border border-zinc-800 rounded-xl overflow-hidden flex flex-col h-64">
      <div className="bg-zinc-900 px-4 py-2 border-b border-zinc-800 flex items-center gap-2">
        <TerminalIcon className="w-3.5 h-3.5 text-zinc-500" />
        <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Processing Pipeline</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] space-y-1 scrollbar-thin scrollbar-thumb-zinc-800">
        {logs.length === 0 && !isProcessing && (
          <div className="text-zinc-700 italic">Waiting for input...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3">
            <span className="text-zinc-600 shrink-0">[{log.timestamp.toLocaleTimeString([], { hour12: false })}]</span>
            <span className={`
              ${log.type === 'error' ? 'text-red-400' : ''}
              ${log.type === 'warning' ? 'text-amber-400' : ''}
              ${log.type === 'success' ? 'text-emerald-400' : ''}
              ${log.type === 'ai' ? 'text-indigo-400 italic' : ''}
              ${log.type === 'info' ? 'text-zinc-300' : ''}
            `}>
              <span className="mr-2">{getPrefix(log.type)}</span>
              {log.message}
            </span>
          </div>
        ))}
        {isProcessing && (
          <div className="flex gap-2 animate-pulse text-emerald-500">
            <span>_</span>
          </div>
        )}
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
};

const getPrefix = (type: ProcessingLog['type']) => {
  switch (type) {
    case 'success': return 'DONE:';
    case 'error': return 'FAIL:';
    case 'warning': return 'WARN:';
    case 'ai': return 'BRAIN:';
    default: return 'LOG:';
  }
};

export default ProgressTerminal;