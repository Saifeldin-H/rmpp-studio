import type { BaseDocumentConfig } from '~/lib/base-config';
import type { TemplateId } from '~/templates/types';

export interface PasswordOptions {
  password: string;
  isPasswordEnabledInPreview: boolean;
}

export interface PdfGenerateRequest extends PasswordOptions {
  templateId: TemplateId;
  base: BaseDocumentConfig;
  data: unknown;
  isPreview: boolean;
  language: string;
}

export interface PdfWorkerRequest extends PdfGenerateRequest {
  requestId: number;
}

export type PdfWorkerResponse =
  | { requestId: number; blob: Blob }
  | { requestId: number; error: string }
  | { requestId: number; cancelled: true };

export interface PdfGenerationResult {
  blob: Blob;
  duration: number;
}

export class PdfRequestCancelledError extends Error {
  constructor(requestId: number) {
    super(`PDF request ${requestId} was superseded or cancelled.`);
    this.name = 'PdfRequestCancelledError';
  }
}

interface PendingEntry {
  resolve: (result: PdfGenerationResult) => void;
  reject: (error: Error) => void;
  startTime: number;
  isPreview: boolean;
}

export function createPdfGenerator() {
  let worker: Worker | null = null;
  const pending = new Map<number, PendingEntry>();
  let nextRequestId = 1;

  function ensureWorker() {
    if (worker) {
      return worker;
    }

    const instance = new Worker(new URL('../worker/pdf.worker.ts', import.meta.url), { type: 'module' });
    instance.onmessage = ({ data }: MessageEvent<PdfWorkerResponse>) => {
      const entry = pending.get(data.requestId);
      if (!entry) {
        return;
      }
      pending.delete(data.requestId);

      if ('cancelled' in data) {
        entry.reject(new PdfRequestCancelledError(data.requestId));
        return;
      }

      if ('error' in data) {
        entry.reject(new Error(data.error));
        return;
      }

      entry.resolve({ blob: data.blob, duration: Date.now() - entry.startTime });
    };

    instance.onerror = ({ message }) => {
      const error = new Error(message || 'PDF worker encountered an unexpected error.');
      for (const entry of pending.values()) {
        entry.reject(error);
      }
      pending.clear();
    };

    worker = instance;
    return instance;
  }

  return {
    generate(message: PdfGenerateRequest) {
      const activeWorker = ensureWorker();
      const requestId = nextRequestId++;
      if (message.isPreview) {
        for (const [id, entry] of pending.entries()) {
          if (entry.isPreview) {
            pending.delete(id);
            entry.reject(new PdfRequestCancelledError(id));
          }
        }
      }

      return new Promise<PdfGenerationResult>((resolve, reject) => {
        pending.set(requestId, { resolve, reject, startTime: Date.now(), isPreview: message.isPreview });
        const request: PdfWorkerRequest = { ...message, requestId };
        activeWorker.postMessage(request);
      });
    },
    dispose() {
      for (const [id, entry] of pending.entries()) {
        entry.reject(new PdfRequestCancelledError(id));
      }
      pending.clear();
      if (worker) {
        worker.terminate();
        worker = null;
      }
    },
  };
}
