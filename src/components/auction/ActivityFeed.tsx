'use client';

import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '@/lib/store';
import { timeAgo } from '@/lib/utils';

const EVENT_ICONS: Record<string, string> = {
  room_created: '🏠',
  member_joined: '👋',
  settings_changed: '⚙️',
  player_imported: '📥',
  player_retained: '📌',
  player_nominated: '🎯',
  bid_placed: '💰',
  player_sold: '🔨',
  player_unsold: '❌',
  auction_started: '⚡',
  auction_ended: '🏁',
};

const EVENT_COLORS: Record<string, string> = {
  player_sold: 'text-emerald-400',
  player_unsold: 'text-red-400/70',
  bid_placed: 'text-amber-400',
  player_nominated: 'text-blue-400',
  player_retained: 'text-purple-400',
  auction_started: 'text-emerald-400',
  auction_ended: 'text-amber-400',
};

export function ActivityFeed() {
  const { activityLog } = useRoomStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to top on new entry
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [activityLog.length]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 pt-3 pb-2 flex items-center justify-between">
        <p className="text-white/30 text-[10px] uppercase tracking-widest font-medium">Live Feed</p>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-white/20 text-[10px]">LIVE</span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-2 pb-3 space-y-1"
      >
        <AnimatePresence initial={false}>
          {activityLog.map((entry, i) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className={`flex items-start gap-2 px-2 py-2 rounded-lg text-xs transition-colors
                ${i === 0 ? 'bg-white/5' : 'hover:bg-white/3'}`}
            >
              <span className="text-sm flex-shrink-0 mt-0.5">
                {EVENT_ICONS[entry.event_type] ?? '•'}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`leading-snug ${EVENT_COLORS[entry.event_type] ?? 'text-white/60'}`}>
                  {entry.message}
                </p>
                <p className="text-white/20 text-[10px] mt-0.5">{timeAgo(entry.created_at)}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {activityLog.length === 0 && (
          <div className="text-center py-8">
            <p className="text-white/20 text-xs">Activity will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
}
