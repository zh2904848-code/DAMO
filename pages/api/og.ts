import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const url = req.query.url as string;
  if (!url) return res.status(400).json({ error: 'Missing url' });
  try {
    const resp = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await resp.text();
    const ogMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    const twMatch = html.match(/<meta[^>]+name=["']twitter:image[^"']*["'][^>]+content=["']([^"']+)["']/i);
    const hrefMatch = html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i);
    const imageUrl = ogMatch?.[1] || twMatch?.[1] || hrefMatch?.[1] || null;
    return res.status(200).json({ imageUrl });
  } catch (e: any) {
    return res.status(200).json({ imageUrl: null });
  }
}
