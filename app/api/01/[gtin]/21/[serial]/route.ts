import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

interface RouteContext {
  params: Promise<{
    gtin: string;
    serial: string;
  }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { gtin, serial } = await context.params;
  const supabase = getServiceSupabase();

  const { data: item, error } = await supabase
    .from('dpp_items')
    .select(`
      id,
      gtin,
      serial_number,
      lifecycle_status,
      created_at,
      dpp_batches (
        batch_identifier,
        ufi_gln,
        variety,
        zari_type,
        loom_type,
        reed_kunjam_count,
        epi,
        ppi,
        total_meters_woven,
        batch_hash_sha256,
        enterprises (
          name,
          uoi_gln,
          cluster_region,
          contact_email
        ),
        cstri_reports (
          report_number,
          test_date,
          fiber_purity_pct,
          degumming_loss_pct,
          color_fastness_rating,
          warp_denier,
          weft_denier,
          cert_pdf_url
        )
      )
    `)
    .eq('gtin', gtin)
    .eq('serial_number', serial)
    .maybeSingle();

  if (error || !item) {
    return NextResponse.json(
      { error: 'Digital Product Passport not found for given GTIN and Serial' },
      { status: 404 }
    );
  }

  const batch: any = Array.isArray(item.dpp_batches) ? item.dpp_batches[0] : item.dpp_batches;
  const enterprise: any = Array.isArray(batch?.enterprises) ? batch.enterprises[0] : batch?.enterprises;
  const cstri: any = Array.isArray(batch?.cstri_reports) ? batch.cstri_reports[0] : batch?.cstri_reports;

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
  const digitalLinkUri = `${baseUrl}/01/${item.gtin}/21/${item.serial_number}`;

  // EU ESPR & GS1 Digital Link JSON-LD Payload (aligned with CEN/CENELEC EN 18223)
  const jsonLdPayload = {
    '@context': [
      'https://www.w3.org/2018/credentials/v1',
      'https://ref.gs1.org/gs1/vc/licence-context/',
      {
        espr: 'https://w3id.org/espr/dpp#',
        gs1: 'https://gs1.org/voc/',
        cstri: 'https://csb.gov.in/cstri/schema#',
      },
    ],
    id: digitalLinkUri,
    type: ['DigitalProductPassport', 'gs1:Product'],
    'espr:passportVersion': '1.0.0-EN18223',
    'espr:lifecycleStatus': item.lifecycle_status,
    'espr:issuedAt': item.created_at,
    'gs1:gtin': item.gtin,
    'gs1:serialNumber': item.serial_number,
    'gs1:batchNumber': batch?.batch_identifier,
    'espr:economicOperator': {
      type: 'gs1:Organization',
      'gs1:organizationName': enterprise?.name,
      'gs1:globalLocationNumber': enterprise?.uoi_gln,
      'gs1:addressRegion': enterprise?.cluster_region,
      'gs1:email': enterprise?.contact_email,
    },
    'espr:productionFacility': {
      type: 'gs1:Place',
      'gs1:globalLocationNumber': batch?.ufi_gln,
      'gs1:addressRegion': enterprise?.cluster_region,
    },
    'espr:materialComposition': {
      'espr:primaryFiber': batch?.variety,
      'espr:fiberPurityPercentage': cstri?.fiber_purity_pct,
      'espr:zariSpecification': batch?.zari_type,
      'espr:weaveArchitecture': {
        loomType: batch?.loom_type,
        reedCount: batch?.reed_kunjam_count,
        warpDensityEPI: batch?.epi,
        weftDensityPPI: batch?.ppi,
      },
    },
    'espr:conformityAssessment': {
      'cstri:authority': 'Central Silk Technological Research Institute (CSTRI), Central Silk Board',
      'cstri:reportNumber': cstri?.report_number,
      'cstri:testDate': cstri?.test_date,
      'cstri:degummingLossPercentage': cstri?.degumming_loss_pct,
      'cstri:colorFastnessRating': cstri?.color_fastness_rating,
      'cstri:warpDenier': cstri?.warp_denier,
      'cstri:weftDenier': cstri?.weft_denier,
      'cstri:certificateDocument': cstri?.cert_pdf_url,
    },
    'espr:dataIntegrityProof': {
      algorithm: 'SHA-256',
      standard: 'EN 18246',
      batchDigest: batch?.batch_hash_sha256,
    },
  };

  return new NextResponse(JSON.stringify(jsonLdPayload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/ld+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Link': `<${digitalLinkUri}>; rel="owl:sameAs"`,
    },
  });
}