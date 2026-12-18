import { z } from 'zod';
import { prisma } from '../../config/db';
import {
  getUpcomingLastSaturdays,
  sendMonthlyLeaveSummaries,
} from './hr.scheduler';

export const employeeSchema = z.object({
  empCode: z.string().min(2),
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(5),
  department: z.string().min(2),
  designation: z.string().min(2),
  managerName: z.string().optional().nullable(),
  joiningDate: z.string().min(4),
  employmentType: z.enum(['FULL_TIME', 'CONTRACT']).default('FULL_TIME'),
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'INACTIVE']).default('ACTIVE'),
  bankName: z.string().optional().nullable(),
  bankAccountNo: z.string().optional().nullable(),
  ifscCode: z.string().optional().nullable(),
  panNumber: z.string().optional().nullable(),
  uanNumber: z.string().optional().nullable(),
});

export const leaveTypeSchema = z.object({
  code: z.string().min(1).max(12),
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  enabled: z.boolean().default(true),
  annualLimit: z.number().min(0).max(365),
  accrualMode: z.enum(['UPFRONT', 'MONTHLY']).default('UPFRONT'),
  carryForward: z.boolean().default(false),
  maxCarryForward: z.number().min(0).max(365).default(0),
  encashable: z.boolean().default(false),
  allowHalfDay: z.boolean().default(true),
  minNoticeDays: z.number().int().min(0).max(90).default(0),
  maxConsecutiveDays: z.number().int().min(1).max(365).default(30),
  requiresApproval: z.boolean().default(true),
  paid: z.boolean().default(true),
  applicableGender: z.enum(['ALL', 'MALE', 'FEMALE']).default('ALL'),
  color: z.string().default('#1D523B'),
});

export const leaveRequestSchema = z.object({
  employeeId: z.number().int().positive(),
  leaveTypeId: z.number().int().positive(),
  startDate: z.string().min(8),
  endDate: z.string().min(8),
  days: z.number().positive(),
  isHalfDay: z.boolean().default(false),
  reason: z.string().optional().nullable(),
});

export const hrSettingsSchema = z.object({
  workingDaysPerWeek: z.number().int().min(5).max(6),
  weekendDays: z.string().min(3),
  monthlySummaryEnabled: z.boolean(),
  monthlySummaryTime: z.string().regex(/^\d{2}:\d{2}$/),
  monthlySummaryTimezone: z.string().min(3),
  hrCopyEmail: z.string().optional().nullable(),
});

export async function getHrOverview() {
  const year = new Date().getFullYear();
  const [
    totalEmployees,
    activeEmployees,
    pendingRequests,
    approvedThisMonth,
    leaveTypes,
    recentRequests,
    settings,
    holidays,
  ] = await Promise.all([
    prisma.employee.count(),
    prisma.employee.count({ where: { status: 'ACTIVE' } }),
    prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
    prisma.leaveRequest.count({
      where: {
        status: 'APPROVED',
        startDate: {
          gte: new Date(year, new Date().getMonth(), 1),
        },
      },
    }),
    prisma.leaveType.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.leaveRequest.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: { select: { id: true, empCode: true, fullName: true, department: true } },
        leaveType: { select: { id: true, code: true, name: true, color: true } },
      },
    }),
    prisma.hrSetting.findUnique({ where: { id: 1 } }),
    prisma.holiday.findMany({
      where: { date: { gte: new Date() } },
      orderBy: { date: 'asc' },
      take: 4,
    }),
  ]);

  return {
    metrics: {
      totalEmployees,
      activeEmployees,
      pendingRequests,
      approvedThisMonth,
      enabledLeaveTypes: leaveTypes.filter((t) => t.enabled).length,
      totalLeaveTypes: leaveTypes.length,
    },
    recentRequests,
    upcomingHolidays: holidays,
    scheduler: {
      settings,
      upcomingLastSaturdays: getUpcomingLastSaturdays(4),
    },
  };
}

export async function listEmployees() {
  return prisma.employee.findMany({
    orderBy: { empCode: 'asc' },
  });
}

export async function createEmployee(data: z.infer<typeof employeeSchema>) {
  const year = new Date().getFullYear();
  const employee = await prisma.$transaction(async (tx) => {
    const created = await tx.employee.create({
      data: {
        ...data,
        email: data.email.toLowerCase().trim(),
        joiningDate: new Date(data.joiningDate),
      },
    });

    const leaveTypes = await tx.leaveType.findMany();
    if (leaveTypes.length > 0) {
      await tx.leaveBalance.createMany({
        data: leaveTypes.map((lt) => ({
          employeeId: created.id,
          leaveTypeId: lt.id,
          year,
          allocated: lt.annualLimit,
          used: 0,
          pending: 0,
          carriedForward: 0,
        })),
        skipDuplicates: true,
      });
    }
    return created;
  });
  return employee;
}

export async function updateEmployee(id: number, data: Partial<z.infer<typeof employeeSchema>>) {
  return prisma.employee.update({
    where: { id },
    data: {
      ...data,
      email: data.email ? data.email.toLowerCase().trim() : undefined,
      joiningDate: data.joiningDate ? new Date(data.joiningDate) : undefined,
    },
  });
}

export async function deleteEmployee(id: number) {
  await prisma.employee.delete({ where: { id } });
}

export async function listLeaveTypes() {
  return prisma.leaveType.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] });
}

export async function createLeaveType(data: z.infer<typeof leaveTypeSchema>) {
  const year = new Date().getFullYear();
  return prisma.$transaction(async (tx) => {
    const count = await tx.leaveType.count();
    const created = await tx.leaveType.create({
      data: {
        ...data,
        code: data.code.toUpperCase().trim(),
        sortOrder: count + 1,
      },
    });

    const employees = await tx.employee.findMany({ select: { id: true } });
    if (employees.length > 0) {
      await tx.leaveBalance.createMany({
        data: employees.map((emp) => ({
          employeeId: emp.id,
          leaveTypeId: created.id,
          year,
          allocated: created.annualLimit,
          used: 0,
          pending: 0,
          carriedForward: 0,
        })),
        skipDuplicates: true,
      });
    }
    return created;
  });
}

export async function updateLeaveType(id: number, data: Partial<z.infer<typeof leaveTypeSchema>>) {
  return prisma.leaveType.update({
    where: { id },
    data: {
      ...data,
      code: data.code ? data.code.toUpperCase().trim() : undefined,
    },
  });
}

export async function toggleLeaveType(id: number, enabled: boolean) {
  return prisma.leaveType.update({
    where: { id },
    data: { enabled },
  });
}

export async function listLeaveBalances(year: number) {
  return prisma.leaveBalance.findMany({
    where: { year },
    include: {
      employee: {
        select: { id: true, empCode: true, fullName: true, department: true, status: true },
      },
      leaveType: true,
    },
    orderBy: [{ employee: { empCode: 'asc' } }, { leaveType: { sortOrder: 'asc' } }],
  });
}

export async function updateLeaveBalance(
  id: number,
  data: { allocated?: number; carriedForward?: number; used?: number }
) {
  return prisma.leaveBalance.update({
    where: { id },
    data,
  });
}

export async function syncLeaveBalancesForYear(year: number) {
  const [employees, leaveTypes] = await Promise.all([
    prisma.employee.findMany({ select: { id: true } }),
    prisma.leaveType.findMany(),
  ]);

  const rows = [];
  for (const emp of employees) {
    for (const lt of leaveTypes) {
      rows.push({
        employeeId: emp.id,
        leaveTypeId: lt.id,
        year,
        allocated: lt.annualLimit,
        used: 0,
        pending: 0,
        carriedForward: 0,
      });
    }
  }
  await prisma.leaveBalance.createMany({ data: rows, skipDuplicates: true });
  return listLeaveBalances(year);
}

export async function listLeaveRequests(status?: string) {
  return prisma.leaveRequest.findMany({
    where: status && status !== 'ALL' ? { status: status as any } : undefined,
    include: {
      employee: {
        select: { id: true, empCode: true, fullName: true, department: true, designation: true },
      },
      leaveType: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createLeaveRequest(data: z.infer<typeof leaveRequestSchema>) {
  const leaveType = await prisma.leaveType.findUnique({ where: { id: data.leaveTypeId } });
  if (!leaveType) throw new Error('Leave type not found.');
  if (!leaveType.enabled) {
    throw new Error(`${leaveType.name} is currently disabled in HR Leave Settings.`);
  }
  if (data.isHalfDay && !leaveType.allowHalfDay) {
    throw new Error(`Half-day leave is not permitted for ${leaveType.name}.`);
  }
  if (data.days > leaveType.maxConsecutiveDays) {
    throw new Error(
      `Requested days (${data.days}) exceed max consecutive limit (${leaveType.maxConsecutiveDays}) for ${leaveType.name}.`
    );
  }

  const start = new Date(data.startDate);
  const end = new Date(data.endDate);
  if (end < start) {
    throw new Error('End date cannot be earlier than start date.');
  }

  const year = start.getFullYear();

  return prisma.$transaction(async (tx) => {
    let balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: data.employeeId,
          leaveTypeId: data.leaveTypeId,
          year,
        },
      },
    });

    if (!balance) {
      balance = await tx.leaveBalance.create({
        data: {
          employeeId: data.employeeId,
          leaveTypeId: data.leaveTypeId,
          year,
          allocated: leaveType.annualLimit,
          used: 0,
          pending: 0,
          carriedForward: 0,
        },
      });
    }

    const available = balance.allocated + balance.carriedForward - balance.used - balance.pending;
    if (leaveType.paid && data.days > available) {
      throw new Error(
        `Insufficient ${leaveType.name} balance. Available: ${available} days, Requested: ${data.days} days.`
      );
    }

    const autoApprove = !leaveType.requiresApproval;
    const request = await tx.leaveRequest.create({
      data: {
        employeeId: data.employeeId,
        leaveTypeId: data.leaveTypeId,
        startDate: start,
        endDate: end,
        days: data.days,
        isHalfDay: data.isHalfDay,
        reason: data.reason ?? null,
        status: autoApprove ? 'APPROVED' : 'PENDING',
        reviewedBy: autoApprove ? 'System Auto-Approval' : null,
        reviewedAt: autoApprove ? new Date() : null,
      },
      include: { employee: true, leaveType: true },
    });

    await tx.leaveBalance.update({
      where: { id: balance.id },
      data: autoApprove
        ? { used: { increment: data.days } }
        : { pending: { increment: data.days } },
    });

    return request;
  });
}

export async function reviewLeaveRequest(
  id: number,
  action: 'APPROVED' | 'REJECTED' | 'CANCELLED',
  reviewerName: string,
  reviewNote?: string
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.leaveRequest.findUnique({ where: { id } });
    if (!existing) throw new Error('Leave request not found.');
    if (existing.status !== 'PENDING' && !(existing.status === 'APPROVED' && action === 'CANCELLED')) {
      throw new Error(`Cannot change request from ${existing.status} to ${action}.`);
    }

    const year = existing.startDate.getFullYear();
    const balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_leaveTypeId_year: {
          employeeId: existing.employeeId,
          leaveTypeId: existing.leaveTypeId,
          year,
        },
      },
    });

    if (balance) {
      if (existing.status === 'PENDING' && action === 'APPROVED') {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pending: Math.max(0, balance.pending - existing.days),
            used: balance.used + existing.days,
          },
        });
      } else if (existing.status === 'PENDING' && (action === 'REJECTED' || action === 'CANCELLED')) {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            pending: Math.max(0, balance.pending - existing.days),
          },
        });
      } else if (existing.status === 'APPROVED' && action === 'CANCELLED') {
        await tx.leaveBalance.update({
          where: { id: balance.id },
          data: {
            used: Math.max(0, balance.used - existing.days),
          },
        });
      }
    }

    return tx.leaveRequest.update({
      where: { id },
      data: {
        status: action,
        reviewedBy: reviewerName,
        reviewNote: reviewNote ?? null,
        reviewedAt: new Date(),
      },
      include: { employee: true, leaveType: true },
    });
  });
}

export async function listHolidays() {
  return prisma.holiday.findMany({ orderBy: { date: 'asc' } });
}

export async function createHoliday(data: {
  name: string;
  date: string;
  type: 'PUBLIC' | 'COMPANY';
  optional: boolean;
}) {
  return prisma.holiday.create({
    data: {
      name: data.name,
      date: new Date(data.date),
      type: data.type,
      optional: data.optional,
    },
  });
}

export async function deleteHoliday(id: number) {
  await prisma.holiday.delete({ where: { id } });
}

export async function getHrSettingsAndSchedule() {
  const settings = await prisma.hrSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  return {
    settings,
    upcomingLastSaturdays: getUpcomingLastSaturdays(6),
  };
}

export async function updateHrSettings(data: z.infer<typeof hrSettingsSchema>) {
  const settings = await prisma.hrSetting.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });
  return {
    settings,
    upcomingLastSaturdays: getUpcomingLastSaturdays(6),
  };
}

export async function triggerMonthlySummaryNow(month?: number, year?: number, triggeredBy?: string) {
  return sendMonthlyLeaveSummaries({ month, year, triggeredBy });
}

export async function listHrEmailLogs() {
  return prisma.emailLog.findMany({
    where: { module: 'HR' },
    orderBy: { sentAt: 'desc' },
    take: 50,
  });
}
