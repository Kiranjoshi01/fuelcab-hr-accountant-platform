import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const year = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  // 1. Seed Users (Admin with access to both modules, plus dedicated HR & Accountant users)
  const adminHash = await bcrypt.hash('FuelCab@2026', 10);
  const hrHash = await bcrypt.hash('HrFuelCab@2026', 10);
  const accHash = await bcrypt.hash('AccFuelCab@2026', 10);

  await prisma.user.upsert({
    where: { email: 'admin@fuelcab.com' },
    update: {},
    create: {
      email: 'admin@fuelcab.com',
      passwordHash: adminHash,
      name: 'Aarav Mehta (Admin)',
      role: 'ADMIN',
      active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'hr@fuelcab.com' },
    update: {},
    create: {
      email: 'hr@fuelcab.com',
      passwordHash: hrHash,
      name: 'Priya Nair (HR Lead)',
      role: 'HR',
      active: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'accounts@fuelcab.com' },
    update: {},
    create: {
      email: 'accounts@fuelcab.com',
      passwordHash: accHash,
      name: 'Rohan Sharma (Finance)',
      role: 'ACCOUNTANT',
      active: true,
    },
  });

  // 2. Seed HR Settings
  await prisma.hrSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      workingDaysPerWeek: 6,
      weekendDays: 'SUN',
      monthlySummaryEnabled: true,
      monthlySummaryTime: '10:00',
      monthlySummaryTimezone: 'Asia/Kolkata',
      hrCopyEmail: 'hr@fuelcab.com',
    },
  });

  // 3. Seed Leave Types (including Casual, Sick, Earned/Annual, Maternity/Paternity, Bereavement, Comp-Off, Unpaid LOP)
  const leaveTypesData = [
    {
      code: 'CL',
      name: 'Casual Leave',
      description: 'Short-notice personal errands, family events, or urgent commitments.',
      enabled: true,
      annualLimit: 12,
      accrualMode: 'MONTHLY' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: true,
      minNoticeDays: 1,
      maxConsecutiveDays: 3,
      requiresApproval: true,
      paid: true,
      applicableGender: 'ALL' as const,
      color: '#1D523B',
      sortOrder: 1,
    },
    {
      code: 'SL',
      name: 'Sick Leave',
      description: 'Medical recovery, illness, or doctor consultations.',
      enabled: true,
      annualLimit: 10,
      accrualMode: 'UPFRONT' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: true,
      minNoticeDays: 0,
      maxConsecutiveDays: 7,
      requiresApproval: true,
      paid: true,
      applicableGender: 'ALL' as const,
      color: '#EA580C',
      sortOrder: 2,
    },
    {
      code: 'EL',
      name: 'Earned / Annual Leave',
      description: 'Planned vacations and long breaks earned over service.',
      enabled: true,
      annualLimit: 18,
      accrualMode: 'MONTHLY' as const,
      carryForward: true,
      maxCarryForward: 30,
      encashable: true,
      allowHalfDay: false,
      minNoticeDays: 7,
      maxConsecutiveDays: 15,
      requiresApproval: true,
      paid: true,
      applicableGender: 'ALL' as const,
      color: '#047857',
      sortOrder: 3,
    },
    {
      code: 'CO',
      name: 'Compensatory Off',
      description: 'Leave earned for working on weekends or public holidays.',
      enabled: true,
      annualLimit: 6,
      accrualMode: 'UPFRONT' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: true,
      minNoticeDays: 1,
      maxConsecutiveDays: 2,
      requiresApproval: true,
      paid: true,
      applicableGender: 'ALL' as const,
      color: '#7AC93B',
      sortOrder: 4,
    },
    {
      code: 'ML',
      name: 'Maternity Leave',
      description: 'Paid statutory maternity benefit for expecting mothers.',
      enabled: true,
      annualLimit: 182,
      accrualMode: 'UPFRONT' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: false,
      minNoticeDays: 30,
      maxConsecutiveDays: 182,
      requiresApproval: true,
      paid: true,
      applicableGender: 'FEMALE' as const,
      color: '#5932EA',
      sortOrder: 5,
    },
    {
      code: 'PL',
      name: 'Paternity Leave',
      description: 'Paid leave for new fathers around childbirth or adoption.',
      enabled: true,
      annualLimit: 15,
      accrualMode: 'UPFRONT' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: false,
      minNoticeDays: 15,
      maxConsecutiveDays: 15,
      requiresApproval: true,
      paid: true,
      applicableGender: 'MALE' as const,
      color: '#2563EB',
      sortOrder: 6,
    },
    {
      code: 'BL',
      name: 'Bereavement Leave',
      description: 'Compassionate leave in the event of an immediate family loss.',
      enabled: false,
      annualLimit: 5,
      accrualMode: 'UPFRONT' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: false,
      minNoticeDays: 0,
      maxConsecutiveDays: 5,
      requiresApproval: true,
      paid: true,
      applicableGender: 'ALL' as const,
      color: '#6B7280',
      sortOrder: 7,
    },
    {
      code: 'LOP',
      name: 'Loss of Pay (Unpaid)',
      description: 'Unpaid leave when paid leave balances are exhausted.',
      enabled: true,
      annualLimit: 30,
      accrualMode: 'UPFRONT' as const,
      carryForward: false,
      maxCarryForward: 0,
      encashable: false,
      allowHalfDay: true,
      minNoticeDays: 0,
      maxConsecutiveDays: 30,
      requiresApproval: true,
      paid: false,
      applicableGender: 'ALL' as const,
      color: '#D32F2F',
      sortOrder: 8,
    },
  ];

  for (const lt of leaveTypesData) {
    await prisma.leaveType.upsert({
      where: { code: lt.code },
      update: {},
      create: lt,
    });
  }

  const allLeaveTypes = await prisma.leaveType.findMany();
  const leaveByCode = Object.fromEntries(allLeaveTypes.map((lt) => [lt.code, lt]));

  // 4. Seed FuelCab Employees
  const employeesData = [
    {
      empCode: 'FC-101',
      fullName: 'Vikram Rathore',
      email: 'vikram.rathore@fuelcab.com',
      phone: '+91 98104 22110',
      department: 'Fleet & Logistics',
      designation: 'Regional Operations Manager',
      managerName: 'Malik Shoaib',
      joiningDate: new Date(`${year - 2}-04-10`),
      employmentType: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      bankName: 'HDFC Bank',
      bankAccountNo: '501004829104',
      ifscCode: 'HDFC0001284',
      panNumber: 'ABCPR4920K',
      uanNumber: '101458291032',
      salary: {
        ctcAnnual: 1140000,
        basicMonthly: 47500,
        hraMonthly: 23750,
        conveyanceMonthly: 3200,
        specialAllowanceMonthly: 18550,
        otherAllowanceMonthly: 2000,
        pfEmployeeMonthly: 1800,
        esiEnabled: false,
        esiMonthly: 0,
        professionalTaxMonthly: 200,
        tdsMonthly: 5200,
        otherDeductionsMonthly: 0,
      },
    },
    {
      empCode: 'FC-102',
      fullName: 'Ananya Verma',
      email: 'ananya.verma@fuelcab.com',
      phone: '+91 98971 55320',
      department: 'Engineering',
      designation: 'Senior Full-Stack Engineer',
      managerName: 'Sajid Mohd',
      joiningDate: new Date(`${year - 1}-01-15`),
      employmentType: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      bankName: 'ICICI Bank',
      bankAccountNo: '004201559812',
      ifscCode: 'ICIC0000042',
      panNumber: 'BHPPV8312M',
      uanNumber: '101884209114',
      salary: {
        ctcAnnual: 1440000,
        basicMonthly: 60000,
        hraMonthly: 30000,
        conveyanceMonthly: 3200,
        specialAllowanceMonthly: 24800,
        otherAllowanceMonthly: 2000,
        pfEmployeeMonthly: 1800,
        esiEnabled: false,
        esiMonthly: 0,
        professionalTaxMonthly: 200,
        tdsMonthly: 8500,
        otherDeductionsMonthly: 0,
      },
    },
    {
      empCode: 'FC-103',
      fullName: 'Arjun Tiwari',
      email: 'arjun.tiwari@fuelcab.com',
      phone: '+91 97602 88412',
      department: 'Biofuel Marketplace',
      designation: 'Supply Chain Lead',
      managerName: 'Vikram Rathore',
      joiningDate: new Date(`${year - 2}-09-01`),
      employmentType: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      bankName: 'State Bank of India',
      bankAccountNo: '309481029481',
      ifscCode: 'SBIN0004291',
      panNumber: 'CDWPT9120A',
      uanNumber: '101229384712',
      salary: {
        ctcAnnual: 780000,
        basicMonthly: 32500,
        hraMonthly: 16250,
        conveyanceMonthly: 2400,
        specialAllowanceMonthly: 12350,
        otherAllowanceMonthly: 1500,
        pfEmployeeMonthly: 1800,
        esiEnabled: false,
        esiMonthly: 0,
        professionalTaxMonthly: 200,
        tdsMonthly: 2100,
        otherDeductionsMonthly: 0,
      },
    },
    {
      empCode: 'FC-104',
      fullName: 'Meera Joshi',
      email: 'meera.joshi@fuelcab.com',
      phone: '+91 99110 74190',
      department: 'People & Culture',
      designation: 'HR Operations Specialist',
      managerName: 'Priya Nair',
      joiningDate: new Date(`${year - 1}-06-12`),
      employmentType: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      bankName: 'Axis Bank',
      bankAccountNo: '918010042918',
      ifscCode: 'UTIB0000312',
      panNumber: 'DEKPJ4401P',
      uanNumber: '101993847120',
      salary: {
        ctcAnnual: 660000,
        basicMonthly: 27500,
        hraMonthly: 13750,
        conveyanceMonthly: 2000,
        specialAllowanceMonthly: 10250,
        otherAllowanceMonthly: 1500,
        pfEmployeeMonthly: 1800,
        esiEnabled: false,
        esiMonthly: 0,
        professionalTaxMonthly: 200,
        tdsMonthly: 1100,
        otherDeductionsMonthly: 0,
      },
    },
    {
      empCode: 'FC-105',
      fullName: 'Karanveer Gill',
      email: 'karanveer.gill@fuelcab.com',
      phone: '+91 96540 19283',
      department: 'Fleet & Logistics',
      designation: 'Bowser Safety & Compliance Officer',
      managerName: 'Vikram Rathore',
      joiningDate: new Date(`${year}-02-03`),
      employmentType: 'FULL_TIME' as const,
      status: 'ACTIVE' as const,
      bankName: 'Kotak Mahindra Bank',
      bankAccountNo: '741290184721',
      ifscCode: 'KKBK0000182',
      panNumber: 'EFLPG7821R',
      uanNumber: '101667281904',
      salary: {
        ctcAnnual: 540000,
        basicMonthly: 22500,
        hraMonthly: 11250,
        conveyanceMonthly: 2000,
        specialAllowanceMonthly: 8250,
        otherAllowanceMonthly: 1000,
        pfEmployeeMonthly: 1800,
        esiEnabled: false,
        esiMonthly: 0,
        professionalTaxMonthly: 200,
        tdsMonthly: 500,
        otherDeductionsMonthly: 0,
      },
    },
  ];

  const createdEmployees = [];
  for (const emp of employeesData) {
    const { salary, ...empFields } = emp;
    const savedEmp = await prisma.employee.upsert({
      where: { empCode: emp.empCode },
      update: {},
      create: empFields,
    });
    createdEmployees.push(savedEmp);

    // Seed Salary Structure
    await prisma.salaryStructure.upsert({
      where: { employeeId: savedEmp.id },
      update: {},
      create: {
        employeeId: savedEmp.id,
        ...salary,
        pfEnabled: true,
        paymentMode: 'BANK_TRANSFER',
      },
    });

    // Seed Leave Balances for current year for all enabled leave types
    for (const lt of allLeaveTypes) {
      await prisma.leaveBalance.upsert({
        where: {
          employeeId_leaveTypeId_year: {
            employeeId: savedEmp.id,
            leaveTypeId: lt.id,
            year,
          },
        },
        update: {},
        create: {
          employeeId: savedEmp.id,
          leaveTypeId: lt.id,
          year,
          allocated: lt.annualLimit,
          used: 0,
          pending: 0,
          carriedForward: lt.code === 'EL' ? 3 : 0,
        },
      });
    }
  }

  // 5. Seed Sample Leave Requests (only if none exist yet)
  const existingRequests = await prisma.leaveRequest.count();
  if (existingRequests === 0 && createdEmployees.length >= 4) {
    const [vikram, ananya, arjun, meera] = createdEmployees;
    const cl = leaveByCode['CL'];
    const sl = leaveByCode['SL'];
    const el = leaveByCode['EL'];
    const lop = leaveByCode['LOP'];

    const monthStart = new Date(year, currentMonth - 1, 4);
    const monthMid = new Date(year, currentMonth - 1, 11);
    const upcoming1 = new Date(year, currentMonth - 1, 18);
    const upcoming2 = new Date(year, currentMonth - 1, 22);

    await prisma.leaveRequest.createMany({
      data: [
        {
          employeeId: vikram.id,
          leaveTypeId: cl.id,
          startDate: monthStart,
          endDate: new Date(year, currentMonth - 1, 5),
          days: 2,
          reason: 'Family function in Dehradun',
          status: 'APPROVED',
          reviewedBy: 'Priya Nair (HR Lead)',
          reviewNote: 'Approved — handoff covered by Arjun.',
          reviewedAt: new Date(),
        },
        {
          employeeId: ananya.id,
          leaveTypeId: sl.id,
          startDate: monthMid,
          endDate: monthMid,
          days: 1,
          reason: 'Seasonal fever and rest',
          status: 'APPROVED',
          reviewedBy: 'Priya Nair (HR Lead)',
          reviewNote: 'Take care and get well soon.',
          reviewedAt: new Date(),
        },
        {
          employeeId: arjun.id,
          leaveTypeId: lop.id,
          startDate: new Date(year, currentMonth - 1, 8),
          endDate: new Date(year, currentMonth - 1, 9),
          days: 2,
          reason: 'Unplanned personal travel',
          status: 'APPROVED',
          reviewedBy: 'Priya Nair (HR Lead)',
          reviewNote: 'Approved as Unpaid LOP.',
          reviewedAt: new Date(),
        },
        {
          employeeId: meera.id,
          leaveTypeId: el.id,
          startDate: upcoming1,
          endDate: new Date(year, currentMonth - 1, 20),
          days: 3,
          reason: 'Annual family trip',
          status: 'PENDING',
        },
        {
          employeeId: ananya.id,
          leaveTypeId: cl.id,
          startDate: upcoming2,
          endDate: upcoming2,
          days: 0.5,
          isHalfDay: true,
          reason: 'Bank and passport appointment (morning half)',
          status: 'PENDING',
        },
      ],
    });

    // Update LeaveBalance counters to match seeded requests
    await prisma.leaveBalance.update({
      where: { employeeId_leaveTypeId_year: { employeeId: vikram.id, leaveTypeId: cl.id, year } },
      data: { used: 2 },
    });
    await prisma.leaveBalance.update({
      where: { employeeId_leaveTypeId_year: { employeeId: ananya.id, leaveTypeId: sl.id, year } },
      data: { used: 1 },
    });
    await prisma.leaveBalance.update({
      where: { employeeId_leaveTypeId_year: { employeeId: arjun.id, leaveTypeId: lop.id, year } },
      data: { used: 2 },
    });
    await prisma.leaveBalance.update({
      where: { employeeId_leaveTypeId_year: { employeeId: meera.id, leaveTypeId: el.id, year } },
      data: { pending: 3 },
    });
    await prisma.leaveBalance.update({
      where: { employeeId_leaveTypeId_year: { employeeId: ananya.id, leaveTypeId: cl.id, year } },
      data: { pending: 0.5 },
    });
  }

  // 6. Seed Holidays
  const holidayCount = await prisma.holiday.count();
  if (holidayCount === 0) {
    await prisma.holiday.createMany({
      data: [
        { name: 'Republic Day', date: new Date(`${year}-01-26`), type: 'PUBLIC', optional: false },
        { name: 'Holi', date: new Date(`${year}-03-14`), type: 'PUBLIC', optional: false },
        { name: 'Independence Day', date: new Date(`${year}-08-15`), type: 'PUBLIC', optional: false },
        { name: 'Gandhi Jayanti', date: new Date(`${year}-10-02`), type: 'PUBLIC', optional: false },
        { name: 'Diwali', date: new Date(`${year}-10-21`), type: 'PUBLIC', optional: false },
        { name: 'FuelCab Foundation Day', date: new Date(`${year}-11-18`), type: 'COMPANY', optional: false },
        { name: 'Christmas Day', date: new Date(`${year}-12-25`), type: 'PUBLIC', optional: false },
      ],
    });
  }

  // 7. Seed Expense Claims for Accountant Module
  const expenseCount = await prisma.expenseClaim.count();
  if (expenseCount === 0 && createdEmployees.length >= 3) {
    await prisma.expenseClaim.createMany({
      data: [
        {
          employeeId: createdEmployees[0].id,
          title: 'Roorkee–Dehradun Fleet Inspection Fuel',
          category: 'FUEL',
          amount: 2850,
          claimDate: new Date(year, currentMonth - 1, 6),
          status: 'APPROVED',
          notes: 'Approved for inclusion in current month payroll reimbursement.',
        },
        {
          employeeId: createdEmployees[2].id,
          title: 'Biofuel Supplier Onboarding Travel',
          category: 'TRAVEL',
          amount: 4200,
          claimDate: new Date(year, currentMonth - 1, 10),
          status: 'PENDING',
          notes: 'Rail & local cab receipts attached.',
        },
      ],
    });
  }

  console.log('Seed completed successfully for FuelCab HR & Accountant Platform.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
