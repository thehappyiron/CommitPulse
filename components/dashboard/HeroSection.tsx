'use client';

import React, { useEffect, useState } from 'react';
import { Radio } from 'lucide-react';

interface HeroSectionProps {
  lastSyncTime: string | null;
}

export default function HeroSection({ lastSyncTime }: HeroSectionProps) {
  const [syncedText, setSyncedText] = useState<string>('Syncing status...');

  useEffect(() => {
    if (!lastSyncTime) {
      setSyncedText('Not synced yet');
      return;
    }

    const updateText = () => {
      const diffMs = new Date().getTime() - new Date(lastSyncTime).getTime();
      const diffMins = Math.floor(diffMs / 60000);

      if (diffMins < 1) {
        setSyncedText('Synced just now');
      } else if (diffMins === 1) {
        setSyncedText('Synced 1 minute ago');
      } else {
        setSyncedText(`Synced ${diffMins} minutes ago`);
      }
    };

    updateText();
    const interval = setInterval(updateText, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, [lastSyncTime]);

  return (
    <section className="relative px-6 pt-12 pb-8 border-b border-zinc-900 overflow-hidden">
      {/* Background ambient light */}
      <div className="absolute top-0 left-1/4 -translate-y-1/2 w-[500px] h-[250px] bg-green-500/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-0 right-1/4 -translate-y-1/2 w-[400px] h-[200px] bg-blue-500/5 blur-[100px] rounded-full pointer-events-none" />

      <div className="mx-auto max-w-7xl flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
        
        {/* Title and Subtitle */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {/* Live Indicator Badge */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-green-500/10 border border-green-500/20 text-green-400">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              <span>LIVE TRACKING</span>
            </div>
            
            <div className="text-[10px] font-mono text-zinc-500">
              {syncedText}
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-zinc-100 font-sans">
            Hackathon Live Activity
          </h1>
          
          <p className="text-sm md:text-base text-zinc-400 max-w-2xl font-light">
            Monitor repository commits, active pushing trends, and coding status from every participant in real time.
          </p>
        </div>

        {/* Optional decorative telemetry code */}
        <div className="hidden lg:block text-right font-mono text-[10px] text-zinc-650 bg-zinc-950 p-3 rounded border border-zinc-900 max-w-xs">
          <div className="text-zinc-500">// Real-time feed stream</div>
          <div>STATUS: ACTIVE</div>
          <div>INTERVAL: 5M_POLL</div>
          <div>TARGETS: HACKATHON BUILDERS</div>
        </div>

      </div>
    </section>
  );
}
