import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { generateRoomCode } from '@/lib/utils';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, display_name, budget_per_team = 100, timer_seconds = 60 } = body;

    if (!name || !display_name) {
      return NextResponse.json({ error: 'name and display_name required' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const code = generateRoomCode();
    const participant_id = `p_${Date.now()}`;

    const { data: room, error } = await supabase
      .from('rooms')
      .insert({ code, name, host_id: participant_id, budget_per_team, timer_seconds })
      .select()
      .single();

    if (error) throw error;

    await supabase.rpc('seed_default_teams', { p_room_id: room.id, p_budget: budget_per_team });

    await supabase.from('room_members').insert({
      room_id: room.id,
      participant_id,
      display_name,
      is_host: true,
      is_online: true,
    });

    return NextResponse.json({ room, participant_id, code });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
