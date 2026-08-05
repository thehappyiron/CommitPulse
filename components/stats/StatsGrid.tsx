'use client';

import React, { useEffect, useRef } from 'react';
import { Users, GitCommit, Calendar, Activity, ZapOff, CheckCircle } from 'lucide-react';
import { DashboardStats } from '@/types';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';

interface StatsGridProps {
  stats: DashboardStats | null;
  loading: boolean;
}

function AnimatedNumber({ value }: { value: number }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, Math.round);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Animate from current state to the target value
    const animation = animate(count, value, { 
      duration: 0.8, 
      ease: [0.16, 1, 0.3, 1] // OutQuint curve
    });
    return () => animation.stop();
  }, [value, count]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
}

export default function StatsGrid({ stats, loading }: StatsGridProps) {
  // Format sync time into readable hh:mm:ss
  const getSyncTimeStr = (isoString: string | null) => {
    if (!isoString) return '--:--:--';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
    } catch {
      return '--:--:--';
    }
  };

  const statItems = [
    {
      title: 'Total Participants',
      value: stats?.total_participants ?? 0,
      isNumber: true,
      icon: Users,
      iconColor: 'text-zinc-500',
      description: 'Registered builders'
    },
    {
      title: 'Total Commits',
      value: stats?.total_commits ?? 0,
      isNumber: true,
      icon: GitCommit,
      iconColor: 'text-zinc-500',
      description: 'Historical project pushes'
    },
    {
      title: 'Commits Today',
      value: stats?.commits_today ?? 0,
      isNumber: true,
      icon: Calendar,
      iconColor: 'text-blue-500',
      description: 'Pushed since 00:00 UTC'
    },
    {
      title: 'Currently Active',
      value: stats?.active_count ?? 0,
      isNumber: true,
      icon: Activity,
      iconColor: 'text-green-500',
      description: 'Commit within last 30m',
      badge: 'Active'
    },
    {
      title: 'Inactive Builders',
      value: stats?.inactive_count ?? 0,
      isNumber: true,
      icon: ZapOff,
      iconColor: 'text-red-500',
      description: 'No activity in over 2h'
    },
    {
      title: 'Latest Sync Time',
      value: getSyncTimeStr(stats?.last_sync_time ?? null),
      isNumber: false,
      icon: CheckCircle,
      iconColor: 'text-green-400',
      description: 'Local polling server time'
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 px-6 py-6 border-b border-zinc-900">
      {statItems.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div
            key={idx}
            className="group relative bg-zinc-950/30 border border-zinc-900 rounded-lg p-4 flex flex-col justify-between hover:border-zinc-850 hover:bg-zinc-900/10 transition-all duration-200"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-medium text-zinc-400 uppercase tracking-wider">
                {item.title}
              </span>
              <Icon className={`w-4 h-4 ${item.iconColor} opacity-80`} />
            </div>

            {/* Value */}
            <div className="mt-4 flex items-baseline gap-2">
              {loading ? (
                <div className="h-8 w-20 bg-zinc-900 rounded shimmer" />
              ) : (
                <span className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-100 font-mono">
                  {item.isNumber ? (
                    <AnimatedNumber value={item.value as number} />
                  ) : (
                    <span className="text-xl md:text-2xl">{item.value}</span>
                  )}
                </span>
              )}

              {/* Status icon for Active card */}
              {item.badge && !loading && (
                <span className="relative flex h-2 w-2 mb-1">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
              )}
            </div>

            {/* Footer */}
            <span className="mt-1 text-[10px] text-zinc-400 font-light truncate">
              {item.description}
            </span>
          </div>
        );
      })}
    </div>
  );
}
