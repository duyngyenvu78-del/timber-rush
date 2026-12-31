/** Vercel Edge Function: the visitor's country code, from Vercel's own header. Nothing is logged or stored here. */
export const config = { runtime: 'edge' }

export default function handler(request: Request): Response {
  const code = request.headers.get('x-vercel-ip-country') ?? ''
  return Response.json(
    { country: /^[A-Z]{2}$/.test(code) ? code : null },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
