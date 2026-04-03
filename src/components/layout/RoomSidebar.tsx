'use client';

import { useRoomStore, selectOnlineMembers } from '@/lib/store';
import { ActivityFeed } from '@/components/auction/ActivityFeed';
import { timeAgo } from '@/lib/utils';

export function RoomSidebar() {
  const onlineMembers = useRoomStore(selectOnlineMembers);
  const { members } = useRoomStore();

  return (
    <div className="w-full lg:w-72 xl:w-80 border-t lg:border-t-0 lg:border-l border-white/8 flex flex-col max-h-[40vh] lg:max-h-none">
      {/* Online users */}
      <div className="p-3 border-b border-white/8">
        <p className="text-white/30 text-[10px] uppercase tracking-widest mb-2 font-medium">
          Participants ({members.length})
        </p>
        <div className="space-y-1.5 max-h-32 overflow-y-auto">
          {members.map((m) => (
            <div key={m.participant_id} className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${m.is_online ? 'bg-emerald-400' : 'bg-white/20'}`} />
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                <span className="text-[10px] font-bold text-white/70">
                  {m.display_name[0].toUpperCase()}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/80 truncate leading-none">
                  {m.display_name}
                  {m.is_host && <span className="ml-1 text-amber-400/70 text-[9px]">HOST</span>}
                </p>
                {!m.is_online && (
                  <p className="text-[9px] text-white/25">{timeAgo(m.last_seen)}</p>
                )}
              </div>
            </div>
          ))}
          {members.length === 0 && (
            <p className="text-white/20 text-xs italic">No participants yet</p>
          )}
        </div>
      </div>

      {/* Activity feed */}
      <div className="flex-1 overflow-hidden">
        <ActivityFeed />
      </div>
    </div>
  );
}
