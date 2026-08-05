'use client';

import React from 'react';
import { Trophy, GitCommit, ExternalLink, Award, Medal } from 'lucide-react';
import { Participant } from '@/types';

interface LeaderboardProps {
  participants: Participant[];
  loading: boolean;
  onParticipantClick: (participantId: string) => void;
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

export default function Leaderboard({ participants, loading, onParticipantClick }: LeaderboardProps) {
  // Sort participants by total_commits descending, then by today_commits descending, then by last_push descending
  const rankedParticipants = React.useMemo(() => {
    return [...participants].sort((a, b) => {
      if (b.total_commits !== a.total_commits) {
        return b.total_commits - a.total_commits;
      }
      if (b.today_commits !== a.today_commits) {
        return b.today_commits - a.today_commits;
      }
      const aTime = a.last_push ? new Date(a.last_push).getTime() : 0;
      const bTime = b.last_push ? new Date(b.last_push).getTime() : 0;
      return bTime - aTime;
    });
  }, [participants]);

  if (loading) {
    return (
      <div className="px-6 py-6 border-b border-zinc-900 bg-zinc-950/10">
        <div className="mx-auto max-w-7xl">
          <div className="h-6 w-36 bg-zinc-900 rounded mb-6 shimmer" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-44 bg-zinc-900/40 border border-zinc-900 rounded-lg p-6 shimmer" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const podium = rankedParticipants.slice(0, 3);
  const runnersUp = rankedParticipants.slice(3, 8);

  const getPodiumStyle = (rank: number) => {
    switch (rank) {
      case 0: // 1st
        return {
          borderColor: 'border-yellow-500/40 hover:border-yellow-500/60',
          bgGlow: 'bg-yellow-500/5',
          textAccent: 'text-yellow-400',
          medalColor: 'text-yellow-500',
          labelText: '1st Place'
        };
      case 1: // 2nd
        return {
          borderColor: 'border-zinc-400/40 hover:border-zinc-400/60',
          bgGlow: 'bg-zinc-400/5',
          textAccent: 'text-zinc-300',
          medalColor: 'text-zinc-400',
          labelText: '2nd Place'
        };
      case 2: // 3rd
        return {
          borderColor: 'border-amber-700/40 hover:border-amber-700/60',
          bgGlow: 'bg-amber-700/5',
          textAccent: 'text-amber-500',
          medalColor: 'text-amber-600',
          labelText: '3rd Place'
        };
      default:
        return {
          borderColor: 'border-zinc-900 hover:border-zinc-800',
          bgGlow: 'bg-zinc-950/20',
          textAccent: 'text-zinc-400',
          medalColor: 'text-zinc-500',
          labelText: 'Runner'
        };
    }
  };

  return (
    <section className="px-6 py-8 border-b border-zinc-900 bg-zinc-950/10">
      <div className="mx-auto max-w-7xl">
        
        {/* Header */}
        <div className="flex items-center gap-2 mb-6">
          <Trophy className="w-4 h-4 text-yellow-500" />
          <h2 className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
            Current Leaderboard
          </h2>
        </div>

        {rankedParticipants.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-zinc-400 text-xs font-mono border border-dashed border-zinc-900 rounded-lg">
            No participants to display. Leaderboard will update dynamically as repositories are added.
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Podium Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Render 2nd place on left, 1st place in middle, 3rd place on right for visual podium layout */}
              {[1, 0, 2].map((podiumIndex) => {
                const p = podium[podiumIndex];
                if (!p) return null;
                const style = getPodiumStyle(podiumIndex);
                const avatar = p.avatar_url || `https://avatars.githubusercontent.com/${p.owner}`;

                return (
                  <div
                    key={p.id}
                    onClick={() => onParticipantClick(p.id)}
                    className={`relative cursor-pointer overflow-hidden rounded-xl border p-5 bg-zinc-950/40 hover:bg-zinc-900/10 transition-all duration-300 ${style.borderColor} ${style.bgGlow} group flex flex-col justify-between min-h-[190px]`}
                  >
                    {/* Rank Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${style.textAccent}`}>
                        {style.labelText}
                      </span>
                      <Medal className={`w-5 h-5 ${style.medalColor}`} />
                    </div>

                    {/* Builder Info */}
                    <div className="flex items-center gap-4.5 my-2">
                      <div className="w-12 h-12 rounded-full border border-zinc-900 overflow-hidden bg-zinc-900 flex-shrink-0 relative group-hover:scale-105 transition-transform">
                        <img src={avatar} alt={p.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <h3 className="text-base font-bold text-zinc-100 truncate group-hover:text-white transition-colors">
                          {p.name}
                        </h3>
                        <span className="text-xs font-mono text-zinc-400 truncate">
                          @{p.github_username}
                        </span>
                      </div>
                    </div>

                    {/* Stats & Repo */}
                    <div className="border-t border-zinc-900/60 pt-3.5 mt-4 flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[8px] font-mono text-zinc-400 uppercase tracking-widest">Repository</span>
                        <span className="text-[11px] font-mono text-zinc-200 truncate max-w-[130px]">{p.repo}</span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-[8px] font-mono text-zinc-400 uppercase tracking-widest block">Today</span>
                          <span className={`text-sm font-mono font-bold ${p.today_commits > 0 ? 'text-blue-400' : 'text-zinc-400'}`}>
                            {p.today_commits}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[8px] font-mono text-zinc-400 uppercase tracking-widest block">Total</span>
                          <span className={`text-sm font-mono font-bold ${style.textAccent}`}>
                            {p.total_commits}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Runners Up List (Ranks 4-8) */}
            {runnersUp.length > 0 && (
              <div className="border border-zinc-900 rounded-xl bg-zinc-950/20 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-900 bg-zinc-950/50 text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
                        <th className="py-3 px-4 text-center w-12 font-medium">Rank</th>
                        <th className="py-3 px-4 font-medium">Builder</th>
                        <th className="py-3 px-4 font-medium">Repository</th>
                        <th className="py-3 px-4 font-medium text-center">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Commits Today</th>
                        <th className="py-3 px-4 font-medium text-right">Total Commits</th>
                        <th className="py-3 px-4 font-medium text-right">Last Pushed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900/60 font-sans">
                      {runnersUp.map((p, idx) => {
                        const rankNum = idx + 4;
                        const avatar = p.avatar_url || `https://avatars.githubusercontent.com/${p.owner}`;

                        return (
                          <tr
                            key={p.id}
                            onClick={() => onParticipantClick(p.id)}
                            className="hover:bg-zinc-900/10 cursor-pointer transition-colors group text-sm"
                          >
                            {/* Rank */}
                            <td className="py-3 px-4 text-center font-mono font-semibold text-zinc-450 text-xs">
                              #{rankNum}
                            </td>

                            {/* Builder */}
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-6.5 h-6.5 rounded-full border border-zinc-900 overflow-hidden flex-shrink-0">
                                  <img src={avatar} alt={p.name} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <span className="font-semibold text-zinc-200 group-hover:text-zinc-150 transition-colors truncate">
                                    {p.name}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-400 truncate">
                                    @{p.github_username}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Repo */}
                            <td className="py-3 px-4 min-w-[120px]">
                              <div className="flex flex-col min-w-0">
                                <span className="text-zinc-300 font-mono text-xs truncate">{p.repo}</span>
                                <span className="text-[9px] font-mono text-zinc-400 truncate">{p.owner}</span>
                              </div>
                            </td>

                            {/* Status */}
                            <td className="py-3 px-4 text-center">
                              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-zinc-900 bg-zinc-950">
                                {p.status === 'active' && <span className="h-1.2 w-1.2 rounded-full bg-green-500" />}
                                {p.status === 'idle' && <span className="h-1.2 w-1.2 rounded-full bg-yellow-500" />}
                                {p.status === 'inactive' && <span className="h-1.2 w-1.2 rounded-full bg-red-500" />}
                                <span className="text-[8px] font-mono uppercase text-zinc-400">{p.status}</span>
                              </div>
                            </td>

                            {/* Commits Today */}
                            <td className="py-3 px-4 text-right font-mono font-medium">
                              <span className={p.today_commits > 0 ? 'text-blue-400 font-bold' : 'text-zinc-400'}>
                                {p.today_commits}
                              </span>
                            </td>

                            {/* Total Commits */}
                            <td className="py-3 px-4 text-right font-mono font-bold text-zinc-300">
                              {p.total_commits}
                            </td>

                            {/* Last Pushed */}
                            <td className="py-3 px-4 text-right font-mono text-xs text-zinc-400">
                              {formatRelativeTime(p.last_push)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </section>
  );
}
