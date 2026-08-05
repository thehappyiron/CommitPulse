'use client';

import React, { useEffect, useMemo } from 'react';
import { X, ExternalLink, GitCommit, GitBranch, Calendar, Clock, Activity } from 'lucide-react';
import { Participant, Commit } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import GithubIcon from '@/components/ui/GithubIcon';

interface ParticipantDetailDrawerProps {
  participantId: string | null;
  participants: Participant[];
  commits: Commit[];
  onClose: () => void;
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const diffMs = new Date().getTime() - new Date(dateStr).getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 10) return 'just now';
  if (diffSecs < 60) return `${diffSecs}s ago`;
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

export default function ParticipantDetailDrawer({
  participantId,
  participants,
  commits,
  onClose,
}: ParticipantDetailDrawerProps) {
  // Find selected participant
  const participant = useMemo(() => {
    return participants.find((p) => p.id === participantId) || null;
  }, [participants, participantId]);

  // Find commits belonging to selected participant
  const participantCommits = useMemo(() => {
    if (!participantId) return [];
    return commits
      .filter((c) => c.participant_id === participantId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [commits, participantId]);

  // Add Escape key handler for closing the drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Prevent background scrolling when open
  useEffect(() => {
    if (participantId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [participantId]);

  // Generate 14-day contribution graph data
  const contributionData = useMemo(() => {
    const data = [];
    const now = new Date();
    
    // Create mapping of date string (YYYY-MM-DD) to commit counts
    const commitCountsByDate: Record<string, number> = {};
    participantCommits.forEach((c) => {
      try {
        const dateStr = new Date(c.date).toISOString().split('T')[0];
        commitCountsByDate[dateStr] = (commitCountsByDate[dateStr] || 0) + 1;
      } catch {}
    });

    for (let i = 13; i >= 0; i--) {
      const date = new Date();
      date.setDate(now.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const count = commitCountsByDate[dateStr] || 0;
      
      data.push({
        dateStr,
        label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        count,
      });
    }
    return data;
  }, [participantCommits]);

  return (
    <AnimatePresence>
      {participant && (
        <>
          {/* Overlay Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-45"
            aria-hidden="true"
          />

          {/* Sliding Drawer Container */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-zinc-950 border-l border-zinc-900 shadow-2xl z-50 flex flex-col h-full font-sans"
            role="dialog"
            aria-modal="true"
            aria-label={`${participant.name} detailed profile`}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-900 bg-zinc-950">
              <span className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                Builder Profile
              </span>
              <button
                onClick={onClose}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              
              {/* Profile Overview Card */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full border border-zinc-900 overflow-hidden bg-zinc-900 flex-shrink-0">
                  <img
                    src={participant.avatar_url || `https://avatars.githubusercontent.com/${participant.owner}`}
                    alt={`${participant.name}'s avatar`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${participant.github_username}`;
                    }}
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <h2 className="text-xl font-bold text-zinc-100 truncate">
                    {participant.name}
                  </h2>
                  <a
                    href={`https://github.com/${participant.github_username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-zinc-400 hover:text-zinc-200 flex items-center gap-1 mt-0.5 transition-colors w-fit"
                  >
                    <span>@{participant.github_username}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Repo Access Section */}
              <div className="bg-zinc-950 p-4 border border-zinc-900 rounded-lg flex items-center justify-between">
                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest">Repository</span>
                  <span className="text-xs font-mono font-medium text-zinc-200 truncate max-w-[320px]">
                    {participant.owner}/{participant.repo}
                  </span>
                </div>
                <a
                  href={participant.repo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-850 px-2.5 py-1.5 rounded border border-zinc-850 hover:border-zinc-700 transition-colors"
                >
                  <GithubIcon className="w-3 h-3" />
                  <span>GitHub</span>
                </a>
              </div>

              {/* Grid of Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-zinc-950 border border-zinc-900 p-3 rounded-lg text-center">
                  <div className="text-[9px] font-mono text-zinc-400">TOTAL COMMITS</div>
                  <div className="text-lg font-mono font-bold text-zinc-200 mt-1">
                    {participant.total_commits}
                  </div>
                </div>
                <div className="bg-zinc-950 border border-zinc-900 p-3 rounded-lg text-center">
                  <div className="text-[9px] font-mono text-zinc-400">TODAY'S COMMITS</div>
                  <div className={`text-lg font-mono font-bold mt-1 ${participant.today_commits > 0 ? 'text-blue-400' : 'text-zinc-400'}`}>
                    {participant.today_commits}
                  </div>
                </div>
                <div className="bg-zinc-950 border border-zinc-900 p-3 rounded-lg text-center">
                  <div className="text-[9px] font-mono text-zinc-400">STATUS</div>
                  <div className="mt-1.5 flex items-center justify-center gap-1.5">
                    {participant.status === 'active' ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                        <span className="text-[10px] font-mono uppercase text-green-400 font-semibold">Active</span>
                      </>
                    ) : participant.status === 'idle' ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                        <span className="text-[10px] font-mono uppercase text-yellow-550">Idle</span>
                      </>
                    ) : (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        <span className="text-[10px] font-mono uppercase text-red-500">Inactive</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Contribution Activity Grid (Last 14 Days) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span>LAST 14 DAYS ACTIVITY</span>
                  <span>{participant.last_push ? `Last active ${formatRelativeTime(participant.last_push)}` : 'No push log'}</span>
                </div>
                <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-lg flex items-center justify-between gap-1">
                  {contributionData.map((d, index) => {
                    const count = d.count;
                    // Color classes based on count
                    const colorClass =
                      count === 0 ? 'bg-zinc-900 border border-zinc-950 hover:bg-zinc-850' :
                      count <= 2 ? 'bg-green-950/80 border border-green-900/10 hover:bg-green-900/50' :
                      count <= 4 ? 'bg-green-800/80 border border-green-700/10 hover:bg-green-700/70' :
                      'bg-green-500 border border-green-400 hover:bg-green-400';

                    return (
                      <div
                        key={index}
                        title={`${count} commit${count === 1 ? '' : 's'} on ${d.label}`}
                        className={`w-7 h-7 rounded-sm flex flex-col items-center justify-center text-[9px] font-mono transition-colors ${colorClass} text-zinc-400 hover:text-white relative group cursor-help`}
                      >
                        <span className={count > 0 ? 'text-zinc-200 font-bold' : 'text-zinc-700'}>{count}</span>
                        {/* Hover date label */}
                        <div className="absolute bottom-full mb-1 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[8px] whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-10 font-sans shadow-lg text-zinc-300">
                          {d.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Commit History Timeline */}
              <div className="space-y-3">
                <div className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <GitCommit className="w-3.5 h-3.5" />
                  <span>Commit Log ({participantCommits.length})</span>
                </div>

                {participantCommits.length === 0 ? (
                  <div className="text-center py-8 text-zinc-400 text-xs font-mono border border-dashed border-zinc-900 rounded-lg">
                    No commits loaded for this repository yet.
                  </div>
                ) : (
                  <div className="relative border-l border-zinc-900 pl-4 ml-2 space-y-5">
                    {participantCommits.map((c) => {
                      const dateObj = new Date(c.date);
                      const timeStr = dateObj.toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false
                      });
                      const dateStr = dateObj.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric'
                      });

                      return (
                        <div key={c.id} className="relative group/item">
                          {/* Timeline node */}
                          <div className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-zinc-900 border border-zinc-750 group-hover/item:border-green-500 transition-colors" />

                          <div className="space-y-1">
                            {/* Message */}
                            <p className="text-xs font-medium text-zinc-200 leading-normal group-hover/item:text-zinc-150 transition-colors">
                              {c.message}
                            </p>

                            {/* Telemetry info */}
                            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-zinc-400">
                              <span className="text-zinc-300 bg-zinc-900/60 border border-zinc-900 px-1 py-0.5 rounded text-[9px] font-semibold">
                                {c.sha.substring(0, 7)}
                              </span>
                              <span className="flex items-center gap-0.5">
                                <GitBranch className="w-2.5 h-2.5" />
                                {c.branch}
                              </span>
                              <span className="flex items-center gap-0.5">
                                <Calendar className="w-2.5 h-2.5" />
                                {dateStr}
                              </span>
                              <span className="flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                {timeStr}
                              </span>
                              
                              <a
                                href={c.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-auto p-0.5 text-zinc-650 hover:text-zinc-300 transition-colors"
                                title="View on GitHub"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
