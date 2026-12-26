import { availability } from '@/lib/bookings';
import { dateProblem } from '@/lib/rules';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, from = q.get('in'), to = q.get('out'), problem = dateProblem(from, to);
  if (problem) return Response.json({ problem }, { status: 400 });
  return Response.json({ free: await availability(from!, to!) }, { headers: { 'Cache-Control': 'no-store' } });
}
