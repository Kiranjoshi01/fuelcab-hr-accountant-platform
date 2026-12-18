import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../../config/db';
import { isSmtpConfigured } from '../../config/env';
import {
  AuthenticatedRequest,
  requireAuth,
  signAuthToken,
} from '../../middleware/auth';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }

  try {
    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.active) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };

    const token = signAuthToken(payload);
    const allowedModules =
      user.role === 'ADMIN'
        ? ['HR', 'ACCOUNTANT']
        : user.role === 'HR'
          ? ['HR']
          : ['ACCOUNTANT'];

    res.json({
      token,
      user: payload,
      allowedModules,
      smtpConfigured: isSmtpConfigured(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Database connection error';
    res.status(500).json({
      error: `Database error during login. Verify MySQL credentials in backend/.env and run prisma db push + seed. (${msg})`,
    });
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const allowedModules =
    user.role === 'ADMIN'
      ? ['HR', 'ACCOUNTANT']
      : user.role === 'HR'
        ? ['HR']
        : ['ACCOUNTANT'];

  res.json({
    user,
    allowedModules,
    smtpConfigured: isSmtpConfigured(),
  });
});
