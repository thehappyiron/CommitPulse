'use client';

import React, { useState, useEffect } from 'react';
import { X, GitCommit, Link, ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react';

interface AddRepoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (repoUrls: string[]) => Promise<{
    success: boolean;
    added?: string[];
    failed?: string[];
    errors?: string[];
    error?: string;
  }>;
}

export default function AddRepoModal({ isOpen, onClose, onAdd }: AddRepoModalProps) {
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState('');
  const [successSummary, setSuccessSummary] = useState<string | null>(null);
  const [failedList, setFailedList] = useState<{ url: string; reason: string }[]>([]);
  const [loading, setLoading] = useState(false);

  // Close on ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!loading) handleClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading]);

  if (!isOpen) return null;

  const handleClose = () => {
    setInputText('');
    setError('');
    setSuccessSummary(null);
    setFailedList([]);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessSummary(null);
    setFailedList([]);
    
    // Split input text by newlines or commas
    const rawUrls = inputText.split(/[\n,]+/).map(u => u.trim());
    const validUrls = rawUrls.filter(u => u.length > 0);

    if (validUrls.length === 0) {
      return setError('Please enter at least one repository URL.');
    }

    // Client-side quick check
    const invalidFormatUrls = validUrls.filter(
      url => !url.toLowerCase().includes('github.com/') && !url.startsWith('git@github.com:')
    );

    if (invalidFormatUrls.length > 0) {
      return setError(
        `Invalid URL format in ${invalidFormatUrls.length} links. URLs must be valid GitHub repository links (e.g. https://github.com/owner/repo)`
      );
    }

    setLoading(true);
    try {
      const result = await onAdd(validUrls);
      
      if (result.success) {
        // If there were no failures at all, close immediately
        const failedCount = result.failed?.length || 0;
        if (failedCount === 0) {
          handleClose();
        } else {
          // If some succeeded and some failed, present the results so the user can review
          setSuccessSummary(`${result.added?.length || 0} repositories added successfully.`);
          
          const failedDetails = (result.failed || []).map((url, idx) => ({
            url,
            reason: result.errors?.[idx] || 'Unknown validation error or duplicate.'
          }));
          setFailedList(failedDetails);
          
          // Clear successful ones from text box, keep failed ones
          setInputText(failedDetails.map(f => f.url).join('\n'));
        }
      } else {
        setError(result.error || 'Failed to add repositories.');
        if (result.failed && result.failed.length > 0) {
          const failedDetails = result.failed.map((url, idx) => ({
            url,
            reason: result.errors?.[idx] || 'Failed validation.'
          }));
          setFailedList(failedDetails);
        }
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300"
        onClick={loading ? undefined : handleClose}
      />

      {/* Modal Dialog Container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div 
          className="w-full max-w-lg bg-zinc-950 border border-zinc-900 rounded-xl p-6 shadow-2xl relative flex flex-col font-sans max-h-[90vh] overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-900 pb-3 mb-4">
            <h3 className="text-sm font-mono font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-2">
              <GitCommit className="w-4 h-4 text-green-500" />
              Add Repository Monitor (Bulk)
            </h3>
            <button 
              onClick={handleClose}
              disabled={loading}
              className="p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Description Helper */}
            <p className="text-xs text-zinc-400 leading-relaxed font-sans">
              Paste one or more GitHub repository URLs below. You can enter them **one per line** or separate them with **commas**.
            </p>

            {/* Repo URLs Input */}
            <div className="space-y-1.5">
              <label htmlFor="repo-urls" className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1.5">
                <Link className="w-3 h-3 text-zinc-600" />
                Repository Links
              </label>
              <textarea
                id="repo-urls"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="https://github.com/owner/repo1&#10;https://github.com/owner/repo2&#10;https://github.com/owner/repo3"
                disabled={loading}
                rows={6}
                className="w-full bg-zinc-900/60 border border-zinc-900 focus:border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono outline-none transition-colors resize-y placeholder-zinc-700"
                required
                autoFocus
              />
            </div>

            {/* Success Summary Banner */}
            {successSummary && (
              <div className="bg-green-950/20 border border-green-900/40 text-green-400 p-3 rounded-lg text-xs flex items-start gap-2 font-mono">
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                <span>{successSummary}</span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-950/20 border border-red-900/40 text-red-400 p-3 rounded-lg text-xs flex items-start gap-2 font-mono">
                <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Bulk Add Failure Report */}
            {failedList.length > 0 && (
              <div className="border border-zinc-900 rounded-lg bg-zinc-950/50 p-3 space-y-2">
                <span className="text-[9px] font-mono text-yellow-550 uppercase tracking-wider block">
                  Some links could not be added:
                </span>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {failedList.map((f, idx) => (
                    <div key={idx} className="text-[11px] font-mono flex flex-col gap-0.5 bg-zinc-900/40 border border-zinc-900 p-2 rounded">
                      <span className="text-zinc-300 break-all">{f.url}</span>
                      <span className="text-red-400/90 text-[10px] flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 text-red-500" />
                        {f.reason}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-zinc-900 mt-5">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="px-4 py-2 rounded-lg text-xs font-mono text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent hover:border-zinc-900 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg text-xs font-mono text-zinc-950 bg-green-500 hover:bg-green-400 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-1.5"
              >
                {loading ? 'Adding & Syncing Batch...' : 'Add Monitor(s)'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
