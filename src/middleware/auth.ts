import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

async function verifyHeaderToken(authHeader: string | undefined): Promise<DecodedIdToken | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    return null;
  }
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const decoded = await verifyHeaderToken(req.headers.authorization);
  if (!decoded) {
    res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    return;
  }
  req.user = decoded;
  next();
}

export async function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const decoded = await verifyHeaderToken(req.headers.authorization);
  if (decoded) {
    req.user = decoded;
  }
  next();
}
