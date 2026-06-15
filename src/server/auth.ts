import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { dbInstance } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'secure-tok-key-marketplace-2026';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'customer' | 'vendor' | 'admin';
  name: string;
}

// Custom request interface
export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export function signToken(payload: TokenPayload): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  
  // Set expiration to 24 hours
  const exp = Math.floor(Date.now() / 1000) + (24 * 60 * 60);
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
    
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const [header, body, signature] = parts;
    
    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
      
    if (signature !== expectedSignature) return null;
    
    // Parse body
    const decodedBody = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    
    // Check expiration
    if (decodedBody.exp && decodedBody.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }
    
    return {
      userId: decodedBody.userId,
      email: decodedBody.email,
      role: decodedBody.role,
      name: decodedBody.name
    };
  } catch (error) {
    return null;
  }
}

// Authentication Middleware
export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authorization token required' });
    return;
  }
  
  const token = authHeader.split(' ')[1];
  const payload = verifyToken(token);
  
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  
  // Double-check user exists in DB
  const userExists = dbInstance.findUserById(payload.userId);
  if (!userExists) {
    res.status(401).json({ error: 'User associated with this token no longer exists' });
    return;
  }
  
  req.user = payload;
  next();
}

// Role Authorization Middleware creator
export function authorize(roles: ('customer' | 'vendor' | 'admin')[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden: Insufficient privileges' });
      return;
    }
    
    next();
  };
}
