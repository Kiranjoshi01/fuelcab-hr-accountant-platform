export type UserRole = 'ADMIN' | 'HR' | 'ACCOUNTANT';
export type ModuleKey = 'HR' | 'ACCOUNTANT';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface Employee {
  id: number;
  empCode: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  managerName?: string | null;
  joiningDate: string;
  employmentType: 'FULL_TIME' | 'CONTRACT';
  status: 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';
  bankName?: string | null;
  bankAccountNo?: string | null;
  ifscCode?: string | null;
  panNumber?: string | null;
  uanNumber?: string | null;
  salaryStructure?: SalaryStructure | null;
}

export interface LeaveType {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  enabled: boolean;
  annualLimit: number;
  accrualMode: 'UPFRONT' | 'MONTHLY';
  carryForward: boolean;
  maxCarryForward: number;
  encashable: boolean;
  allowHalfDay: boolean;
  minNoticeDays: number;
  maxConsecutiveDays: number;
  requiresApproval: boolean;
  paid: boolean;
  applicableGender: 'ALL' | 'MALE' | 'FEMALE';
  color: string;
  sortOrder: number;
}

export interface LeaveBalance {
  id: number;
  employeeId: number;
  leaveTypeId: number;
  year: number;
  allocated: number;
  used: number;
  pending: number;
  carriedForward: number;
  employee: {
    id: number;
    empCode: string;
    fullName: string;
    department: string;
    status: string;
  };
  leaveType: LeaveType;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  leaveTypeId: number;
  startDate: string;
  endDate: string;
  days: number;
  isHalfDay: boolean;
  reason?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewedBy?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  employee: {
    id: number;
    empCode: string;
    fullName: string;
    department: string;
    designation?: string;
  };
  leaveType: LeaveType;
}

export interface Holiday {
  id: number;
  name: string;
  date: string;
  type: 'PUBLIC' | 'COMPANY';
  optional: boolean;
}

export interface HrSettings {
  id: number;
  workingDaysPerWeek: number;
  weekendDays: string;
  monthlySummaryEnabled: boolean;
  monthlySummaryTime: string;
  monthlySummaryTimezone: string;
  hrCopyEmail?: string | null;
  lastSummaryRunAt?: string | null;
}

export interface SalaryStructure {
  id: number;
  employeeId: number;
  ctcAnnual: number;
  basicMonthly: number;
  hraMonthly: number;
  conveyanceMonthly: number;
  specialAllowanceMonthly: number;
  otherAllowanceMonthly: number;
  pfEnabled: boolean;
  pfEmployeeMonthly: number;
  esiEnabled: boolean;
  esiMonthly: number;
  professionalTaxMonthly: number;
  tdsMonthly: number;
  otherDeductionsMonthly: number;
  paymentMode: 'BANK_TRANSFER' | 'CHEQUE' | 'UPI';
}

export interface Payslip {
  id: number;
  payrollRunId: number;
  employeeId: number;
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
  emailStatus: 'NOT_SENT' | 'SENT' | 'QUEUED_PREVIEW' | 'FAILED';
  emailedAt?: string | null;
  remarks?: string | null;
  employee: Employee;
}

export interface PayrollRun {
  id: number;
  month: number;
  year: number;
  status: 'DRAFT' | 'FINALIZED';
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  employeeCount: number;
  finalizedAt?: string | null;
  createdBy: string;
  payslips: Payslip[];
}

export interface ExpenseClaim {
  id: number;
  employeeId: number;
  title: string;
  category: 'TRAVEL' | 'FUEL' | 'MEAL' | 'EQUIPMENT' | 'OTHER';
  amount: number;
  claimDate: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  notes?: string | null;
  employee: {
    id: number;
    empCode: string;
    fullName: string;
    department: string;
  };
}

export interface EmailLog {
  id: number;
  module: 'HR' | 'ACCOUNTANT';
  recipientEmail: string;
  recipientName: string;
  subject: string;
  bodyPreview: string;
  htmlBody: string;
  attachmentName?: string | null;
  status: 'SENT' | 'QUEUED_PREVIEW' | 'FAILED';
  errorMessage?: string | null;
  sentAt: string;
}
