import { Router } from 'express';
import { z } from 'zod';
import {
  AuthenticatedRequest,
  requireAuth,
  requireModuleAccess,
} from '../../middleware/auth';
import * as accountantService from './accountant.service';

export const accountantRouter = Router();

// Strictly isolate Accountant module behind authentication + ACCOUNTANT module permission
accountantRouter.use(requireAuth, requireModuleAccess('ACCOUNTANT'));

accountantRouter.get('/overview', async (_req, res) => {
  try {
    res.json(await accountantService.getAccountantOverview());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Salary Structures
accountantRouter.get('/salaries', async (_req, res) => {
  try {
    res.json(await accountantService.listSalaries());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

accountantRouter.put('/salaries/:employeeId', async (req, res) => {
  const employeeId = Number(req.params.employeeId);
  const parsed = accountantService.salaryStructureSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid salary structure' });
    return;
  }
  try {
    res.json(await accountantService.upsertSalaryStructure(employeeId, parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Payroll Runs & Payslips
accountantRouter.get('/payroll', async (_req, res) => {
  try {
    res.json(await accountantService.listPayrollRuns());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

accountantRouter.post('/payroll/generate', async (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      month: z.number().int().min(1).max(12),
      year: z.number().int().min(2020).max(2100),
      workingDays: z.number().int().min(1).max(31).default(26),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: 'Valid month (1-12), year, and workingDays are required.' });
    return;
  }
  try {
    res.status(201).json(
      await accountantService.generatePayrollRun({
        ...parsed.data,
        createdBy: req.user!.name,
      })
    );
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

accountantRouter.put('/payroll/payslips/:payslipId', async (req, res) => {
  const parsed = z
    .object({
      lopDays: z.number().min(0).max(31).optional(),
      bonus: z.number().min(0).optional(),
      reimbursement: z.number().min(0).optional(),
      overtimePay: z.number().min(0).optional(),
      tds: z.number().min(0).optional(),
      otherDeduction: z.number().min(0).optional(),
      remarks: z.string().nullable().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payslip adjustment values.' });
    return;
  }
  try {
    res.json(await accountantService.updatePayslip(Number(req.params.payslipId), parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

accountantRouter.post('/payroll/:runId/finalize', async (req, res) => {
  try {
    res.json(await accountantService.finalizePayrollRun(Number(req.params.runId)));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

accountantRouter.get('/payslips/:payslipId/html', async (req, res) => {
  try {
    const html = await accountantService.getPayslipHtml(Number(req.params.payslipId));
    res.type('text/html').send(html);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

accountantRouter.get('/payslips/:payslipId/pdf', async (req, res) => {
  try {
    const { filename, buffer } = await accountantService.getPayslipPdf(
      Number(req.params.payslipId)
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

accountantRouter.post('/payslips/:payslipId/email', async (req, res) => {
  try {
    res.json(await accountantService.emailPayslip(Number(req.params.payslipId)));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

accountantRouter.post('/payroll/:runId/email-all', async (req, res) => {
  try {
    res.json(await accountantService.emailAllPayslipsInRun(Number(req.params.runId)));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Expenses / Reimbursements
accountantRouter.get('/expenses', async (_req, res) => {
  try {
    res.json(await accountantService.listExpenseClaims());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

accountantRouter.post('/expenses', async (req, res) => {
  const parsed = accountantService.expenseClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid expense claim' });
    return;
  }
  try {
    res.status(201).json(await accountantService.createExpenseClaim(parsed.data));
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

accountantRouter.patch('/expenses/:id/status', async (req, res) => {
  const parsed = z
    .object({ status: z.enum(['APPROVED', 'PAID', 'REJECTED']) })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid status is required' });
    return;
  }
  try {
    res.json(
      await accountantService.updateExpenseClaimStatus(Number(req.params.id), parsed.data.status)
    );
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Statutory & Bank Payout Report
accountantRouter.get('/reports/statutory', async (req, res) => {
  const runId = req.query.runId ? Number(req.query.runId) : undefined;
  try {
    res.json(await accountantService.getStatutorySummary(runId));
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

accountantRouter.get('/email-logs', async (_req, res) => {
  try {
    res.json(await accountantService.listAccountantEmailLogs());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});
