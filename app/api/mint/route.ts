import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getServiceSupabase } from '@/lib/supabase';
import { generateGs1DigitalLinkQr } from '@/lib/qr';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      enterpriseId,
      cstriReportId,
      batchIdentifier,
      ufiGln,
      variety,
      zariType,
      loomType,
      reedKunjamCount,
      epi,
      ppi,
      totalMetersWoven,
      unitCount,
      gtin
    } = body;

    const supabase = getServiceSupabase();

    // 1. Calculate cryptographic SHA-256 digest over batch parameters
    const hashPayload = JSON.stringify({
      enterpriseId,
      cstriReportId,
      batchIdentifier,
      ufiGln,
      variety,
      zariType,
      loomType,
      reedKunjamCount,
      epi,
      ppi,
      totalMetersWoven
    });
    
    const batchHashSha256 = crypto
      .createHash('sha256')
      .update(hashPayload)
      .digest('hex');

    // 2. Insert or find existing Master Batch record gracefully
    // If the batch_identifier already exists, reuse it instead of throwing an error
    let batch;
    const { data: existingBatch } = await supabase
      .from('dpp_batches')
      .select('id, batch_hash_sha256')
      .eq('batch_identifier', batchIdentifier)
      .maybeSingle();

    if (existingBatch) {
      batch = existingBatch;
    } else {
      const { data: newBatch, error: batchError } = await supabase
        .from('dpp_batches')
        .insert({
          enterprise_id: enterpriseId,
          cstri_report_id: cstriReportId,
          batch_identifier: batchIdentifier,
          ufi_gln: ufiGln,
          variety,
          zari_type: zariType,
          loom_type: loomType,
          reed_kunjam_count: reedKunjamCount,
          epi,
          ppi,
          total_meters_woven: totalMetersWoven,
          batch_hash_sha256: batchHashSha256
        })
        .select()
        .single();

      if (batchError || !newBatch) {
        return NextResponse.json({ error: batchError?.message || 'Failed to create batch' }, { status: 400 });
      }
      batch = newBatch;
    }

    // 3. Mint individual serialized DPP items with timestamp suffix to avoid duplicate serial collisions
    const mintedItems = [];
    const count = Number(unitCount) || 1;
    const runSuffix = Date.now().toString().slice(-4);

    for (let i = 1; i <= count; i++) {
      const serialNumber = `${batchIdentifier}-${runSuffix}-${String(i).padStart(3, '0')}`;
      
      const qrDataUrl = await generateGs1DigitalLinkQr({
        gtin,
        serial: serialNumber
      });

      const { data: item, error: itemError } = await supabase
        .from('dpp_items')
        .insert({
          batch_id: batch.id,
          gtin,
          serial_number: serialNumber,
          lifecycle_status: 'active',
          qr_asset_url: qrDataUrl
        })
        .select()
        .single();

      if (!itemError && item) {
        mintedItems.push(item);
      }
    }

    return NextResponse.json({
      success: true,
      batchId: batch.id,
      batchHash: batchHashSha256,
      totalMinted: mintedItems.length,
      items: mintedItems
    }, { status: 201 });

  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}