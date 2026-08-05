import { NextResponse } from 'next/server';
import { DbService } from '@/lib/db';
import { calculateStatus } from '@/lib/status';
import { performSync } from '@/lib/sync';

export async function GET() {
  try {
    // 1. Fetch current stats to check the last sync time
    let stats = await DbService.getStats();

    // 2. Check if auto-sync is needed (older than 5 minutes)
    const lastSync = stats?.last_sync_time ? new Date(stats.last_sync_time).getTime() : 0;
    const now = Date.now();
    if (now - lastSync > 5 * 60 * 1000) {
      console.log('Auto-sync triggered by dashboard request (older than 5 mins)...');
      try {
        await performSync();
        // Refresh stats after the sync
        stats = await DbService.getStats();
      } catch (syncError) {
        console.error('Auto-sync during dashboard load failed:', syncError);
      }
    }

    // 3. Get raw participants and recalculate their statuses
    const rawParticipants = await DbService.getParticipants();
    const participants = rawParticipants.map((p) => {
      const currentStatus = calculateStatus(p.last_push);
      return {
        ...p,
        status: currentStatus
      };
    });

    // 4. Fetch the 50 most recent commits across all participants
    const commits = await DbService.getCommits(50);
    
    // 5. Recalculate stats active/idle/inactive counts based on dynamic status
    let active_count = 0;
    let idle_count = 0;
    let inactive_count = 0;
    
    participants.forEach((p) => {
      if (p.status === 'active') active_count++;
      else if (p.status === 'idle') idle_count++;
      else inactive_count++;
    });

    const updatedStats = {
      ...stats,
      active_count,
      idle_count,
      inactive_count
    };

    return NextResponse.json({
      success: true,
      participants,
      commits,
      stats: updatedStats
    });
  } catch (error: any) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;
