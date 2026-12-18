import { Router } from 'express';
import { z } from 'zod';
import {
  AuthenticatedRequest,
  requireAuth,
  requireModuleAccess,
} from '../../middleware/auth';
import * as hrService from './hr.service';

export const hrRouter = Router();

// Strictly isolate HR module behind authentication + HR module permission
hrRouter.use(requireAuth, requireModuleAccess('HR'));

hrRouter.get('/overview', async (_req, res) => {
  try {
    const data = await hrService.getHrOverview();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Employees
hrRouter.get('/employees', async (_req, res) => {
  try {
    res.json(await hrService.listEmployees());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.post('/employees', async (req, res) => {
  const parsed = hrService.employeeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid employee data' });
    return;
  }
  try {
    const created = await hrService.createEmployee(parsed.data);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.put('/employees/:id', async (req, res) => {
  const id = Number(req.params.id);
  const parsed = hrService.employeeSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid employee data' });
    return;
  }
  try {
    res.json(await hrService.updateEmployee(id, parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.delete('/employees/:id', async (req, res) => {
  try {
    await hrService.deleteEmployee(Number(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Leave Types & Rules
hrRouter.get('/leave-types', async (_req, res) => {
  try {
    res.json(await hrService.listLeaveTypes());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.post('/leave-types', async (req, res) => {
  const parsed = hrService.leaveTypeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid leave type' });
    return;
  }
  try {
    res.status(201).json(await hrService.createLeaveType(parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.put('/leave-types/:id', async (req, res) => {
  const parsed = hrService.leaveTypeSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid leave rules' });
    return;
  }
  try {
    res.json(await hrService.updateLeaveType(Number(req.params.id), parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.patch('/leave-types/:id/toggle', async (req, res) => {
  const parsed = z.object({ enabled: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'enabled boolean is required' });
    return;
  }
  try {
    res.json(await hrService.toggleLeaveType(Number(req.params.id), parsed.data.enabled));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Leave Balances
hrRouter.get('/leave-balances', async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  try {
    res.json(await hrService.listLeaveBalances(year));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.put('/leave-balances/:id', async (req, res) => {
  const parsed = z
    .object({
      allocated: z.number().min(0).optional(),
      carriedForward: z.number().min(0).optional(),
      used: z.number().min(0).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid balance values' });
    return;
  }
  try {
    res.json(await hrService.updateLeaveBalance(Number(req.params.id), parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.post('/leave-balances/sync', async (req, res) => {
  const year = Number(req.body?.year) || new Date().getFullYear();
  try {
    res.json(await hrService.syncLeaveBalancesForYear(year));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Leave Requests & Approvals
hrRouter.get('/leave-requests', async (req, res) => {
  try {
    res.json(await hrService.listLeaveRequests(req.query.status as string | undefined));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.post('/leave-requests', async (req, res) => {
  const parsed = hrService.leaveRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid leave request' });
    return;
  }
  try {
    res.status(201).json(await hrService.createLeaveRequest(parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.patch('/leave-requests/:id/review', async (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      action: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']),
      reviewNote: z.string().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid action (APPROVED, REJECTED, CANCELLED) is required' });
    return;
  }
  try {
    res.json(
      await hrService.reviewLeaveRequest(
        Number(req.params.id),
        parsed.data.action,
        req.user!.name,
        parsed.data.reviewNote
      )
    );
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Holidays
hrRouter.get('/holidays', async (_req, res) => {
  try {
    res.json(await hrService.listHolidays());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.post('/holidays', async (req, res) => {
  const parsed = z
    .object({
      name: z.string().min(2),
      date: z.string().min(8),
      type: z.enum(['PUBLIC', 'COMPANY']).default('PUBLIC'),
      optional: z.boolean().default(false),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid holiday data' });
    return;
  }
  try {
    res.status(201).json(await hrService.createHoliday(parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.delete('/holidays/:id', async (req, res) => {
  try {
    await hrService.deleteHoliday(Number(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// HR Settings & Last-Saturday Email Scheduler
hrRouter.get('/settings', async (_req, res) => {
  try {
    res.json(await hrService.getHrSettingsAndSchedule());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.put('/settings', async (req, res) => {
  const parsed = hrService.hrSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid HR settings' });
    return;
  }
  try {
    res.json(await hrService.updateHrSettings(parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

hrRouter.post('/scheduler/send-now', async (req: AuthenticatedRequest, res) => {
  const month = req.body?.month ? Number(req.body.month) : undefined;
  const year = req.body?.year ? Number(req.body.year) : undefined;
  try {
    const result = await hrService.triggerMonthlySummaryNow(
      month,
      year,
      `MANUAL (${req.user!.name})`
    );
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

hrRouter.get('/email-logs', async (_req, res) => {
  try {
    res.json(await hrService.listHrEmailLogs());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
