import { Request, Response } from 'express';
import { z } from 'zod';
import { registerUser, loginUser, getUserById } from './auth.service.js';
import { AuthRequest } from './auth.middleware.js';

const registerSchema = z.object({
  email: z.email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.email('Invalid email'),
  password: z.string().min(1, 'Password required'),
});

export async function registerController(req: Request, res: Response): Promise<void> {
  try {
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: result.error.issues[0].message });
      return;
    }

    const { user, tokens } = await registerUser(result.data.email, result.data.password);
    res.status(201).json({ user, ...tokens });
  } catch (e) {
    // 11000 is the unique email index catching two registrations racing the existence check.
    if (
      (e instanceof Error && e.message === 'Email already registered') ||
      (e as { code?: number }).code === 11000
    ) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    res.status(500).json({ error: 'Registration failed' });
  }
}

export async function loginController(req: Request, res: Response): Promise<void> {
  try {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: result.error.issues[0].message });
      return;
    }

    const { user, tokens } = await loginUser(result.data.email, result.data.password);
    res.status(200).json({ user, ...tokens });
  } catch (e) {
    if (e instanceof Error && e.message === 'Invalid credentials') {
      res.status(401).json({ error: e.message });
      return;
    }
    res.status(500).json({ error: 'Login failed' });
  }
}

export async function meController(req: AuthRequest, res: Response): Promise<void> {
  try {
    // No userId means the route lost its authMiddleware; that is an auth problem, not
    // a database problem, and getUserById would otherwise throw inside new ObjectId('').
    if (!req.user?.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const user = await getUserById(req.user.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user });
  } catch {
    res.status(500).json({ error: 'Failed to get user' });
  }
}
