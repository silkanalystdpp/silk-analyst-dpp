import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const acceptHeader = request.headers.get('accept') || '';
  const formatParam = request.nextUrl.searchParams.get('format');

  // Check if this is a GS1 Digital Link path (/01/.../21/...)
  const isGs1Path = /^\/01\/\d{14}\/21\/[^\/]+$/.test(pathname);

  if (isGs1Path) {
    const wantsJsonLd = 
      acceptHeader.includes('application/ld+json') || 
      acceptHeader.includes('application/json') ||
      formatParam === 'jsonld';

    // If an API client or customs tool requests JSON/JSON-LD, rewrite internally to API route
    if (wantsJsonLd) {
      const apiPath = `/api${pathname}`;
      return NextResponse.rewrite(new URL(apiPath, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/01/:path*'],
};