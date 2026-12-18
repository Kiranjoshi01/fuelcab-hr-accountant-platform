import { z } from 'zod';
import { prisma } from '../../config/db';
import { sendPlatformEmail } from '../../services/mailer';
import {
  formatINR,
  generatePayslipPdfBuffer,
  PayslipRenderData,
  renderPayslipHtml,
} from './payslip.template';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const salaryStructureSchema = z.object({
  ctcAnnual: z.number().min(0),
  basicMonthly: z.number().min(0),
  hraMonthly: z.number().min(0),
  conveyanceMonthly: z.number().min(0),
  specialAllowanceMonthly: z.number().min(0),
  otherAllowanceMonthly: z.number().min(0).default(0),
  pfEnabled: z.boolean().default(true),
  pfEmployeeMonthly: z.number().min(0).default(1800),
  esiEnabled: z.boolean().default(false),
  esiMonthly: z.number().min(0).default(0),
  professionalTaxMonthly: z.number().min(0).default(200),
  tdsMonthly: z.number().min(0).default(0),
  otherDeductionsMonthly: z.number().min(0).default(0),
  paymentMode: z.enum(['BANK_TRANSFER', 'CHEQUE', 'UPI']).default('BANK_TRANSFER'),
});

export const expenseClaimSchema = z.object({
  employeeId: z.number().int().positive(),
  title: z.string().min(2),
  category: z.enum(['TRAVEL', 'FUEL', 'MEAL', 'EQUIPMENT', 'OTHER']).default('FUEL'),
  amount: z.number().positive(),
  claimDate: z.string().min(8),
  notes: z.string().optional().nullable(),
});

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function getAccountantOverview() {
  const [runs, pendingExpenses, approvedExpenses, salaryCount] = await Promise.all([
    prisma.payrollRun.findMany({
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      take: 6,
    }),
    prisma.expenseClaim.count({ where: { status: 'PENDING' } }),
    prisma.expenseClaim.aggregate({
      where: { status: 'APPROVED' },
      _sum: { amount: true },
    }),
    prisma.salaryStructure.count(),
  ]);

  const latestRun = runs[0] || null;
  const totalMonthlyCtcBase = await prisma.salaryStructure.aggregate({
    _sum: { ctcAnnual: true },
  });

  return {
    metrics: {
      configuredSalaries: salaryCount,
      annualPayrollBudget: round2(totalMonthlyCtcBase._sum.ctcAnnual || 0),
      latestNetPayout: latestRun ? latestRun.totalNet : 0,
      latestGrossPayout: latestRun ? latestRun.totalGross : 0,
      latestDeductions: latestRun ? latestRun.totalDeductions : 0,
      pendingExpenseClaims: pendingExpenses,
      approvedReimbursementsTotal: round2(approvedExpenses._sum.amount || 0),
    },
    recentRuns: runs,
  };
}

export async function listSalaries() {
  return prisma.employee.findMany({
    where: { status: { not: 'INACTIVE' } },
    include: { salaryStructure: true },
    orderBy: { empCode: 'asc' },
  });
}

export async function upsertSalaryStructure(
  employeeId: number,
  data: z.infer<typeof salaryStructureSchema>
) {
  return prisma.salaryStructure.upsert({
    where: { employeeId },
    update: data,
    create: {
      employeeId,
      ...data,
    },
    include: { employee: true },
  });
}

export async function listPayrollRuns() {
  return prisma.payrollRun.findMany({
    include: {
      payslips: {
        include: {
          employee: {
            include: { salaryStructure: true },
          },
        },
        orderBy: { employee: { empCode: 'asc' } },
      },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  });
}

async function recalculateRunTotals(payrollRunId: number) {
  const payslips = await prisma.payslip.findMany({ where: { payrollRunId } });
  const totalGross = round2(payslips.reduce((s, p) => s + p.grossEarnings, 0));
  const totalDeductions = round2(payslips.reduce((s, p) => s + p.totalDeductions, 0));
  const totalNet = round2(payslips.reduce((s, p) => s + p.netSalary, 0));

  return prisma.payrollRun.update({
    where: { id: payrollRunId },
    data: {
      totalGross,
      totalDeductions,
      totalNet,
      employeeCount: payslips.length,
    },
    include: {
      payslips: {
        include: {
          employee: { include: { salaryStructure: true } },
        },
        orderBy: { employee: { empCode: 'asc' } },
      },
    },
  });
}

export async function generatePayrollRun(params: {
  month: number;
  year: number;
  workingDays: number;
  createdBy: string;
}) {
  const existingRun = await prisma.payrollRun.findUnique({
    where: { month_year: { month: params.month, year: params.year } },
  });
  if (existingRun && existingRun.status === 'FINALIZED') {
    throw new Error(`Payroll for ${MONTH_NAMES[params.month - 1]} ${params.year} is already FINALIZED.`);
  }

  const run =
    existingRun ??
    (await prisma.payrollRun.create({
      data: {
        month: params.month,
        year: params.year,
        status: 'DRAFT',
        createdBy: params.createdBy,
      },
    }));

  const monthStart = new Date(params.year, params.month - 1, 1);
  const monthEnd = new Date(params.year, params.month, 0, 23, 59, 59, 999);

  // Read-only lookup of active employees + salary structures + approved unpaid LOP + approved reimbursements
  const employees = await prisma.employee.findMany({
    where: { status: { not: 'INACTIVE' }, salaryStructure: { isNot: null } },
    include: {
      salaryStructure: true,
      leaveRequests: {
        where: {
          status: 'APPROVED',
          startDate: { lte: monthEnd },
          endDate: { gte: monthStart },
          leaveType: { paid: false },
        },
      },
      expenseClaims: {
        where: {
          status: 'APPROVED',
          claimDate: { gte: monthStart, lte: monthEnd },
        },
      },
    },
    orderBy: { empCode: 'asc' },
  });

  for (const emp of employees) {
    const sal = emp.salaryStructure!;
    const lopDays = round2(emp.leaveRequests.reduce((sum, r) => sum + r.days, 0));
    const reimbursement = round2(emp.expenseClaims.reduce((sum, c) => sum + c.amount, 0));

    const existingPayslip = await prisma.payslip.findUnique({
      where: {
        payrollRunId_employeeId: {
          payrollRunId: run.id,
          employeeId: emp.id,
        },
      },
    });
    const bonus = existingPayslip?.bonus ?? 0;
    const overtimePay = existingPayslip?.overtimePay ?? 0;

    const specialAndOther = round2(sal.specialAllowanceMonthly + sal.otherAllowanceMonthly);
    const baseMonthlyGross = round2(
      sal.basicMonthly + sal.hraMonthly + sal.conveyanceMonthly + specialAndOther
    );
    const perDay = params.workingDays > 0 ? baseMonthlyGross / params.workingDays : 0;
    const lopDeduction = round2(perDay * lopDays);
    const paidDays = round2(Math.max(0, params.workingDays - lopDays));

    const grossEarnings = round2(baseMonthlyGross + bonus + reimbursement + overtimePay);
    const pfEmployee = sal.pfEnabled ? sal.pfEmployeeMonthly : 0;
    const esi = sal.esiEnabled ? sal.esiMonthly : 0;
    const totalDeductions = round2(
      pfEmployee +
        esi +
        sal.professionalTaxMonthly +
        sal.tdsMonthly +
        sal.otherDeductionsMonthly +
        lopDeduction
    );
    const netSalary = round2(Math.max(0, grossEarnings - totalDeductions));

    await prisma.payslip.upsert({
      where: {
        payrollRunId_employeeId: {
          payrollRunId: run.id,
          employeeId: emp.id,
        },
      },
      update: {
        workingDays: params.workingDays,
        paidDays,
        lopDays,
        basic: sal.basicMonthly,
        hra: sal.hraMonthly,
        conveyance: sal.conveyanceMonthly,
        specialAllowance: specialAndOther,
        reimbursement,
        grossEarnings,
        pfEmployee,
        esi,
        professionalTax: sal.professionalTaxMonthly,
        tds: sal.tdsMonthly,
        otherDeduction: sal.otherDeductionsMonthly,
        lopDeduction,
        totalDeductions,
        netSalary,
      },
      create: {
        payrollRunId: run.id,
        employeeId: emp.id,
        month: params.month,
        year: params.year,
        workingDays: params.workingDays,
        paidDays,
        lopDays,
        basic: sal.basicMonthly,
        hra: sal.hraMonthly,
        conveyance: sal.conveyanceMonthly,
        specialAllowance: specialAndOther,
        bonus: 0,
        reimbursement,
        overtimePay: 0,
        grossEarnings,
        pfEmployee,
        esi,
        professionalTax: sal.professionalTaxMonthly,
        tds: sal.tdsMonthly,
        otherDeduction: sal.otherDeductionsMonthly,
        lopDeduction,
        totalDeductions,
        netSalary,
      },
    });
  }

  return recalculateRunTotals(run.id);
}

export async function updatePayslip(
  payslipId: number,
  patch: {
    lopDays?: number;
    bonus?: number;
    reimbursement?: number;
    overtimePay?: number;
    tds?: number;
    otherDeduction?: number;
    remarks?: string | null;
  }
) {
  const existing = await prisma.payslip.findUnique({
    where: { id: payslipId },
    include: { payrollRun: true },
  });
  if (!existing) throw new Error('Payslip not found.');
  if (existing.payrollRun.status === 'FINALIZED') {
    throw new Error('Cannot modify a payslip in a FINALIZED payroll run.');
  }

  const lopDays = patch.lopDays ?? existing.lopDays;
  const bonus = patch.bonus ?? existing.bonus;
  const reimbursement = patch.reimbursement ?? existing.reimbursement;
  const overtimePay = patch.overtimePay ?? existing.overtimePay;
  const tds = patch.tds ?? existing.tds;
  const otherDeduction = patch.otherDeduction ?? existing.otherDeduction;

  const baseMonthlyGross =
    existing.basic + existing.hra + existing.conveyance + existing.specialAllowance;
  const perDay = existing.workingDays > 0 ? baseMonthlyGross / existing.workingDays : 0;
  const lopDeduction = round2(perDay * lopDays);
  const paidDays = round2(Math.max(0, existing.workingDays - lopDays));

  const grossEarnings = round2(baseMonthlyGross + bonus + reimbursement + overtimePay);
  const totalDeductions = round2(
    existing.pfEmployee +
      existing.esi +
      existing.professionalTax +
      tds +
      otherDeduction +
      lopDeduction
  );
  const netSalary = round2(Math.max(0, grossEarnings - totalDeductions));

  await prisma.payslip.update({
    where: { id: payslipId },
    data: {
      lopDays,
      paidDays,
      bonus,
      reimbursement,
      overtimePay,
      tds,
      otherDeduction,
      lopDeduction,
      grossEarnings,
      totalDeductions,
      netSalary,
      remarks: patch.remarks !== undefined ? patch.remarks : existing.remarks,
    },
  });

  return recalculateRunTotals(existing.payrollRunId);
}

export async function finalizePayrollRun(runId: number) {
  const run = await prisma.payrollRun.update({
    where: { id: runId },
    data: {
      status: 'FINALIZED',
      finalizedAt: new Date(),
    },
    include: {
      payslips: {
        include: { employee: { include: { salaryStructure: true } } },
        orderBy: { employee: { empCode: 'asc' } },
      },
    },
  });
  return run;
}

export async function getPayslipRenderData(payslipId: number): Promise<PayslipRenderData> {
  const payslip = await prisma.payslip.findUnique({
    where: { id: payslipId },
    include: {
      employee: {
        include: { salaryStructure: true },
      },
    },
  });
  if (!payslip) throw new Error('Payslip not found.');

  return {
    id: payslip.id,
    month: payslip.month,
    year: payslip.year,
    workingDays: payslip.workingDays,
    paidDays: payslip.paidDays,
    lopDays: payslip.lopDays,
    basic: payslip.basic,
    hra: payslip.hra,
    conveyance: payslip.conveyance,
    specialAllowance: payslip.specialAllowance,
    bonus: payslip.bonus,
    reimbursement: payslip.reimbursement,
    overtimePay: payslip.overtimePay,
    grossEarnings: payslip.grossEarnings,
    pfEmployee: payslip.pfEmployee,
    esi: payslip.esi,
    professionalTax: payslip.professionalTax,
    tds: payslip.tds,
    otherDeduction: payslip.otherDeduction,
    lopDeduction: payslip.lopDeduction,
    totalDeductions: payslip.totalDeductions,
    netSalary: payslip.netSalary,
    remarks: payslip.remarks,
    paymentMode: payslip.employee.salaryStructure?.paymentMode || 'BANK_TRANSFER',
    employee: payslip.employee,
  };
}

export async function getPayslipHtml(payslipId: number): Promise<string> {
  const data = await getPayslipRenderData(payslipId);
  return renderPayslipHtml(data);
}

export async function getPayslipPdf(payslipId: number): Promise<{ filename: string; buffer: Buffer }> {
  const data = await getPayslipRenderData(payslipId);
  const buffer = await generatePayslipPdfBuffer(data);
  const period = `${data.year}-${String(data.month).padStart(2, '0')}`;
  return {
    filename: `FuelCab-Payslip-${data.employee.empCode}-${period}.pdf`,
    buffer,
  };
}

export async function emailPayslip(payslipId: number) {
  const data = await getPayslipRenderData(payslipId);
  const html = renderPayslipHtml(data);
  const pdfBuffer = await generatePayslipPdfBuffer(data);
  const periodLabel = `${MONTH_NAMES[data.month - 1]} ${data.year}`;
  const filename = `FuelCab-Payslip-${data.employee.empCode}-${data.year}-${String(data.month).padStart(2, '0')}.pdf`;

  const mailRes = await sendPlatformEmail({
    module: 'ACCOUNTANT',
    to: data.employee.email,
    recipientName: data.employee.fullName,
    subject: `FuelCab Payslip for ${periodLabel} (${data.employee.empCode})`,
    text: `Dear ${data.employee.fullName}, please find attached your FuelCab salary payslip for ${periodLabel}. Gross Earnings: ${formatINR(data.grossEarnings)}, Total Deductions: ${formatINR(data.totalDeductions)}, Net Salary Payable: ${formatINR(data.netSalary)}.`,
    html,
    attachments: [
      {
        filename,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });

  await prisma.payslip.update({
    where: { id: payslipId },
    data: {
      emailStatus: mailRes.status,
      emailedAt: new Date(),
    },
  });

  return {
    payslipId,
    employee: data.employee.fullName,
    email: data.employee.email,
    status: mailRes.status,
    logId: mailRes.logId,
    errorMessage: mailRes.errorMessage,
  };
}

export async function emailAllPayslipsInRun(runId: number) {
  const payslips = await prisma.payslip.findMany({
    where: { payrollRunId: runId },
    orderBy: { employee: { empCode: 'asc' } },
  });

  const results = [];
  for (const p of payslips) {
    results.push(await emailPayslip(p.id));
  }
  return {
    runId,
    count: results.length,
    results,
  };
}

export async function listExpenseClaims() {
  return prisma.expenseClaim.findMany({
    include: {
      employee: {
        select: { id: true, empCode: true, fullName: true, department: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createExpenseClaim(data: z.infer<typeof expenseClaimSchema>) {
  return prisma.expenseClaim.create({
    data: {
      ...data,
      claimDate: new Date(data.claimDate),
      status: 'PENDING',
    },
    include: {
      employee: { select: { id: true, empCode: true, fullName: true, department: true } },
    },
  });
}

export async function updateExpenseClaimStatus(
  id: number,
  status: 'APPROVED' | 'PAID' | 'REJECTED'
) {
  return prisma.expenseClaim.update({
    where: { id },
    data: { status },
    include: {
      employee: { select: { id: true, empCode: true, fullName: true, department: true } },
    },
  });
}

export async function getStatutorySummary(runId?: number) {
  const run = runId
    ? await prisma.payrollRun.findUnique({
        where: { id: runId },
        include: { payslips: { include: { employee: true } } },
      })
    : await prisma.payrollRun.findFirst({
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        include: { payslips: { include: { employee: true } } },
      });

  if (!run) {
    return { run: null, totals: null, bankPayouts: [] };
  }

  const pfEmployeeTotal = round2(run.payslips.reduce((s, p) => s + p.pfEmployee, 0));
  const pfEmployerTotal = pfEmployeeTotal; // Matching employer EPF contribution
  const esiTotal = round2(run.payslips.reduce((s, p) => s + p.esi, 0));
  const ptTotal = round2(run.payslips.reduce((s, p) => s + p.professionalTax, 0));
  const tdsTotal = round2(run.payslips.reduce((s, p) => s + p.tds, 0));

  const bankPayouts = run.payslips.map((p) => ({
    empCode: p.employee.empCode,
    fullName: p.employee.fullName,
    bankName: p.employee.bankName || 'N/A',
    bankAccountNo: p.employee.bankAccountNo || 'N/A',
    ifscCode: p.employee.ifscCode || 'N/A',
    netSalary: p.netSalary,
  }));

  return {
    run: {
      id: run.id,
      month: run.month,
      year: run.year,
      status: run.status,
      totalGross: run.totalGross,
      totalDeductions: run.totalDeductions,
      totalNet: run.totalNet,
    },
    totals: {
      pfEmployeeTotal,
      pfEmployerTotal,
      esiTotal,
      ptTotal,
      tdsTotal,
    },
    bankPayouts,
  };
}

export async function listAccountantEmailLogs() {
  return prisma.emailLog.findMany({
    where: { module: 'ACCOUNTANT' },
    orderBy: { sentAt: 'desc' },
    take: 50,
  });
}
