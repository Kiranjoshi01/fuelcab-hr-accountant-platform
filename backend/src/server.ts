import cors from 'cors';
import express from 'express';
import { prisma } from './config/db';
import { env } from './config/env';
import { accountantRouter } from './modules/accountant/accountant.routes';
import { authRouter } from './modules/auth/auth.routes';
import { hrRouter } from './modules/hr/hr.routes';
import { startHrLeaveScheduler } from './modules/hr/hr.scheduler';

const app = express();

app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: (err as Error).message });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/hr', hrRouter);
app.use('/api/accountant', accountantRouter);

app.listen(env.port, () => {
  console.log(`FuelCab HR & Accountant API listening on http://localhost:${env.port}`);
  startHrLeaveScheduler();
});
