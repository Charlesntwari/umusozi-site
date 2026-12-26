import { getImage } from '@/lib/store';
/** Photos the owner uploaded. An address never changes its photo, so browsers may keep it. */
export async function GET(_: Request, { params }: RouteContext<'/img/u/[id]'>) {
  const image = await getImage((await params).id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.bytes), { headers: { 'Content-Type': image.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
}
