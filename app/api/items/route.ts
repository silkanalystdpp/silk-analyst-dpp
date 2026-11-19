import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

// GET: Fetch all minted DPP items with batch & enterprise info
export async function GET() {
  try {
    const supabase = getServiceSupabase();

    const { data: items, error } = await supabase
      .from('dpp_items')
      .select(`
        id,
        gtin,
        serial_number,
        lifecycle_status,
        qr_asset_url,
        created_at,
        dpp_batches (
          batch_identifier,
          variety,
          loom_type,
          batch_hash_sha256,
          enterprises (
            name,
            cluster_region
          )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ items }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch items' }, { status: 500 });
  }
}

// PATCH: Update the lifecycle_status of a specific DPP item (e.g., active, sold, recalled, decommissioned)
export async function PATCH(request: NextRequest) {
  try {
    const { id, lifecycle_status } = await request.json();

    if (!id || !lifecycle_status) {
      return NextResponse.json({ error: 'Item ID and lifecycle_status are required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    const { data, error } = await supabase
      .from('dpp_items')
      .update({ lifecycle_status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, item: data }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to update status' }, { status: 500 });
  }
}