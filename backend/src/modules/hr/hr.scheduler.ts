import cron from 'node-cron';
import { prisma } from '../../config/db';
import { sendPlatformEmail } from '../../services/mailer';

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

/**
 * Returns the Date object (local calendar date) of the last Saturday
 * for the given year and 1-based month (1..12).
 */
export function getLastSaturdayOfMonth(year: number, month: number): Date {
  const lastDay = new Date(year, month, 0);
  const dayOfWeek = lastDay.getDay(); // 0=Sun ... 6=Sat
  const offset = (dayOfWeek + 1) % 7; // Sat->0, Sun->1, Mon->2 ... Fri->6
  return new Date(year, month - 1, lastDay.getDate() - offset);
}

export function getZonedParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value])
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: parts.hour === '24' ? '00' : parts.hour,
    minute: parts.minute,
    weekday: parts.weekday, // e.g. "Sat"
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    hhmm: `${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`,
  };
}

export function isLastSaturdayInZone(date: Date, timeZone: string): boolean {
  const zoned = getZonedParts(date, timeZone);
  if (zoned.weekday !== 'Sat') return false;
  const daysInMonth = new Date(zoned.year, zoned.month, 0).getDate();
  return zoned.day + 7 > daysInMonth;
}

export function getUpcomingLastSaturdays(count = 6) {
  const now = new Date();
  const results: Array<{ month: number; year: number; label: string; isoDate: string }> = [];
  let y = now.getFullYear();
  let m = now.getMonth() + 1;

  for (let i = 0; i < count + 2 && results.length < count; i++) {
    const sat = getLastSaturdayOfMonth(y, m);
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (sat >= todayMidnight) {
      const yyyy = sat.getFullYear();
      const mm = String(sat.getMonth() + 1).padStart(2, '0');
      const dd = String(sat.getDate()).padStart(2, '0');
      results.push({
        month: m,
        year: y,
        label: `${MONTH_NAMES[m - 1]} ${y}`,
        isoDate: `${yyyy}-${mm}-${dd}`,
      });
    }
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return results;
}

function buildLeaveSummaryHtml(params: {
  employeeName: string;
  empCode: string;
  department: string;
  monthLabel: string;
  year: number;
  monthLeaves: Array<{ typeName: string; start: string; end: string; days: number; status: string }>;
  balances: Array<{
    name: string;
    code: string;
    allocated: number;
    carriedForward: number;
    used: number;
    pending: number;
    remaining: number;
  }>;
}) {
  const totalTakenThisMonth = params.monthLeaves
    .filter((l) => l.status === 'APPROVED')
    .reduce((sum, l) => sum + l.days, 0);

  const monthRows =
    params.monthLeaves.length > 0
      ? params.monthLeaves
          .map(
            (l) => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${l.typeName}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${l.start} to ${l.end}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${l.days}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:center;">${l.status}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="4" style="padding:12px;text-align:center;color:#6b7280;">No leave requests recorded in ${params.monthLabel}.</td></tr>`;

  const balanceRows = params.balances
    .map(
      (b) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-weight:600;">${b.name} (${b.code})</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${b.allocated + b.carriedForward}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${b.used}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;">${b.pending}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;color:#1D523B;">${b.remaining}</td>
      </tr>`
    )
    .join('');

  return `
  <div style="font-family:'DM Sans',Arial,sans-serif;max-width:660px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;background:#ffffff;color:#111827;">
    <div style="background:#1D523B;padding:22px 26px;color:#ffffff;">
      <div style="font-size:20px;font-weight:700;letter-spacing:0.5px;">FUEL<span style="color:#F97316;">CAB</span> HR Management</div>
      <div style="font-size:13px;opacity:0.88;margin-top:4px;">Monthly Leave Summary &bull; ${params.monthLabel}</div>
    </div>
    <div style="padding:24px 26px;">
      <p style="margin:0 0 12px;">Hi <strong>${params.employeeName}</strong> (${params.empCode} &bull; ${params.department}),</p>
      <p style="margin:0 0 18px;color:#4b5563;font-size:14px;">
        Here is your end-of-month leave summary for <strong>${params.monthLabel}</strong>. Approved leave days taken this month: <strong>${totalTakenThisMonth}</strong>.
      </p>

      <h3 style="font-size:14px;text-transform:uppercase;letter-spacing:0.6px;color:#1D523B;margin:18px 0 8px;">Leaves in ${params.monthLabel}</h3>
      <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e5e7eb;">
        <thead>
          <tr style="background:#f9fafb;color:#374151;">
            <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #e5e7eb;">Leave Type</th>
            <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #e5e7eb;">Dates</th>
            <th style="padding:8px 10px;text-align:right;border-bottom:1px solid #e5e7eb;">Days</th>
            <th style="padding:8px 10px;text-align:center;border-bottom:1px solid #e5e7eb;">Status</th>
          </tr>
        </thead>
        <tbody>${monthRows}</tbody>
      </table>

      <h3 style="font-size:14px;text-transform:uppercase;letter-spacing:0.6px;color:#1D523B;margin:22px 0 8px;">${params.year} Leave Balance Snapshot</h3>
      <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e5e7eb;">
        <thead>
          <tr style="background:#f9fafb;color:#374151;">
            <th style="padding:8px 10px;text-align:left;border-bottom:1px solid #e5e7eb;">Type</th>
            <th style="padding:8px 10px;text-align:right;border-bottom:1px solid #e5e7eb;">Total</th>
            <th style="padding:8px 10px;text-align:right;border-bottom:1px solid #e5e7eb;">Used</th>
            <th style="padding:8px 10px;text-align:right;border-bottom:1px solid #e5e7eb;">Pending</th>
            <th style="padding:8px 10px;text-align:right;border-bottom:1px solid #e5e7eb;">Remaining</th>
          </tr>
        </thead>
        <tbody>${balanceRows}</tbody>
      </table>

      <p style="margin:22px 0 0;font-size:12px;color:#6b7280;">
        This automated report is scheduled for the last Saturday of every month by FuelCab HR Management.
      </p>
    </div>
  </div>`;
}

export async function sendMonthlyLeaveSummaries(options?: {
  month?: number;
  year?: number;
  triggeredBy?: string;
}) {
  const now = new Date();
  const targetYear = options?.year ?? now.getFullYear();
  const targetMonth = options?.month ?? now.getMonth() + 1;
  const monthLabel = `${MONTH_NAMES[targetMonth - 1]} ${targetYear}`;

  const monthStart = new Date(targetYear, targetMonth - 1, 1);
  const monthEnd = new Date(targetYear, targetMonth, 0, 23, 59, 59, 999);

  const employees = await prisma.employee.findMany({
    where: { status: { not: 'INACTIVE' } },
    include: {
      leaveBalances: {
        where: { year: targetYear },
        include: { leaveType: true },
      },
      leaveRequests: {
        where: {
          startDate: { lte: monthEnd },
          endDate: { gte: monthStart },
        },
        include: { leaveType: true },
        orderBy: { startDate: 'asc' },
      },
    },
    orderBy: { empCode: 'asc' },
  });

  const results = [];
  for (const emp of employees) {
    const enabledBalances = emp.leaveBalances
      .filter((b) => b.leaveType.enabled)
      .sort((a, b) => a.leaveType.sortOrder - b.leaveType.sortOrder)
      .map((b) => ({
        name: b.leaveType.name,
        code: b.leaveType.code,
        allocated: b.allocated,
        carriedForward: b.carriedForward,
        used: b.used,
        pending: b.pending,
        remaining: Math.max(0, b.allocated + b.carriedForward - b.used - b.pending),
      }));

    const monthLeaves = emp.leaveRequests.map((lr) => ({
      typeName: lr.leaveType.name,
      start: lr.startDate.toISOString().slice(0, 10),
      end: lr.endDate.toISOString().slice(0, 10),
      days: lr.days,
      status: lr.status,
    }));

    const html = buildLeaveSummaryHtml({
      employeeName: emp.fullName,
      empCode: emp.empCode,
      department: emp.department,
      monthLabel,
      year: targetYear,
      monthLeaves,
      balances: enabledBalances,
    });

    const textSummary = enabledBalances
      .map((b) => `${b.code}: Used ${b.used}, Remaining ${b.remaining}`)
      .join(' | ');

    const mailRes = await sendPlatformEmail({
      module: 'HR',
      to: emp.email,
      recipientName: emp.fullName,
      subject: `FuelCab Monthly Leave Summary — ${monthLabel}`,
      text: `Hi ${emp.fullName}, here is your leave summary for ${monthLabel}. Balances: ${textSummary}`,
      html,
    });

    results.push({
      employeeId: emp.id,
      empCode: emp.empCode,
      name: emp.fullName,
      email: emp.email,
      status: mailRes.status,
      logId: mailRes.logId,
    });
  }

  const settings = await prisma.hrSetting.findUnique({ where: { id: 1 } });
  if (settings?.hrCopyEmail && settings.hrCopyEmail.trim()) {
    const digestRows = results
      .map(
        (r) =>
          `<tr><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${r.empCode}</td><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${r.name}</td><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${r.email}</td><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb;">${r.status}</td></tr>`
      )
      .join('');
    await sendPlatformEmail({
      module: 'HR',
      to: settings.hrCopyEmail.trim(),
      recipientName: 'FuelCab HR Digest',
      subject: `FuelCab HR Copy: Monthly Leave Summaries Sent — ${monthLabel}`,
      text: `Monthly leave summaries dispatched to ${results.length} active FuelCab employee(s) for ${monthLabel}.`,
      html: `<div style="font-family:'DM Sans',Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;"><div style="background:#1D523B;color:#fff;padding:16px 20px;font-weight:700;">FUELCAB HR Digest — ${monthLabel}</div><div style="padding:18px 20px;"><p style="margin:0 0 12px;">Dispatched <strong>${results.length}</strong> employee leave summary emails.</p><table style="width:100%;border-collapse:collapse;font-size:13px;"><thead><tr style="background:#f9fafb;"><th style="padding:6px 10px;text-align:left;">Code</th><th style="padding:6px 10px;text-align:left;">Employee</th><th style="padding:6px 10px;text-align:left;">Email</th><th style="padding:6px 10px;text-align:left;">Status</th></tr></thead><tbody>${digestRows}</tbody></table></div></div>`,
    });
  }

  await prisma.hrSetting.upsert({
    where: { id: 1 },
    update: { lastSummaryRunAt: new Date() },
    create: { id: 1, lastSummaryRunAt: new Date() },
  });

  return {
    month: targetMonth,
    year: targetYear,
    monthLabel,
    triggeredBy: options?.triggeredBy ?? 'LAST_SATURDAY_CRON',
    sentCount: results.length,
    results,
  };
}

let schedulerStarted = false;

export function startHrLeaveScheduler() {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Check every minute so dynamic time/timezone changes in HR Settings apply immediately
  cron.schedule('* * * * *', async () => {
    try {
      const settings = await prisma.hrSetting.findUnique({ where: { id: 1 } });
      if (!settings || !settings.monthlySummaryEnabled) return;

      const tz = settings.monthlySummaryTimezone || 'Asia/Kolkata';
      const now = new Date();
      if (!isLastSaturdayInZone(now, tz)) return;

      const zonedNow = getZonedParts(now, tz);
      if (zonedNow.hhmm !== settings.monthlySummaryTime) return;

      // Prevent duplicate dispatch on the same calendar day
      if (settings.lastSummaryRunAt) {
        const lastRun = getZonedParts(settings.lastSummaryRunAt, tz);
        if (lastRun.dateKey === zonedNow.dateKey) return;
      }

      console.log(`[HR Scheduler] Running Last-Saturday monthly leave summary for ${zonedNow.dateKey}`);
      await sendMonthlyLeaveSummaries({
        month: zonedNow.month,
        year: zonedNow.year,
        triggeredBy: 'LAST_SATURDAY_CRON',
      });
    } catch (error) {
      console.error('[HR Scheduler] Error in monthly leave summary cron:', error);
    }
  });
}
