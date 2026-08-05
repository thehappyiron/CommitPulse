'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { SyncStatus } from '@/types';

interface HeaderProps {
  syncStatus: SyncStatus;
  lastSyncTime: string | null;
  onSync: () => void;
}

export default function DashboardHeader({ syncStatus, lastSyncTime, onSync }: HeaderProps) {
  const [timeStr, setTimeStr] = useState<string>('');
  const [relativeSyncStr, setRelativeSyncStr] = useState<string>('Never synced');

  // Update clock every second
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update relative sync time string
  useEffect(() => {
    if (!lastSyncTime) {
      setRelativeSyncStr('Never synced');
      return;
    }

    const updateRelative = () => {
      const diffMs = new Date().getTime() - new Date(lastSyncTime).getTime();
      const diffSecs = Math.floor(diffMs / 1000);
      const diffMins = Math.floor(diffSecs / 60);

      if (diffSecs < 10) {
        setRelativeSyncStr('Synced just now');
      } else if (diffSecs < 60) {
        setRelativeSyncStr(`Synced ${diffSecs}s ago`);
      } else if (diffMins < 60) {
        setRelativeSyncStr(`Synced ${diffMins}m ago`);
      } else {
        const diffHours = Math.floor(diffMins / 60);
        setRelativeSyncStr(`Synced ${diffHours}h ago`);
      }
    };

    updateRelative();
    const interval = setInterval(updateRelative, 10000); // update every 10s
    return () => clearInterval(interval);
  }, [lastSyncTime]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-900 bg-zinc-950/70 backdrop-blur-md px-6 py-4">
      <div className="mx-auto max-w-7xl flex items-center justify-between">
        
        {/* Left: Logo */}
        <div className="flex items-center gap-2">
          <div className="h-6 w-1 bg-green-500 rounded-full" />
          <span className="text-lg font-bold tracking-tight text-zinc-100 flex items-center gap-1.5 font-mono">
            COMMIT<span className="text-green-500">PULSE</span>
          </span>
          <span className="text-[10px] uppercase tracking-widest text-zinc-400 bg-zinc-900 px-1.5 py-0.5 rounded font-mono border border-zinc-800">
            v1.0
          </span>
        </div>

        {/* Right: Info and Sync Control */}
        <div className="flex items-center gap-6 text-sm text-zinc-400">
          {/* Live Ticking Clock */}
          <div className="hidden sm:flex items-center gap-1.5 text-zinc-400 font-mono bg-zinc-900/50 px-2.5 py-1 rounded border border-zinc-900">
            <Clock className="w-3.5 h-3.5 text-zinc-400" />
            <span>{timeStr || '00:00:00'}</span>
          </div>

          {/* GitHub Connectivity Indicator */}
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-xs font-mono font-medium text-zinc-300">GitHub API: OK</span>
          </div>

          {/* Sync Time Muted Status */}
          <div className="text-xs hidden md:block text-zinc-400 font-mono">
            {relativeSyncStr}
          </div>

          {/* Sync Button */}
          <button
            onClick={onSync}
            disabled={syncStatus === 'syncing'}
            className="flex items-center gap-2 text-xs font-mono text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 hover:border-zinc-700 px-3 py-1.5 rounded transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group active:scale-95"
            aria-label="Synchronize data with GitHub"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-100 ${syncStatus === 'syncing' ? 'animate-spin text-green-500' : ''}`} />
            <span>{syncStatus === 'syncing' ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        </div>

      </div>
    </header>
  );
}
