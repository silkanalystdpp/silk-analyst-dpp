import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { 
  ShieldCheck, 
  Award, 
  FileCheck2, 
  ExternalLink, 
  Sparkles, 
  CheckCircle2, 
  QrCode 
} from 'lucide-react';

interface PageProps {
  params: Promise<{
    gtin: string;
    serial: string;
  }>;
}

export const instant = false
export default async function PassportPage({ params }: PageProps) {
  await connection();

  const { gtin, serial } = await params;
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
    notFound();
  }

  // Safely unwrap nested Supabase relations whether returned as an object or single-item array
  const batch: any = Array.isArray(item.dpp_batches) ? item.dpp_batches[0] : item.dpp_batches;
  const enterprise: any = Array.isArray(batch?.enterprises) ? batch.enterprises[0] : batch?.enterprises;
  const cstri: any = Array.isArray(batch?.cstri_reports) ? batch.cstri_reports[0] : batch?.cstri_reports;

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#1E1E1E] antialiased py-8 px-4 sm:px-6">
      <div className="max-w-xl mx-auto space-y-6">
        
        {/* Header Branding */}
        <header className="text-center space-y-2 border-b border-[#E8DFC8] pb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5B21B6]/10 text-[#5B21B6] text-xs font-semibold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Silk Analyst • Verified DPP
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#3B0764] tracking-tight">
            Digital Product Passport
          </h1>
          <p className="text-xs text-[#5A5A5A] font-mono">
            EN 18216 / EN 18223 Standards-Compliant
          </p>
        </header>

        {/* Primary Identity Card */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#EBE3D5] space-y-4">
          <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Craft Enterprise
              </span>
              <h2 className="text-xl font-serif font-bold text-neutral-900 flex items-center gap-2">
                {enterprise?.name}
                <CheckCircle2 className="w-5 h-5 text-emerald-600 inline" />
              </h2>
              <p className="text-xs text-neutral-500 font-medium">{enterprise?.cluster_region}</p>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Status
              </span>
              <div className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                {item.lifecycle_status}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#F2ECE1]">
              <span className="text-neutral-500 block text-[10px] uppercase font-mono">GTIN-14 (UPI)</span>
              <span className="font-mono font-bold text-neutral-800 break-all">{item.gtin}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#F2ECE1]">
              <span className="text-neutral-500 block text-[10px] uppercase font-mono">Unit Serial</span>
              <span className="font-mono font-bold text-neutral-800 break-all">{item.serial_number}</span>
            </div>
          </div>
        </section>

        {/* Laboratory Testing Benchmark (CSTRI) */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#EBE3D5] space-y-4">
          <div className="flex items-center gap-2 text-[#5B21B6] border-b border-neutral-100 pb-3">
            <Award className="w-5 h-5 text-[#B8860B]" />
            <h3 className="font-serif font-bold text-lg text-neutral-900">
              Laboratory Diagnostics
            </h3>
          </div>

          <div className="bg-[#FAF7EE] border border-[#E8DFC8] rounded-xl p-3 text-xs text-neutral-700 flex justify-between items-center">
            <div>
              <span className="text-neutral-500 block text-[10px]">Accredited Lab Authority</span>
              <span className="font-semibold text-neutral-900">CSTRI (Central Silk Board)</span>
              <span className="block font-mono text-[11px] text-neutral-600 mt-0.5">
                Report #{cstri?.report_number}
              </span>
            </div>
            {cstri?.cert_pdf_url && (
              <a 
                href={cstri.cert_pdf_url} 
                target="_blank" 
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#D5C7A5] text-xs font-semibold text-[#5B21B6] hover:bg-neutral-50 shadow-2xs"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                View PDF
                <ExternalLink className="w-3 h-3 text-neutral-400" />
              </a>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl border border-neutral-100 bg-[#FAFAFA]">
              <span className="text-[10px] uppercase text-neutral-500 font-semibold block">Purity</span>
              <span className="text-lg font-bold text-emerald-700">{cstri?.fiber_purity_pct}%</span>
              <span className="block text-[10px] text-neutral-400 mt-0.5">{batch?.variety}</span>
            </div>
            <div className="p-3 rounded-xl border border-neutral-100 bg-[#FAFAFA]">
              <span className="text-[10px] uppercase text-neutral-500 font-semibold block">Degumming Loss</span>
              <span className="text-lg font-bold text-neutral-800">
  {Number(cstri?.degumming_loss_pct) > 0 ? `${cstri?.degumming_loss_pct}%` : 'Pending'}
</span>
<span className="block text-[10px] text-neutral-400 mt-0.5">
  {Number(cstri?.degumming_loss_pct) > 0 ? 'Optimal Range' : 'Awaiting Lab Test'}
</span>
            </div>
            <div className="p-3 rounded-xl border border-neutral-100 bg-[#FAFAFA]">
              <span className="text-[10px] uppercase text-neutral-500 font-semibold block">Color Fastness</span>
              <span className="text-lg font-bold text-neutral-800">{cstri?.color_fastness_rating}</span>
              <span className="block text-[10px] text-neutral-400 mt-0.5">Grade Rating</span>
            </div>
          </div>
        </section>

        {/* Master Handloom Weave Metrics */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#EBE3D5] space-y-4">
          <div className="flex items-center gap-2 text-[#5B21B6] border-b border-neutral-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-[#5B21B6]" />
            <h3 className="font-serif font-bold text-lg text-neutral-900">
              Handloom Technical Specifications
            </h3>
          </div>

          <div className="space-y-2 text-xs divide-y divide-neutral-100">
            <div className="flex justify-between py-1.5">
              <span className="text-neutral-500">Loom Architecture</span>
              <span className="font-semibold text-neutral-800 text-right">{batch?.loom_type}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-neutral-500">Zari/Extra Weft Spec</span>
              <span className="font-semibold text-neutral-800 text-right">{batch?.zari_type}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-neutral-500">Reed Count</span>
              <span className="font-semibold text-neutral-800">{batch?.reed_kunjam_count}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-neutral-500">Structural Density</span>
              <span className="font-semibold font-mono text-neutral-800">
                {batch?.epi} EPI × {batch?.ppi} PPI
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-neutral-500">Production Facility (UFI GLN)</span>
              <span className="font-mono text-neutral-700">{batch?.ufi_gln}</span>
            </div>
          </div>
        </section>

        {/* Cryptographic Proof & Verification */}
        <footer className="bg-neutral-900 text-neutral-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-neutral-800 pb-2">
            <span className="flex items-center gap-1.5 text-neutral-400">
              <QrCode className="w-4 h-4 text-[#C2A649]" />
              Cryptographic Integrity Proof
            </span>
            <span className="text-[10px] font-mono text-[#C2A649]">SHA-256 Digest</span>
          </div>
          <p className="font-mono text-[10px] text-neutral-400 break-all leading-relaxed bg-black/40 p-2.5 rounded-lg border border-neutral-800">
            {batch?.batch_hash_sha256}
          </p>
          <div className="text-center pt-2">
            <p className="text-[11px] text-neutral-400">
              Structured & Powered by <strong className="text-white">Silk Analyst LLP</strong>
            </p>
            <a
    href={`/01/${item.gtin}/21/${item.serial_number}?format=jsonld`}
    target="_blank"
    rel="noreferrer"
    className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-neutral-800 text-[#C2A649] hover:bg-neutral-700 border border-neutral-700 transition"
  >
    {`{ } JSON-LD`}
  </a>
          </div>
        </footer>

      </div>
    </main>
  );
}