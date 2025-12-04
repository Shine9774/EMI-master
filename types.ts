export enum InstallmentType {
  EMI = 'EMI',
  FUNDS = 'Funds',
  OTHERS = 'Others',
}

export enum PaymentStatus {
  PENDING = 'Pending',
  PAID = 'Paid',
  OVERDUE = 'Overdue',
}

export interface PaymentSchedule {
  id: string;
  dueDate: string; // ISO Date string
  amount: number;
  status: PaymentStatus;
  paidDate?: string;
}

export interface InstallmentPlan {
  id: string;
  title: string;
  type: InstallmentType;
  party: string; // The bank or person
  items: string; // Description of items bought
  remarks?: string;
  
  // Financials
  principalAmount?: number; // Base amount (e.g. 48000)
  additionalCharges?: number; // Brokerage/Fees (e.g. 2000)
  totalAmount: number; // Total to pay (e.g. 50000)
  downPayment: number;
  
  startDate: string;
  endDate: string;
  schedule: PaymentSchedule[];
  createdAt: number;
}

export type TabView = 'dashboard' | 'add' | 'list' | 'reports';