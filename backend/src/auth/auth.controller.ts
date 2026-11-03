import { Request, Response } from 'express';
import { z } from 'zod';
import { registerUser, loginUser, getUserById } from './auth.service.js';
import { AuthRequest } from './auth.middleware.js';

const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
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
    const message = e instanceof Error ? e.message : 'Registration failed';
    if (message === 'Email already registered') {
      res.status(409).json({ error: message });
      return;
    }
    res.status(500).json({ error: message });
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
    const message = e instanceof Error ? e.message : 'Login failed';
    if (message === 'Invalid credentials') {
      res.status(401).json({ error: message });
      return;
    }
    res.status(500).json({ error: message });
  }
}

export async function meController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const user = await getUserById(req.user?.userId ?? '');
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user });
  } catch {
    res.status(500).json({ error: 'Failed to get user' });
  }
}
