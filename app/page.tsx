'use client';

import { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Layers, 
  Cpu, 
  CheckCircle2, 
  Download, 
  ExternalLink,
  Printer,
  FileCheck2,
  Upload,
  ShieldAlert,
  ListChecks,
  PlusCircle,
  RefreshCw
} from 'lucide-react';

export default function AdminMintPage() {
  const [activeTab, setActiveTab] = useState<'mint' | 'ledger'>('mint');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [certUploaded, setCertUploaded] = useState(false);

  // Ledger state
  const [ledgerItems, setLedgerItems] = useState<any[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // CSTRI Lab Parameters
  const [cstriForm, setCstriForm] = useState({
    reportNumber: 'CSTRI/MYS/2026/KB-1045',
    testDate: '2026-11-18',
    fiberPurity: '100.00',
    degummingLoss: '24.20',
    colorFastness: '4-5',
    warpDenier: '20.5',
    weftDenier: '22.0',
  });
  const [certFile, setCertFile] = useState<File | null>(null);

  // DPP Batch & Mint Parameters
  const [formData, setFormData] = useState({
    enterpriseId: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d', // Tale of Thari ID
    cstriReportId: 'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    batchIdentifier: 'TOT-2026-NOV-KOR-06',
    ufiGln: '8908000000027',
    gtin: '08908000000101',
    variety: 'Mulberry',
    zariType: 'Pure Silver Zari (Electroplated Gold)',
    loomType: 'Traditional Throw-Shuttle Pit Loom (Korvai)',
    reedKunjamCount: '40 Kunjam (2400 ends)',
    epi: 98,
    ppi: 90,
    totalMetersWoven: 42.5,
    unitCount: 2
  });

  // Fetch ledger items when switching to the Audit Ledger tab
  const fetchLedger = async () => {
    setLoadingLedger(true);
    try {
      const res = await fetch('/api/items');
      const data = await res.json();
      if (res.ok && data.items) {
        setLedgerItems(data.items);
      }
    } catch (err) {
      console.error('Failed to load ledger:', err);
    } finally {
      setLoadingLedger(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'ledger') {
      fetchLedger();
    }
  }, [activeTab]);

  // Update item lifecycle status
  const handleStatusChange = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/items', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, lifecycle_status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');
      
      setLedgerItems(prev => 
        prev.map(item => item.id === id ? { ...item, lifecycle_status: newStatus } : item)
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCstriChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCstriForm({ ...cstriForm, [e.target.name]: e.target.value });
  };

  const handleBatchChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: ['epi', 'ppi', 'totalMetersWoven', 'unitCount'].includes(name)
        ? Number(value) 
        : value
    }));
  };

  const handleUploadCert = async () => {
    setUploadingCert(true);
    try {
      const data = new FormData();
      if (certFile) data.append('file', certFile);
      data.append('reportNumber', cstriForm.reportNumber);
      data.append('testDate', cstriForm.testDate);
      data.append('fiberPurity', cstriForm.fiberPurity);
      data.append('degummingLoss', cstriForm.degummingLoss);
      data.append('colorFastness', cstriForm.colorFastness);
      data.append('warpDenier', cstriForm.warpDenier);
      data.append('weftDenier', cstriForm.weftDenier);

      const res = await fetch('/api/upload-cstri', {
        method: 'POST',
        body: data,
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to upload certificate');

      setFormData(prev => ({ ...prev, cstriReportId: resData.report.id }));
      setCertUploaded(true);
      alert(`Certificate verified & recorded! ID: ${resData.report.id}`);
    } catch (err: any) {
      alert(`Upload error: ${err.message}`);
    } finally {
      setUploadingCert(false);
    }
  };

  const handleMint = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to mint batch');
      setResult(data);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const triggerPrint = () => {
    window.print();
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'sold':
        return 'bg-purple-50 text-[#5B21B6] border-purple-200';
      case 'recalled':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'decommissioned':
        return 'bg-neutral-100 text-neutral-600 border-neutral-300';
      default:
        return 'bg-neutral-50 text-neutral-700 border-neutral-200';
    }
  };

  const handleChange = (
  event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
) => {
  const { name, value } = event.target;
  setFormData((prev) => ({ ...prev, [name]: value }));
};

  return (
    <main className="min-h-screen bg-[#FDFBF7] text-[#1E1E1E] antialiased py-10 px-4 sm:px-6 print:bg-white print:p-0">
      <div className="max-w-4xl mx-auto space-y-8 print:max-w-none">
        
        {/* Header - Screen only */}
        <header className="border-b border-[#E8DFC8] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5B21B6]/10 text-[#5B21B6] text-xs font-semibold tracking-wider uppercase mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Pilot Console
            </div>
            <h1 className="text-3xl font-serif font-bold text-[#3B0764]">
              Silk Analyst — DPP Console
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              GS1 Digital Link Provisioning & EU ESPR Lifecycle Registry
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-xs font-mono text-neutral-400">Active Operator</span>
            <p className="text-sm font-semibold text-neutral-800">Tale of Thari • Coimbatore</p>
          </div>
        </header>

        {/* Mode Switcher Tabs - Screen only */}
        <div className="flex gap-2 border-b border-[#E8DFC8] pb-3 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('mint')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'mint'
                ? 'bg-[#5B21B6] text-white shadow-xs'
                : 'bg-white text-neutral-600 border border-[#EBE3D5] hover:bg-neutral-50'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            Mint New Batch
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-[#5B21B6] text-white shadow-xs'
                : 'bg-white text-neutral-600 border border-[#EBE3D5] hover:bg-neutral-50'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            Audit & Lifecycle Ledger
          </button>
        </div>

        {/* =========================================================
            TAB 1: MINTING ENGINE
           ========================================================= */}
        {activeTab === 'mint' && (
          <div className="space-y-8">
            {/* Section 1: CSTRI Laboratory Diagnostics Linking */}
            <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#EBE3D5] space-y-4 print:hidden">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2 text-neutral-900 font-serif font-bold text-lg">
                  <FileCheck2 className="w-5 h-5 text-[#5B21B6]" />
                  Step 1: CSTRI Laboratory Diagnostic Attachment
                </div>
                {certUploaded && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Linked
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">CSTRI Report #</label>
                  <input
                    type="text"
                    name="reportNumber"
                    value={cstriForm.reportNumber}
                    onChange={handleCstriChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Purity (%)</label>
                  <input
                    type="text"
                    name="fiberPurity"
                    value={cstriForm.fiberPurity}
                    onChange={handleCstriChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Degumming Loss (%)</label>
                  <input
                    type="text"
                    name="degummingLoss"
                    value={cstriForm.degummingLoss}
                    onChange={handleCstriChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                  className="text-xs text-neutral-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#5B21B6]/10 file:text-[#5B21B6] hover:file:bg-[#5B21B6]/20 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={handleUploadCert}
                  disabled={uploadingCert}
                  className="px-4 py-2 bg-[#5B21B6] text-white rounded-lg text-xs font-semibold hover:bg-[#4C1D95] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingCert ? 'Uploading & Registering...' : 'Register Lab Report'}
                </button>
              </div>
            </section>

            {/* Section 2: DPP Batch Minting Form */}
            <form onSubmit={handleMint} className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#EBE3D5] space-y-6 print:hidden">
              <div className="flex items-center gap-2 border-b border-neutral-100 pb-3 text-neutral-900 font-serif font-bold text-lg">
                <Layers className="w-5 h-5 text-[#5B21B6]" />
                Step 2: Batch Parameters & Unit Serialization
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Batch Identifier</label>
                  <input
                    type="text"
                    name="batchIdentifier"
                    value={formData.batchIdentifier}
                    onChange={handleBatchChange}
                    required
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">GTIN-14 (UPI)</label>
                  <input
                    type="text"
                    name="gtin"
                    value={formData.gtin}
                    onChange={handleBatchChange}
                    required
                    className="w-full px-3 py-2 border rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
  <label className="block text-neutral-600 font-semibold mb-1">
    Silk / Fiber Variety
  </label>
  <input
    type="text"
    name="variety"
    list="silk-variety-options"
    value={formData.variety}
    onChange={handleChange}
    placeholder="Select or type custom blend (e.g., Mulberry + Eri)"
    required
    className="w-full px-3 py-2 border rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
  />
  <datalist id="silk-variety-options">
    <option value="Mulberry" />
    <option value="Eri" />
    <option value="Tussar" />
    <option value="Muga" />
    <option value="Kora Silk" />
    <option value="Mulberry + Eri" />
    <option value="Eri + Banana Linen" />
    <option value="Kora Silk + Bamboo" />
    <option value="Mulberry + Pashmina" />
    <option value="Eri + Spun Tussar" />
  </datalist>
</div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Zari Specification</label>
                  <input
                    type="text"
                    name="zariType"
                    value={formData.zariType}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-neutral-600 font-semibold mb-1">Loom Architecture</label>
                  <input
                    type="text"
                    name="loomType"
                    value={formData.loomType}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Reed Count</label>
                  <input
                    type="text"
                    name="reedKunjamCount"
                    value={formData.reedKunjamCount}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Production Facility (UFI GLN)</label>
                  <input
                    type="text"
                    name="ufiGln"
                    value={formData.ufiGln}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg font-mono focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Warp Density (EPI)</label>
                  <input
                    type="number"
                    name="epi"
                    value={formData.epi}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Weft Density (PPI)</label>
                  <input
                    type="number"
                    name="ppi"
                    value={formData.ppi}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Total Meters Woven</label>
                  <input
                    type="number"
                    step="0.1"
                    name="totalMetersWoven"
                    value={formData.totalMetersWoven}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>

                <div>
                  <label className="block text-neutral-600 font-semibold mb-1">Units to Mint (Passports)</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    name="unitCount"
                    value={formData.unitCount}
                    onChange={handleBatchChange}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#5B21B6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#5B21B6] text-white font-serif font-bold text-sm hover:bg-[#4C1D95] transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                {loading ? (
                  'Computing Proof & Provisioning...'
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    Mint Batch Passports & Generate QR Codes
                  </>
                )}
              </button>
            </form>

            {/* Section 3: Minted Results & Print Swing-Tags */}
            {result && (
              <section className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-200 space-y-5 print:border-none print:shadow-none print:p-0">
                <div className="flex items-center justify-between border-b border-emerald-100 pb-3 print:hidden">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <h3 className="font-serif font-bold text-lg">Batch Successfully Minted</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {result.totalMinted} Passports Active
                    </span>
                    <button
                      type="button"
                      onClick={triggerPrint}
                      className="px-3 py-1 bg-neutral-900 text-white rounded-lg text-xs font-semibold hover:bg-neutral-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Physical Tags
                    </button>
                  </div>
                </div>

                <div className="text-xs space-y-1 print:hidden">
                  <span className="text-neutral-400 font-semibold uppercase text-[10px]">Cryptographic Batch SHA-256</span>
                  <p className="font-mono text-[10px] text-neutral-600 bg-neutral-50 p-2 rounded border break-all">
                    {result.batchHash}
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 print:hidden">
                    Generated GS1 Digital Links & QR Assets
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 print:grid-cols-2 print:gap-4">
                    {result.items.map((item: any) => (
                      <div 
                        key={item.id} 
                        className="border-2 border-neutral-300 rounded-2xl p-5 flex flex-col justify-between items-center text-center bg-[#FAF8F5] print:bg-white print:border-neutral-400 print:p-6 print:page-break-inside-avoid shadow-xs"
                      >
                        <div className="w-full pb-3 border-b border-neutral-200">
                          <div className="text-[10px] font-bold tracking-widest text-[#5B21B6] uppercase">
                            Tale of Thari • Coimbatore
                          </div>
                          <div className="text-xs font-serif font-bold text-neutral-800 mt-0.5">
                            Handloom Silk Digital Product Passport
                          </div>
                        </div>

                        {item.qr_asset_url && (
                          <div className="my-3 p-3 bg-white rounded-xl border border-neutral-200 shadow-2xs">
                            <img 
                              src={item.qr_asset_url} 
                              alt={item.serial_number} 
                              className="w-40 h-40 object-contain mx-auto" 
                            />
                          </div>
                        )}

                        <div className="w-full space-y-1 text-left bg-white/70 p-2.5 rounded-lg border border-neutral-200 text-[11px] font-mono">
                          <div className="flex justify-between">
                            <span className="text-neutral-500">GTIN:</span>
                            <span className="font-bold text-neutral-800">{item.gtin}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">SERIAL:</span>
                            <span className="font-bold text-neutral-800">{item.serial_number}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-neutral-500">STANDARDS:</span>
                            <span className="text-[#5B21B6] font-semibold">GS1 Digital Link / EN 18223</span>
                          </div>
                        </div>

                        <div className="flex gap-2 pt-3 w-full print:hidden">
                          <a
                            href={`/01/${item.gtin}/21/${item.serial_number}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-1.5 px-3 rounded-lg bg-neutral-900 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 hover:bg-neutral-800"
                          >
                            Open DPP
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          {item.qr_asset_url && (
                            <a
                              href={item.qr_asset_url}
                              download={`${item.serial_number}-QR.png`}
                              className="py-1.5 px-3 rounded-lg bg-white border border-neutral-300 text-neutral-700 text-[11px] font-semibold flex items-center justify-center gap-1 hover:bg-neutral-50"
                            >
                              <Download className="w-3 h-3" />
                              Save QR
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* =========================================================
            TAB 2: AUDIT & LIFECYCLE LEDGER
           ========================================================= */}
        {activeTab === 'ledger' && (
          <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#EBE3D5] space-y-5">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2 text-neutral-900 font-serif font-bold text-lg">
                <ShieldAlert className="w-5 h-5 text-[#5B21B6]" />
                Provisioned Passports & Lifecycle Governance
              </div>
              <button
                type="button"
                onClick={fetchLedger}
                disabled={loadingLedger}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLedger ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {loadingLedger ? (
              <div className="py-12 text-center text-xs text-neutral-500">
                Loading provisioned DPP records...
              </div>
            ) : ledgerItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500">
                No passports found. Switch to "Mint New Batch" to issue your first batch.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-400 uppercase text-[10px] font-semibold">
                      <th className="py-3 px-2">Serial Number / GTIN</th>
                      <th className="py-3 px-2">Batch & Variety</th>
                      <th className="py-3 px-2">Lifecycle Status</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {ledgerItems.map((item) => {
                      const batch = Array.isArray(item.dpp_batches) ? item.dpp_batches[0] : item.dpp_batches;
                      return (
                        <tr key={item.id} className="hover:bg-[#FAF8F5] transition">
                          <td className="py-3 px-2">
                            <p className="font-mono font-bold text-neutral-800">{item.serial_number}</p>
                            <p className="font-mono text-[10px] text-neutral-400">GTIN: {item.gtin}</p>
                          </td>
                          <td className="py-3 px-2">
                            <p className="font-semibold text-neutral-700">{batch?.batch_identifier || '—'}</p>
                            <p className="text-[11px] text-neutral-500">{batch?.variety} • {batch?.enterprises?.name}</p>
                          </td>
                          <td className="py-3 px-2">
                            <select
                              value={item.lifecycle_status}
                              disabled={updatingId === item.id}
                              onChange={(e) => handleStatusChange(item.id, e.target.value)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer focus:outline-none ${getStatusBadgeStyle(item.lifecycle_status)}`}
                            >
                              <option value="active">ACTIVE</option>
                              <option value="sold">SOLD</option>
                              <option value="recalled">RECALLED</option>
                              <option value="decommissioned">DECOMMISSIONED</option>
                            </select>
                          </td>
                          <td className="py-3 px-2 text-right space-x-2">
                            <a
                              href={`/01/${item.gtin}/21/${item.serial_number}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-900 text-white text-[11px] font-semibold hover:bg-neutral-800"
                            >
                              View DPP
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            {item.qr_asset_url && (
                              <a
                                href={item.qr_asset_url}
                                download={`${item.serial_number}-QR.png`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-neutral-300 text-neutral-700 text-[11px] font-semibold hover:bg-neutral-50"
                              >
                                <Download className="w-3 h-3" />
                                QR
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

      </div>
    </main>
  );
}