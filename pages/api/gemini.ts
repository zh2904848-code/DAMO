import type { NextApiRequest, NextApiResponse } from 'next';
import * as server from '../../services/geminiService.server';

// Increase body size limit to accept base64 image payloads from the client
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb'
    }
  }
};

type Body = { action: string, args?: any[] };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body as Body;
  if (!body || !body.action) return res.status(400).json({ error: 'Missing action' });

  const fn = (server as any)[body.action];
  if (!fn || typeof fn !== 'function') return res.status(400).json({ error: 'Unknown action' });

  try {
    const result = await fn(...(body.args || []));
    return res.status(200).json({ result });
  } catch (err: any) {
    console.error('API error', err);
    return res.status(500).json({ error: err?.message || 'Internal error' });
  }
}
