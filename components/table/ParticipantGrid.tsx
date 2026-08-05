'use client';

import React, { useState, useMemo } from 'react';
import { Search, ExternalLink, GitCommit, GitPullRequest, ArrowUpDown, ChevronDown, Check, User, Trash2 } from 'lucide-react';
import { Participant } from '@/types';

interface ParticipantGridProps {
  participants: Participant[];
  loading: boolean;
  onParticipantClick: (participantId: string) => void;
  onAddRepoClick: () => void;
  onDeleteClick: (participantId: string) => void;
}

type FilterStatus = 'all' | 'active' | 'idle' | 'inactive';
type SortOption = 'most-commits' | 'least-commits' | 'recently-updated' | 'alphabetical';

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

export default function ParticipantGrid({ participants, loading, onParticipantClick, onAddRepoClick, onDeleteClick }: ParticipantGridProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recently-updated');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Participant | null>(null);

  const sortOptions: { label: string; value: SortOption }[] = [
    { label: 'Recently Updated', value: 'recently-updated' },
    { label: 'Most Commits', value: 'most-commits' },
    { label: 'Least Commits', value: 'least-commits' },
    { label: 'Alphabetical', value: 'alphabetical' }
  ];

  // Perform search, filter, and sorting
  const filteredParticipants = useMemo(() => {
    return participants
      .filter((p) => {
        // Search filter
        const matchSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.github_username.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.repo.toLowerCase().includes(searchQuery.toLowerCase());

        // Status filter
        const matchStatus = statusFilter === 'all' || p.status === statusFilter;

        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        // Sorting logic
        if (sortBy === 'most-commits') {
          return b.total_commits - a.total_commits;
        }
        if (sortBy === 'least-commits') {
          return a.total_commits - b.total_commits;
        }
        if (sortBy === 'alphabetical') {
          return a.name.localeCompare(b.name);
        }
        if (sortBy === 'recently-updated') {
          const timeA = a.last_push ? new Date(a.last_push).getTime() : 0;
          const timeB = b.last_push ? new Date(b.last_push).getTime() : 0;
          return timeB - timeA;
        }
        return 0;
      });
  }, [participants, searchQuery, statusFilter, sortBy]);

  const activeSortLabel = sortOptions.find((o) => o.value === sortBy)?.label || 'Sort';

  if (loading) {
    return (
      <div className="px-6 py-8 mx-auto max-w-7xl">
        <div className="h-8 w-48 bg-zinc-900 rounded mb-6 shimmer" />
        <div className="border border-zinc-900 rounded-lg p-6 space-y-4">
          <div className="h-10 bg-zinc-900 rounded shimmer" />
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-12 bg-zinc-900/60 rounded shimmer" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (participants.length === 0) {
    return (
      <section className="px-6 py-12 mx-auto max-w-7xl">
        <div className="flex flex-col items-center justify-center py-24 border border-dashed border-zinc-900 rounded-xl bg-zinc-950/20 p-6">
          <div className="bg-zinc-900 p-4 rounded-full border border-zinc-850 mb-4">
            <GitCommit className="w-8 h-8 text-green-500" />
          </div>
          <h3 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wider">No repositories are currently being monitored</h3>
          <p className="text-xs text-zinc-400 max-w-md text-center mt-2 font-light">
            Monitor GitHub repositories of hackathon participants in real time. Add your first builder repository to start tracking.
          </p>
          <button
            onClick={onAddRepoClick}
            className="mt-6 flex items-center gap-2 bg-green-500 hover:bg-green-450 text-xs font-mono text-zinc-950 font-semibold px-4 py-2.5 rounded-lg cursor-pointer transition-all duration-200 active:scale-95"
          >
            <span>+ Add First Repository</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="px-6 py-8 mx-auto max-w-7xl">
      
      {/* Search and Filters Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by name, repo, or username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950/40 border border-zinc-900 focus:border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 outline-none transition-all duration-200 font-sans"
            aria-label="Search participants"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Segmented Tabs */}
          <div className="flex items-center bg-zinc-950 p-1 rounded-lg border border-zinc-900">
            {(['all', 'active', 'idle', 'inactive'] as FilterStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 text-xs font-mono capitalize rounded-md transition-all duration-200 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-zinc-900 text-zinc-100 border border-zinc-800 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {/* Sort Selection dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsSortOpen(!isSortOpen)}
              className="flex items-center gap-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-900 hover:border-zinc-800 text-xs font-mono text-zinc-200 px-3.5 py-2 rounded-lg cursor-pointer transition-all duration-200"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
              <span>{activeSortLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>
            
            {isSortOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsSortOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-48 bg-zinc-950 border border-zinc-900 rounded-lg p-1.5 shadow-xl z-20">
                  {sortOptions.map((o) => (
                    <button
                      key={o.value}
                      onClick={() => {
                        setSortBy(o.value);
                        setIsSortOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-md text-xs font-mono text-zinc-400 hover:text-zinc-150 hover:bg-zinc-900 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>{o.label}</span>
                      {sortBy === o.value && <Check className="w-3.5 h-3.5 text-green-500" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Add Repository Button */}
          <button
            onClick={onAddRepoClick}
            className="flex items-center gap-2 bg-green-500 hover:bg-green-450 text-xs font-mono text-zinc-950 font-semibold px-3.5 py-2 rounded-lg cursor-pointer transition-all duration-200 active:scale-95"
          >
            <span>+ Add Repository</span>
          </button>
        </div>

      </div>

      {/* Main Table / Grid cards */}
      {filteredParticipants.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border border-dashed border-zinc-900 rounded-xl bg-zinc-950/10">
          <GitCommit className="w-8 h-8 text-zinc-700 mb-3" />
          <p className="text-sm font-mono text-zinc-400">No participants match your filters.</p>
          <p className="text-xs text-zinc-650 mt-1">Try clearing search text or resetting filters.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block border border-zinc-900 rounded-xl bg-zinc-950/20 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-900 bg-zinc-950/50 text-[10px] font-mono text-zinc-400 uppercase tracking-wider sticky top-0">
                    <th className="py-4 px-4 font-medium">Builder</th>
                    <th className="py-4 px-4 font-medium">Repository</th>
                    <th className="py-4 px-4 font-medium text-center">Status</th>
                    <th className="py-4 px-4 font-medium text-right">Commits Today</th>
                    <th className="py-4 px-4 font-medium text-right">Total Commits</th>
                    <th className="py-4 px-4 font-medium text-right">Last Pushed</th>
                    <th className="py-4 px-4 font-medium max-w-[280px]">Latest Message</th>
                    <th className="py-4 px-4 font-medium text-center w-12">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900/60">
                  {filteredParticipants.map((p) => {
                    const avatar = p.avatar_url || `https://avatars.githubusercontent.com/${p.owner}`;
                    
                    return (
                      <tr
                        key={p.id}
                        onClick={() => onParticipantClick(p.id)}
                        className="hover:bg-zinc-900/10 cursor-pointer transition-colors group"
                      >
                        {/* Builder info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full border border-zinc-900 overflow-hidden flex-shrink-0">
                              <img
                                src={avatar}
                                alt={`${p.name} avatar`}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${p.github_username}`;
                                }}
                              />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-sm font-semibold text-zinc-200 group-hover:text-zinc-100 transition-colors truncate">
                                {p.name}
                              </span>
                              <span className="text-xs font-mono text-zinc-400 truncate">
                                @{p.github_username}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Repo details */}
                        <td className="py-3.5 px-4 min-w-[140px]">
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm text-zinc-300 truncate">
                              {p.repo}
                            </span>
                            <a
                              href={p.repo_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()} // Prevent drawer trigger
                              className="text-[10px] font-mono text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors w-fit"
                            >
                              <span>{p.owner}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </td>

                        {/* Status badge */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-zinc-900 bg-zinc-950">
                            {p.status === 'active' && (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                <span className="text-[10px] font-mono font-medium text-green-400">Active</span>
                              </>
                            )}
                            {p.status === 'idle' && (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                                <span className="text-[10px] font-mono font-medium text-yellow-500">Idle</span>
                              </>
                            )}
                            {p.status === 'inactive' && (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                <span className="text-[10px] font-mono font-medium text-red-500">Inactive</span>
                              </>
                            )}
                          </div>
                        </td>

                        {/* Today's Commits */}
                        <td className="py-3.5 px-4 text-right">
                          <span className={`text-sm font-mono ${p.today_commits > 0 ? 'text-blue-400 font-bold' : 'text-zinc-400'}`}>
                            {p.today_commits}
                          </span>
                        </td>

                        {/* Total commits */}
                        <td className="py-3.5 px-4 text-right">
                          <span className="text-sm font-mono text-zinc-300 font-medium">
                            {p.total_commits}
                          </span>
                        </td>

                        {/* Last Pushed */}
                        <td className="py-3.5 px-4 text-right">
                          <span className="text-xs font-mono text-zinc-400 whitespace-nowrap">
                            {formatRelativeTime(p.last_push)}
                          </span>
                        </td>

                        {/* Latest message */}
                        <td className="py-3.5 px-4 max-w-[280px]">
                          <p className="text-xs text-zinc-400 font-light truncate">
                            {p.last_commit_message || <span className="text-zinc-500 italic font-mono text-[10px]">No commits logged</span>}
                          </p>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(p);
                            }}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-950/40 transition-all cursor-pointer active:scale-95"
                            title="Delete Monitor"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Card View */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {filteredParticipants.map((p) => {
              const avatar = p.avatar_url || `https://avatars.githubusercontent.com/${p.owner}`;
              
              return (
                <div
                  key={p.id}
                  onClick={() => onParticipantClick(p.id)}
                  className="bg-zinc-950/20 border border-zinc-900 hover:border-zinc-800 p-4 rounded-xl space-y-4 cursor-pointer active:scale-[0.99] transition-all"
                >
                  {/* Header: Avatar, Name, Status */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border border-zinc-900 overflow-hidden flex-shrink-0">
                        <img
                          src={avatar}
                          alt={`${p.name} avatar`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold text-zinc-200 truncate">
                          {p.name}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">
                          @{p.github_username}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-zinc-900 bg-zinc-950">
                        {p.status === 'active' && <span className="h-1.5 w-1.5 rounded-full bg-green-500" />}
                        {p.status === 'idle' && <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />}
                        {p.status === 'inactive' && <span className="h-1.5 w-1.5 rounded-full bg-red-500" />}
                        <span className="text-[9px] font-mono uppercase text-zinc-400">{p.status}</span>
                      </div>
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(p);
                        }}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 border border-zinc-900 bg-zinc-950 hover:border-red-950/40 transition-all cursor-pointer"
                        title="Delete Monitor"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Body: Repository */}
                  <div className="bg-zinc-950 p-2.5 rounded-lg border border-zinc-900/60 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono text-zinc-400">REPOSITORY</span>
                      <span className="text-xs text-zinc-300 font-mono font-medium truncate max-w-[200px]">
                        {p.repo}
                      </span>
                    </div>
                    <a
                      href={p.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-zinc-400 hover:text-zinc-200 transition-colors p-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Stats Row */}
                  <div className="grid grid-cols-3 gap-2 text-center border-t border-zinc-900 pt-3">
                    <div>
                      <div className="text-[9px] font-mono text-zinc-400">COMMITS TODAY</div>
                      <div className={`text-sm font-mono font-bold ${p.today_commits > 0 ? 'text-blue-400' : 'text-zinc-400'}`}>
                        {p.today_commits}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono text-zinc-400">TOTAL COMMITS</div>
                      <div className="text-sm font-mono font-semibold text-zinc-300">
                        {p.total_commits}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-mono text-zinc-400">LAST PUSH</div>
                      <div className="text-[10px] font-mono text-zinc-400 truncate">
                        {formatRelativeTime(p.last_push)}
                      </div>
                    </div>
                  </div>

                  {/* Commit message footer */}
                  {p.last_commit_message && (
                    <div className="border-t border-zinc-900/40 pt-2">
                      <p className="text-[10px] text-zinc-400 font-light line-clamp-1 italic">
                        "{p.last_commit_message}"
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] transition-opacity duration-300"
            onClick={() => setDeleteTarget(null)}
          />

          {/* Dialog Container */}
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div 
              className="w-full max-w-sm bg-zinc-950 border border-zinc-900 rounded-xl p-5 shadow-2xl relative flex flex-col font-sans"
              role="dialog"
              aria-modal="true"
            >
              {/* Header */}
              <div className="flex items-center gap-2 text-red-500 font-mono text-[10px] uppercase tracking-wider mb-2">
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Monitor</span>
              </div>

              {/* Title & Desc */}
              <h4 className="text-sm font-bold text-zinc-100 mb-1">
                Stop tracking {deleteTarget.name}?
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                This will remove the repository monitor for <span className="font-mono text-zinc-200">@{deleteTarget.github_username}</span>. All stored commit statistics and history for this user will be permanently deleted.
              </p>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-900 mt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-mono text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent hover:border-zinc-900 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteClick(deleteTarget.id);
                    setDeleteTarget(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-mono bg-zinc-900 hover:bg-red-950/80 hover:text-red-400 text-zinc-200 border border-zinc-850 hover:border-red-900/50 transition-colors duration-200 cursor-pointer font-medium"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </>
      )}

    </section>
  );
}
