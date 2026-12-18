import PDFDocument from 'pdfkit';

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

export interface PayslipRenderData {
  id: number;
  month: number;
  year: number;
  workingDays: number;
  paidDays: number;
  lopDays: number;
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  bonus: number;
  reimbursement: number;
  overtimePay: number;
  grossEarnings: number;
  pfEmployee: number;
  esi: number;
  professionalTax: number;
  tds: number;
  otherDeduction: number;
  lopDeduction: number;
  totalDeductions: number;
  netSalary: number;
  remarks?: string | null;
  paymentMode: string;
  employee: {
    empCode: string;
    fullName: string;
    email: string;
    department: string;
    designation: string;
    joiningDate: Date;
    bankName?: string | null;
    bankAccountNo?: string | null;
    ifscCode?: string | null;
    panNumber?: string | null;
    uanNumber?: string | null;
  };
}

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatINRPlain(value: number): string {
  return `INR ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

export function numberToWordsINR(num: number): string {
  const whole = Math.round(Math.max(0, num));
  if (whole === 0) return 'Rupees Zero Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`.trim();
  };

  const parts: string[] = [];
  const crore = Math.floor(whole / 10000000);
  const lakh = Math.floor((whole % 10000000) / 100000);
  const thousand = Math.floor((whole % 100000) / 1000);
  const hundred = Math.floor((whole % 1000) / 100);
  const rest = whole % 100;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ones[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));

  return `Rupees ${parts.join(' ').trim()} Only`;
}

export function maskAccount(acc?: string | null): string {
  if (!acc) return 'N/A';
  const clean = acc.trim();
  if (clean.length <= 4) return clean;
  return `${'X'.repeat(clean.length - 4)}${clean.slice(-4)}`;
}

export function renderPayslipHtml(data: PayslipRenderData): string {
  const periodLabel = `${MONTH_NAMES[data.month - 1]} ${data.year}`;
  const payslipRef = `FC-PAY-${data.year}${String(data.month).padStart(2, '0')}-${data.employee.empCode}`;
  const joinDateStr = new Date(data.employee.joiningDate).toISOString().slice(0, 10);

  const earningsRows = [
    ['Basic Salary', data.basic],
    ['House Rent Allowance (HRA)', data.hra],
    ['Conveyance Allowance', data.conveyance],
    ['Special & Other Allowances', data.specialAllowance],
    ['Bonus / Performance Pay', data.bonus],
    ['Expense Reimbursements', data.reimbursement],
    ['Overtime Pay', data.overtimePay],
  ];

  const deductionRows = [
    ['Provident Fund (EPF)', data.pfEmployee],
    ['Employee State Insurance (ESI)', data.esi],
    ['Professional Tax (PT)', data.professionalTax],
    ['Income Tax (TDS)', data.tds],
    ['Loss of Pay (LOP) Deduction', data.lopDeduction],
    ['Other Deductions', data.otherDeduction],
  ];

  const maxRows = Math.max(earningsRows.length, deductionRows.length);
  const tableRowsHtml = Array.from({ length: maxRows })
    .map((_, idx) => {
      const earn = earningsRows[idx];
      const ded = deductionRows[idx];
      return `
        <tr>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${earn ? earn[0] : ''}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;border-right:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;color:#111827;">${earn ? formatINR(Number(earn[1])) : ''}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;color:#1f2937;">${ded ? ded[0] : ''}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e5e7eb;text-align:right;font-variant-numeric:tabular-nums;color:#111827;">${ded ? formatINR(Number(ded[1])) : ''}</td>
        </tr>`;
    })
    .join('');

  return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Payslip - ${data.employee.fullName} - ${periodLabel}</title>
  </head>
  <body style="margin:0;padding:20px;background:#f3f4f6;font-family:'DM Sans',Arial,sans-serif;color:#111827;">
    <div style="max-width:780px;margin:0 auto;background:#ffffff;border:1px solid #d1d5db;border-radius:12px;overflow:hidden;">
      <!-- Brand Header -->
      <div style="background:#1D523B;color:#ffffff;padding:24px 28px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:24px;font-weight:800;letter-spacing:0.6px;">FUEL<span style="color:#F97316;">CAB</span></div>
          <div style="font-size:12px;opacity:0.9;margin-top:3px;">Triple S Fuelcab Business Solutions Pvt. Ltd. &bull; Roorkee, Uttarakhand</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;opacity:0.8;">Salary Payslip</div>
          <div style="font-size:18px;font-weight:700;margin-top:2px;">${periodLabel}</div>
          <div style="font-size:11px;opacity:0.85;margin-top:2px;">Ref: ${payslipRef}</div>
        </div>
      </div>

      <!-- Employee Info Grid -->
      <div style="padding:22px 28px 14px;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
          <tr>
            <td style="padding:9px 12px;color:#6b7280;width:18%;">Employee Name</td>
            <td style="padding:9px 12px;font-weight:700;width:32%;">${data.employee.fullName}</td>
            <td style="padding:9px 12px;color:#6b7280;width:18%;">Employee Code</td>
            <td style="padding:9px 12px;font-weight:700;width:32%;">${data.employee.empCode}</td>
          </tr>
          <tr>
            <td style="padding:9px 12px;color:#6b7280;border-top:1px solid #e5e7eb;">Department</td>
            <td style="padding:9px 12px;border-top:1px solid #e5e7eb;">${data.employee.department}</td>
            <td style="padding:9px 12px;color:#6b7280;border-top:1px solid #e5e7eb;">Designation</td>
            <td style="padding:9px 12px;border-top:1px solid #e5e7eb;">${data.employee.designation}</td>
          </tr>
          <tr>
            <td style="padding:9px 12px;color:#6b7280;border-top:1px solid #e5e7eb;">Bank Account</td>
            <td style="padding:9px 12px;border-top:1px solid #e5e7eb;">${data.employee.bankName || 'N/A'} (${maskAccount(data.employee.bankAccountNo)})</td>
            <td style="padding:9px 12px;color:#6b7280;border-top:1px solid #e5e7eb;">PAN / UAN</td>
            <td style="padding:9px 12px;border-top:1px solid #e5e7eb;">${data.employee.panNumber || 'N/A'} / ${data.employee.uanNumber || 'N/A'}</td>
          </tr>
          <tr>
            <td style="padding:9px 12px;color:#6b7280;border-top:1px solid #e5e7eb;">Joining Date</td>
            <td style="padding:9px 12px;border-top:1px solid #e5e7eb;">${joinDateStr}</td>
            <td style="padding:9px 12px;color:#6b7280;border-top:1px solid #e5e7eb;">Attendance</td>
            <td style="padding:9px 12px;border-top:1px solid #e5e7eb;">Paid: <strong>${data.paidDays}</strong> / ${data.workingDays} days (LOP: ${data.lopDays})</td>
          </tr>
        </table>
      </div>

      <!-- Earnings & Deductions Table -->
      <div style="padding:10px 28px 18px;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #d1d5db;">
          <thead>
            <tr style="background:#0A3523;color:#ffffff;">
              <th style="padding:10px 12px;text-align:left;width:31%;">Earnings</th>
              <th style="padding:10px 12px;text-align:right;width:19%;border-right:1px solid #1D523B;">Amount</th>
              <th style="padding:10px 12px;text-align:left;width:31%;">Deductions</th>
              <th style="padding:10px 12px;text-align:right;width:19%;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
          <tfoot>
            <tr style="background:#f3f4f6;font-weight:700;font-size:13.5px;">
              <td style="padding:11px 12px;border-top:2px solid #9ca3af;">Gross Earnings</td>
              <td style="padding:11px 12px;border-top:2px solid #9ca3af;border-right:1px solid #d1d5db;text-align:right;color:#1D523B;">${formatINR(data.grossEarnings)}</td>
              <td style="padding:11px 12px;border-top:2px solid #9ca3af;">Total Deductions</td>
              <td style="padding:11px 12px;border-top:2px solid #9ca3af;text-align:right;color:#b91c1c;">${formatINR(data.totalDeductions)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Net Salary Banner -->
      <div style="padding:0 28px 24px;">
        <div style="background:#ecfdf5;border:1px solid #1D523B;border-radius:10px;padding:16px 20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.8px;color:#1D523B;font-weight:700;">Net Salary Payable (${data.paymentMode.replace('_', ' ')})</div>
              <div style="font-size:13px;color:#374151;margin-top:4px;">${numberToWordsINR(data.netSalary)}</div>
            </div>
            <div style="font-size:24px;font-weight:800;color:#1D523B;font-variant-numeric:tabular-nums;">
              ${formatINR(data.netSalary)}
            </div>
          </div>
        </div>
        ${
          data.remarks
            ? `<div style="margin-top:12px;font-size:12.5px;color:#4b5563;"><strong>Remarks:</strong> ${data.remarks}</div>`
            : ''
        }
        <div style="margin-top:18px;padding-top:12px;border-top:1px dashed #d1d5db;display:flex;justify-content:space-between;font-size:11.5px;color:#6b7280;">
          <span>This is a system-generated payslip from FuelCab Accountant Management.</span>
          <span>Authorized Signatory &bull; Finance Dept</span>
        </div>
      </div>
    </div>
  </body>
</html>`;
}

export async function generatePayslipPdfBuffer(data: PayslipRenderData): Promise<Buffer> {
  const periodLabel = `${MONTH_NAMES[data.month - 1]} ${data.year}`;
  const payslipRef = `FC-PAY-${data.year}${String(data.month).padStart(2, '0')}-${data.employee.empCode}`;
  const joinDateStr = new Date(data.employee.joiningDate).toISOString().slice(0, 10);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(40, 40, 515, 72).fill('#1D523B');
    doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text('FUELCAB', 56, 56);
    doc.fontSize(9).font('Helvetica').text('Triple S Fuelcab Business Solutions Pvt. Ltd. | Roorkee, Uttarakhand', 56, 82);
    doc.fontSize(13).font('Helvetica-Bold').text(`PAYSLIP - ${periodLabel}`, 340, 58, { align: 'right', width: 200 });
    doc.fontSize(9).font('Helvetica').text(`Ref: ${payslipRef}`, 340, 80, { align: 'right', width: 200 });

    // Employee Info Box
    let y = 128;
    doc.rect(40, y, 515, 86).fillAndStroke('#F9FAFB', '#D1D5DB');
    doc.fillColor('#111827').fontSize(9.5);

    const leftInfo = [
      ['Employee Name:', data.employee.fullName],
      ['Department:', data.employee.department],
      ['Bank Account:', `${data.employee.bankName || 'N/A'} (${maskAccount(data.employee.bankAccountNo)})`],
      ['Joining Date:', joinDateStr],
    ];
    const rightInfo = [
      ['Employee Code:', data.employee.empCode],
      ['Designation:', data.employee.designation],
      ['PAN / UAN:', `${data.employee.panNumber || 'N/A'} / ${data.employee.uanNumber || 'N/A'}`],
      ['Attendance:', `Paid ${data.paidDays} / ${data.workingDays} (LOP ${data.lopDays})`],
    ];

    leftInfo.forEach(([k, v], i) => {
      const rowY = y + 10 + i * 19;
      doc.font('Helvetica').fillColor('#6B7280').text(k, 52, rowY);
      doc.font('Helvetica-Bold').fillColor('#111827').text(v, 140, rowY, { width: 155 });
    });
    rightInfo.forEach(([k, v], i) => {
      const rowY = y + 10 + i * 19;
      doc.font('Helvetica').fillColor('#6B7280').text(k, 310, rowY);
      doc.font('Helvetica-Bold').fillColor('#111827').text(v, 395, rowY, { width: 150 });
    });

    // Earnings / Deductions Table Header
    y = 232;
    doc.rect(40, y, 515, 24).fill('#0A3523');
    doc.fillColor('#FFFFFF').fontSize(9.5).font('Helvetica-Bold');
    doc.text('EARNINGS', 52, y + 7);
    doc.text('AMOUNT', 210, y + 7, { width: 75, align: 'right' });
    doc.text('DEDUCTIONS', 310, y + 7);
    doc.text('AMOUNT', 468, y + 7, { width: 75, align: 'right' });

    const earningsRows: Array<[string, number]> = [
      ['Basic Salary', data.basic],
      ['House Rent Allowance (HRA)', data.hra],
      ['Conveyance Allowance', data.conveyance],
      ['Special & Other Allowances', data.specialAllowance],
      ['Bonus / Performance Pay', data.bonus],
      ['Expense Reimbursements', data.reimbursement],
      ['Overtime Pay', data.overtimePay],
    ];
    const deductionRows: Array<[string, number]> = [
      ['Provident Fund (EPF)', data.pfEmployee],
      ['ESI Contribution', data.esi],
      ['Professional Tax (PT)', data.professionalTax],
      ['Income Tax (TDS)', data.tds],
      ['LOP Deduction', data.lopDeduction],
      ['Other Deductions', data.otherDeduction],
    ];

    y += 24;
    const rows = Math.max(earningsRows.length, deductionRows.length);
    for (let i = 0; i < rows; i++) {
      doc.rect(40, y, 515, 22).stroke('#E5E7EB');
      doc.fillColor('#1F2937').font('Helvetica').fontSize(9);
      if (earningsRows[i]) {
        doc.text(earningsRows[i][0], 52, y + 6, { width: 155 });
        doc.text(formatINRPlain(earningsRows[i][1]), 205, y + 6, { width: 80, align: 'right' });
      }
      if (deductionRows[i]) {
        doc.text(deductionRows[i][0], 310, y + 6, { width: 155 });
        doc.text(formatINRPlain(deductionRows[i][1]), 463, y + 6, { width: 80, align: 'right' });
      }
      y += 22;
    }

    // Totals Row
    doc.rect(40, y, 515, 26).fillAndStroke('#F3F4F6', '#9CA3AF');
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#1D523B');
    doc.text('Gross Earnings', 52, y + 8);
    doc.text(formatINRPlain(data.grossEarnings), 195, y + 8, { width: 90, align: 'right' });
    doc.fillColor('#B91C1C');
    doc.text('Total Deductions', 310, y + 8);
    doc.text(formatINRPlain(data.totalDeductions), 453, y + 8, { width: 90, align: 'right' });

    // Net Salary Summary Box
    y += 42;
    doc.rect(40, y, 515, 58).fillAndStroke('#ECFDF5', '#1D523B');
    doc.fillColor('#1D523B').font('Helvetica-Bold').fontSize(10).text(`NET SALARY PAYABLE (${data.paymentMode.replace('_', ' ')})`, 54, y + 12);
    doc.fillColor('#374151').font('Helvetica').fontSize(9.5).text(numberToWordsINR(data.netSalary), 54, y + 32, { width: 320 });
    doc.fillColor('#1D523B').font('Helvetica-Bold').fontSize(16).text(formatINRPlain(data.netSalary), 360, y + 18, { width: 180, align: 'right' });

    // Footer
    doc.fillColor('#6B7280').font('Helvetica').fontSize(8.5).text(
      'This is a computer-generated payslip issued by FuelCab Accountant Management.',
      40,
      y + 78
    );

    doc.end();
  });
}
