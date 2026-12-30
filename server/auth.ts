import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID?.trim()) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  const candidates = [
    path.resolve(__dirname, '../firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as { projectId?: string };
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return parsed.projectId;
      }
    }
  }
  return '';
}

const projectId = loadFirebaseProjectId();

const adminApp = projectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId })
  : null;

export interface AuthenticatedRequest extends Request {
  requestId?: string;
  authUser?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
  };
}

/**
 * Verifies Firebase ID token from Authorization: Bearer <token>.
 * Token verification requires no IAM permissions and works on every Firebase project tier.
 */
export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const requestId = req.requestId;
  if (!adminApp) {
    res.status(503).json({
      error: 'Authentication verification is not configured on the server.',
      code: 'AUTH_NOT_CONFIGURED',
      requestId,
    });
    return;
  }

  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required. Please sign in to use CareerBridge AI features.',
      code: 'UNAUTHENTICATED',
      requestId,
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    res.status(401).json({
      error: 'Invalid authentication token. Please sign in again.',
      code: 'UNAUTHENTICATED',
      requestId,
    });
    return;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
    };
    next();
  } catch {
    res.status(401).json({
      error: 'Your session has expired or is invalid. Please sign in again.',
      code: 'UNAUTHENTICATED',
      requestId,
    });
  }
}
