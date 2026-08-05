'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Participant, Commit, DashboardStats, SyncStatus } from '@/types';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import HeroSection from '@/components/dashboard/HeroSection';
import StatsGrid from '@/components/stats/StatsGrid';
import Leaderboard from '@/components/leaderboard/Leaderboard';
import ParticipantGrid from '@/components/table/ParticipantGrid';
import ParticipantDetailDrawer from '@/components/dashboard/ParticipantDetailDrawer';
import AddRepoModal from '@/components/dashboard/AddRepoModal';
import { Heart, Shield } from 'lucide-react';

export default function Home() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Fetch all dashboard data from API
  const fetchDashboardData = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Dashboard data fetch failed');
      const data = await res.json();
      if (data.success) {
        setParticipants(data.participants);
        setCommits(data.commits);
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sync now command
  const handleSync = async () => {
    if (syncStatus === 'syncing') return;
    setSyncStatus('syncing');
    
    try {
      const res = await fetch('/api/sync', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) throw new Error('Sync request failed');
      const data = await res.json();
      
      if (data.success) {
        setSyncStatus('success');
        await fetchDashboardData();
      } else {
        setSyncStatus('failed');
      }
    } catch (err) {
      console.error('Trigger sync error:', err);
      setSyncStatus('failed');
    } finally {
      // Return status button to idle after 3s
      setTimeout(() => setSyncStatus('idle'), 3000);
    }
  };

  // Add new repository monitors (supports single and bulk)
  const handleAddParticipants = async (repoUrls: string[]) => {
    try {
      const res = await fetch('/api/participants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_urls: repoUrls })
      });
      const data = await res.json();
      if (data.success) {
        await fetchDashboardData();
        return { 
          success: true, 
          added: data.added || [], 
          failed: data.failed || [],
          errors: data.errors || [],
          message: data.message
        };
      } else {
        return { 
          success: false, 
          error: data.error || 'Failed to add repository monitors.',
          failed: data.failed || [],
          errors: data.errors || []
        };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network request failed.' };
    }
  };

  // Delete repository monitor
  const handleDeleteParticipant = async (participantId: string) => {
    try {
      const res = await fetch(`/api/participants?id=${participantId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        if (selectedParticipantId === participantId) {
          setSelectedParticipantId(null);
        }
        await fetchDashboardData();
      } else {
        alert(data.error || 'Failed to delete repository monitor.');
      }
    } catch (err: any) {
      alert(err.message || 'Network request failed.');
    }
  };

  // On mount: load data, schedule periodic refreshing every 30 seconds
  useEffect(() => {
    fetchDashboardData(true);
    
    const refreshInterval = setInterval(() => {
      fetchDashboardData(false); // Refresh silently in the background
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [fetchDashboardData]);

  const handleOpenDrawer = (id: string) => {
    setSelectedParticipantId(id);
  };

  const handleCloseDrawer = () => {
    setSelectedParticipantId(null);
  };

  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-150 selection:bg-green-500/20 selection:text-green-400">
      
      {/* Top sticky navigation */}
      <DashboardHeader
        syncStatus={syncStatus}
        lastSyncTime={stats?.last_sync_time ?? null}
        onSync={handleSync}
      />

      {/* Main Container */}
      <main className="flex-1 flex flex-col">
        
        {/* Hero Section */}
        <HeroSection lastSyncTime={stats?.last_sync_time ?? null} />

        {/* Aggregate Stats Cards */}
        <StatsGrid stats={stats} loading={loading} />

        {/* Top Performers Leaderboard */}
        <Leaderboard
          participants={participants}
          loading={loading}
          onParticipantClick={handleOpenDrawer}
        />

        {/* Sortable Participant Table */}
        <ParticipantGrid
          participants={participants}
          loading={loading}
          onParticipantClick={handleOpenDrawer}
          onAddRepoClick={() => setIsAddModalOpen(true)}
          onDeleteClick={handleDeleteParticipant}
        />

      </main>

      {/* Side Profile Slide-out Drawer */}
      <ParticipantDetailDrawer
        participantId={selectedParticipantId}
        participants={participants}
        commits={commits}
        onClose={handleCloseDrawer}
      />

      {/* Add Repository Modal */}
      <AddRepoModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddParticipants}
      />

      {/* Footer */}
      <footer className="mt-auto border-t border-zinc-900 bg-zinc-950 py-8 px-6 text-xs text-zinc-550 font-mono">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Left: Metadata */}
          <div className="flex items-center gap-3">
            <span>CommitPulse v1.0.0</span>
            <span className="text-zinc-800">•</span>
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-zinc-650" />
              <span>GitHub API: Authorized</span>
            </div>
          </div>

          {/* Center: Mission */}
          <div className="text-zinc-600 text-center sm:text-left">
            Real-time GitHub Monitoring for Hackathons
          </div>

          {/* Right: Credits */}
          <div className="flex items-center gap-1 text-zinc-600">
            <span>Engineered with</span>
            <Heart className="w-3 h-3 text-red-650 fill-red-950/20" />
            <span>by Antigravity</span>
          </div>

        </div>
      </footer>

    </div>
  );
}
