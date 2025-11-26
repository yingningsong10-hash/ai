import { TaxRate, Transaction } from './types';
import { LayoutDashboard, Receipt, Calculator, MessagesSquare } from 'lucide-react';

export const COMPANY_NAME = '谱阳科技';

export const EXPENSE_CATEGORIES = [
  '办公用品 (Office Supplies)',
  '差旅费 (Travel)',
  '餐饮费 (Meals)',
  '房租水电 (Rent & Utilities)',
  '员工工资 (Salaries)',
  '采购成本 (COGS)',
  '税费 (Taxes)',
  '其他 (Other)',
];

export const INCOME_CATEGORIES = [
  '主营业务收入 (Main Revenue)',
  '服务收入 (Service Revenue)',
  '其他收入 (Other Income)',
];

export const TAX_RATES = [
  { label: '免税 (0%)', value: TaxRate.ZERO },
  { label: '减按 1% (1%)', value: TaxRate.ONE_PERCENT },
  { label: '标准 3% (3%)', value: TaxRate.THREE_PERCENT },
];

export const INVOICE_TYPE_OPTIONS = [
  { label: '普通发票 (Normal Invoice)', value: 'normal' },
  { label: '增值税专用发票 (Special VAT Invoice)', value: 'special' },
  { label: '未开票 (No Invoice)', value: 'none' },
];

export const NAV_ITEMS = [
  { id: 'dashboard', label: '概览', icon: LayoutDashboard },
  { id: 'transactions', label: '账目明细', icon: Receipt },
  { id: 'tax-report', label: '税务申报', icon: Calculator },
  { id: 'advisor', label: 'AI 税务顾问', icon: MessagesSquare },
];

// Shenzhen Small Scale Taxpayer Config
export const SHENZHEN_TAX_CONFIG = {
  // Surcharges based on VAT
  CITY_MAINTENANCE_TAX_RATE: 0.07, // 7% for city districts
  EDUCATION_SURCHARGE_RATE: 0.03,  // 3%
  LOCAL_EDUCATION_SURCHARGE_RATE: 0.02, // 2%
  
  // Stamp Duty (Purchase/Sale Contracts)
  STAMP_DUTY_RATE: 0.0003, // 0.03% (万分之三)

  // Tax Reductions for Small Scale ("Six Taxes Two Fees" - 50% reduction)
  SIX_TAXES_TWO_FEES_REDUCTION: 0.5,

  // Corporate Income Tax (Small Low-Profit Enterprises)
  // Effective rate is approx 5% (25% taxable income * 20% rate) for income <= 3M
  CIT_EFFECTIVE_RATE: 0.05, 
};