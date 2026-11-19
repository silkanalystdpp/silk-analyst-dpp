import QRCode from 'qrcode';

export interface GenerateQrOptions {
  gtin: string;
  serial: string;
  baseUrl?: string;
}

export async function generateGs1DigitalLinkQr({
  gtin,
  serial,
  baseUrl =
  typeof window !== 'undefined'
    ? window.location.origin
    : process.env.NEXT_PUBLIC_SITE_URL || 'https://silk-analyst-dpp.netlify.app'
}: GenerateQrOptions): Promise<string> {
  // GS1 Digital Link standard URI format: /01/{gtin}/21/{serial}
  const gs1Uri = `${baseUrl.replace(/\/$/, '')}/01/${gtin}/21/${serial}`;

  // Generate Data URL (PNG) with medium error correction for physical swing-tags
  return await QRCode.toDataURL(gs1Uri, {
    errorCorrectionLevel: 'M',
    margin: 2,
    scale: 8,
    color: {
      dark: '#1E1E1E', // Charcoal black for high contrast scanning
      light: '#FFFFFF'
    }
  });
}