import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const reportNumber = formData.get('reportNumber') as string;
    const testDate = formData.get('testDate') as string;
    const fiberPurity = parseFloat(formData.get('fiberPurity') as string || '100');
    const degummingLoss = parseFloat(formData.get('degummingLoss') as string || '24.5');
    const colorFastness = (formData.get('colorFastness') as string) || '4-5';
    const warpDenier = parseFloat(formData.get('warpDenier') as string || '20.5');
    const weftDenier = parseFloat(formData.get('weftDenier') as string || '22.0');

    if (!reportNumber) {
      return NextResponse.json({ error: 'Report number is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    let certPdfUrl = '';

    // If a PDF file is provided, upload it to the Supabase storage bucket
    if (file && file.size > 0) {
      const sanitizedName = `${reportNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.pdf`;
      const fileBuffer = Buffer.from(await file.arrayBuffer());

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('cstri-lab-certificates')
        .upload(sanitizedName, fileBuffer, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (uploadError) {
        return NextResponse.json({ error: `Storage upload failed: ${uploadError.message}` }, { status: 500 });
      }

      const { data: publicUrlData } = supabase.storage
        .from('cstri-lab-certificates')
        .getPublicUrl(sanitizedName);

      certPdfUrl = publicUrlData.publicUrl;
    }

    // Insert record into cstri_reports table
    // Upsert record into cstri_reports table (updates if report_number already exists)
    const { data: report, error: reportError } = await supabase
      .from('cstri_reports')
      .upsert(
        {
          report_number: reportNumber,
          test_date: testDate || new Date().toISOString().split('T')[0],
          fiber_purity_pct: fiberPurity,
          degumming_loss_pct: degummingLoss,
          color_fastness_rating: colorFastness,
          warp_denier: warpDenier,
          weft_denier: weftDenier,
          ...(certPdfUrl ? { cert_pdf_url: certPdfUrl } : {}),
        },
        { onConflict: 'report_number' }
      )
      .select()
      .single();

    if (reportError) {
      return NextResponse.json({ error: reportError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, report }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}