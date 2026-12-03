import { NextResponse } from 'next/server'

const FREIGHT_ORIGIN = 'https://duties-freight-success-portal.vercel.app/'

export async function GET() {
  const upstream = await fetch(FREIGHT_ORIGIN, { cache: 'no-store' })
  if (!upstream.ok) {
    return new NextResponse('Freight portal unavailable', { status: upstream.status })
  }

  let html = await upstream.text()
  const baseTag = '<base href="/freight/">'
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`)
  } else {
    html = `${baseTag}${html}`
  }

  return new NextResponse(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  })
}