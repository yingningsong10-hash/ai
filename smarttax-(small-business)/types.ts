export type TransactionType = 'income' | 'expense';
export type InvoiceType = 'special' | 'normal' | 'none';

export enum TaxRate {
  ZERO = 0,
  ONE_PERCENT = 0.01,
  THREE_PERCENT = 0.03,
}

export interface User {
  username: string;
  password?: string; // In a real app, never store plain passwords on client
  createdAt: number;
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  taxRate?: number; // Only relevant for income
  invoiceType?: InvoiceType; // Only relevant for income
  receiptUrl?: string; // For attached images
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  estimatedTax: number;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}