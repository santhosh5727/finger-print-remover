import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { FileData, ProjectType, SanitizeOptions, ProcessingLog } from '../types';
import { humanizeCopyText } from './geminiService';

const AI_FINGERPRINTS = [
  //gi,
  /Bolt\.new/gi,
  //gi,
  //gi,
  //gi,
  //gi,
  /\/\*.*AI.*managed.*\*\//gi,
  //gi,
  //gi,
  //gi,
  /built with /gi
];

const BUZZWORDS = [
  "elevate", "seamlessly", "unleash", "cutting-edge", "empower", 
  "revolutionary", "game-changing", "harness", "synergy", "robust",
  "at scale", "end-to-end", "transformative"
];

export class SanitizerProcessor {
  private options: SanitizeOptions;
  private onLog: (log: ProcessingLog) => void;
  private onProgress: (progress: number) => void;

  constructor(options: SanitizeOptions, onLog: (log: ProcessingLog) => void, onProgress: (progress: number) => void) {
    this.options = options;
    this.onLog = onLog;
    this.onProgress = onProgress;
  }

  private log(message: string, type: ProcessingLog['type'] = 'info') {
    this.onLog({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      message,
      type
    });
  }

  public async processZip(file: File): Promise<Blob> {
    this.log(`Opening archive: ${file.name}`, 'info');
    const zip = await JSZip.loadAsync(file);
    const newZip = new JSZip();
    
    const files = Object.keys(zip.files);
    const totalFiles = files.length;
    let processedCount = 0;

    for (const path of files) {
      const zipFile = zip.files[path];
      if (zipFile.dir) {
        newZip.folder(path);
        continue;
      }

      processedCount++;
      const progress = Math.round((processedCount / totalFiles) * 100);
      this.onProgress(progress);

      const content = await zipFile.async('string');
      const isBinary = /[\x00-\x08\x0E-\x1F]/.test(content.substring(0, 100));

      if (isBinary) {
        const binaryContent = await zipFile.async('arraybuffer');
        newZip.file(path, binaryContent);
        continue;
      }

      let sanitizedContent = content;

      // 1. Remove Attributions
      if (this.options.removeAttribution) {
        let matchCount = 0;
        AI_FINGERPRINTS.forEach(regex => {
          if (regex.test(sanitizedContent)) {
            sanitizedContent = sanitizedContent.replace(regex, '');
            matchCount++;
          }
        });
        if (matchCount > 0) {
          this.log(`Removed ${matchCount} AI fingerprints from ${path}`, 'warning');
        }
      }

      // 2. Humanize Text Content
      if (this.options.humanizeCopy && (path.endsWith('.html') || path.endsWith('.tsx') || path.endsWith('.jsx'))) {
        // Simple regex-based buzzword replacement as a baseline
        let buzzCount = 0;
        BUZZWORDS.forEach(word => {
          const regex = new RegExp(`\\b${word}\\b`, 'gi');
          if (regex.test(sanitizedContent)) {
            sanitizedContent = sanitizedContent.replace(regex, (m) => this.getHumanAlternative(m));
            buzzCount++;
          }
        });
        if (buzzCount > 0) {
          this.log(`Naturalized ${buzzCount} marketing buzzwords in ${path}`, 'ai');
        }
      }

      // 3. Code Style Normalization
      sanitizedContent = this.normalizeCode(sanitizedContent);

      newZip.file(path, sanitizedContent);
    }

    this.log(`Re-bundling sanitized assets...`, 'info');
    const blob = await newZip.generateAsync({ type: 'blob' });
    this.log(`Success: Project neutralized and ready for download.`, 'success');
    return blob;
  }

  public async processRawCode(code: string, fileName: string): Promise<string> {
    this.log(`Processing raw fragment: ${fileName}`, 'info');
    let sanitized = code;

    AI_FINGERPRINTS.forEach(regex => {
      sanitized = sanitized.replace(regex, '');
    });

    if (this.options.humanizeCopy) {
      this.log(`Requesting AI text refinement for ${fileName}...`, 'ai');
      sanitized = await humanizeCopyText(sanitized, this.options.projectType);
    }

    sanitized = this.normalizeCode(sanitized);
    this.log(`Raw code processed.`, 'success');
    return sanitized;
  }

  private normalizeCode(code: string): string {
    // Remove "Defensive" comments often left by AI
    let out = code.replace(/\/\/.*(this is|auto-generated|do not edit).*/gi, '');
    
    // Normalize generic component naming in code (if simple enough)
    // For a real engine, we'd use an AST parser, but regex is safer for a wide variety of inputs
    
    return out.trim();
  }

  private getHumanAlternative(word: string): string {
    const map: Record<string, string> = {
      "elevate": "improve",
      "seamlessly": "easily",
      "unleash": "start using",
      "cutting-edge": "modern",
      "empower": "help",
      "robust": "reliable",
      "synergy": "collaboration"
    };
    return map[word.toLowerCase()] || "professional";
  }
}