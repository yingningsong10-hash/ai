import React, { useState, useMemo } from 'react';
import { Transaction } from '../types';
import { SHENZHEN_TAX_CONFIG } from '../constants';
import { Calculator, Info, CheckCircle2, Building2, User, Stamp, Coins, TrendingUp, FileText, AlertTriangle } from 'lucide-react';

interface TaxReportProps {
  transactions: Transaction[];
}

type TabType = 'vat_surcharges' | 'special_invoice' | 'cit' | 'stamp' | 'pit';

const TaxReport: React.FC<TaxReportProps> = ({ transactions }) => {
  const [activeTab, setActiveTab] = useState<TabType>('vat_surcharges');

  // --- Calculations ---
  const currentYear = new Date().getFullYear();
  
  // 1. VAT & Surcharges Data (Quarterly)
  const quarterData = useMemo(() => {
    const quarters = [1, 2, 3, 4];
    return quarters.map(q => {
      const startMonth = (q - 1) * 3;
      const endMonth = startMonth + 2;
      
      const quarterTrans = transactions.filter(t => {
        const d = new Date(t.date);
        return t.type === 'income' && 
               d.getFullYear() === currentYear && 
               d.getMonth() >= startMonth && 
               d.getMonth() <= endMonth;
      });

      // Split sales by invoice type
      // Special Invoice Sales (ALWAYS Taxable)
      const specialTrans = quarterTrans.filter(t => t.invoiceType === 'special');
      const specialSales = specialTrans.reduce((sum, t) => sum + t.amount, 0);
      let specialVAT = 0;
      specialTrans.forEach(t => {
        const rate = t.taxRate || 0.01;
        const taxBase = t.amount / (1 + rate);
        specialVAT += taxBase * rate;
      });

      // Normal Invoice Sales (Exempt if total sales <= 300k)
      const normalTrans = quarterTrans.filter(t => t.invoiceType !== 'special');
      const normalSales = normalTrans.reduce((sum, t) => sum + t.amount, 0);
      let normalVAT = 0;
      normalTrans.forEach(t => {
          const rate = t.taxRate || 0.01;
          const taxBase = t.amount / (1 + rate);
          normalVAT += taxBase * rate;
      });

      const totalSales = specialSales + normalSales;

      // Exemption Logic: Quarterly Sales <= 300k
      const isExempt = totalSales <= 300000;
      
      // Final VAT Payable
      // Special invoices are always taxed. Normal invoices only taxed if > 300k.
      const finalVAT = specialVAT + (isExempt ? 0 : normalVAT);

      // Surcharges (City 7%, Edu 3%, Local Edu 2%)
      // Apply 50% reduction ("Six Taxes Two Fees" policy for small scale)
      const reduction = SHENZHEN_TAX_CONFIG.SIX_TAXES_TWO_FEES_REDUCTION; // 0.5
      
      const cityTax = finalVAT * SHENZHEN_TAX_CONFIG.CITY_MAINTENANCE_TAX_RATE * reduction;
      const eduTax = finalVAT * SHENZHEN_TAX_CONFIG.EDUCATION_SURCHARGE_RATE * reduction;
      const localEduTax = finalVAT * SHENZHEN_TAX_CONFIG.LOCAL_EDUCATION_SURCHARGE_RATE * reduction;

      return {
        quarter: q,
        totalSales,
        specialSales,
        normalSales,
        finalVAT,
        specialVAT,
        cityTax,
        eduTax,
        localEduTax,
        totalSurcharges: cityTax + eduTax + localEduTax,
        isExempt,
        specialTransCount: specialTrans.length
      };
    });
  }, [transactions, currentYear]);

  // 2. CIT Data (Annual Estimate)
  const citData = useMemo(() => {
    const totalIncome = transactions.filter(t => t.type === 'income' && new Date(t.date).getFullYear() === currentYear)
                                    .reduce((sum, t) => sum + t.amount / (1 + (t.taxRate || 0.01)), 0); // Exclude VAT
    const totalExpense = transactions.filter(t => t.type === 'expense' && new Date(t.date).getFullYear() === currentYear)
                                     .reduce((sum, t) => sum + t.amount, 0);
    
    const profit = Math.max(0, totalIncome - totalExpense);
    // Simplified Small Low-Profit Enterprise Rate (~5% effective)
    const estimatedTax = profit * SHENZHEN_TAX_CONFIG.CIT_EFFECTIVE_RATE;

    return { totalIncome, totalExpense, profit, estimatedTax };
  }, [transactions, currentYear]);

  // 3. Stamp Duty Data
  const stampData = useMemo(() => {
    const salesVolume = transactions.filter(t => t.type === 'income' && new Date(t.date).getFullYear() === currentYear)
                                    .reduce((sum, t) => sum + t.amount, 0);
    
    const purchaseVolume = transactions.filter(t => 
        t.type === 'expense' && 
        t.category.includes('采购') && 
        new Date(t.date).getFullYear() === currentYear
    ).reduce((sum, t) => sum + t.amount, 0);

    const reduction = SHENZHEN_TAX_CONFIG.SIX_TAXES_TWO_FEES_REDUCTION;
    const salesStamp = salesVolume * SHENZHEN_TAX_CONFIG.STAMP_DUTY_RATE * reduction;
    const purchaseStamp = purchaseVolume * SHENZHEN_TAX_CONFIG.STAMP_DUTY_RATE * reduction;

    return { salesVolume, purchaseVolume, totalStamp: salesStamp + purchaseStamp };
  }, [transactions, currentYear]);


  // --- Sub Components ---

  const VATModule = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-800">
        <h4 className="font-bold flex items-center gap-2"><Info className="w-4 h-4"/> 政策提示 (Policy)</h4>
        <ul className="list-disc list-inside mt-2 space-y-1 opacity-90">
          <li>小规模纳税人季度销售额未超过 30 万元，<strong className="text-blue-900">普通发票</strong>免征增值税。</li>
          <li><strong className="text-blue-900">增值税专用发票</strong>不享受免税政策，必须全额缴纳增值税。</li>
          <li>城建税及附加享受“六税两费”减半征收优惠。</li>
        </ul>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {quarterData.map((data) => (
          <div key={data.quarter} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
             <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-700">第 {data.quarter} 季度</h3>
                {data.isExempt ? (
                   data.specialSales > 0 ? (
                    <span className="bg-amber-100 text-amber-700 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1">
                         <AlertTriangle className="w-3 h-3" /> 专票需缴税
                    </span>
                   ) : (
                    <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> 普票免征
                    </span>
                   )
                ) : (
                  <span className="bg-slate-200 text-slate-700 text-xs px-2 py-1 rounded-full font-medium">
                    全额应税
                  </span>
                )}
             </div>
             <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                   <span className="text-slate-500 text-sm">季度总销售额 (含税)</span>
                   <span className="font-bold text-lg text-slate-800">¥{data.totalSales.toLocaleString()}</span>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-6 relative">
                   <div 
                     className={`h-full absolute top-0 left-0 ${data.totalSales > 300000 ? 'bg-amber-400' : 'bg-emerald-400'}`} 
                     style={{ width: `${Math.min((data.totalSales / 300000) * 100, 100)}%` }}
                   ></div>
                   {/* Special Invoice Portion Indicator (Visual approximation) */}
                   <div 
                     className="h-full absolute top-0 left-0 bg-purple-400 opacity-70"
                     style={{ width: `${Math.min((data.specialSales / 300000) * 100, 100)}%` }}
                   ></div>
                </div>

                <div className="space-y-2 text-sm border-t border-slate-100 pt-4">
                   <div className="flex justify-between text-slate-500 text-xs">
                        <span>其中：专票销售额</span>
                        <span>¥{data.specialSales.toLocaleString()}</span>
                   </div>
                   <div className="flex justify-between text-slate-500 text-xs mb-2">
                        <span>其中：普票/未开票</span>
                        <span>¥{data.normalSales.toLocaleString()}</span>
                   </div>

                   <div className="flex justify-between font-medium">
                     <span className="text-slate-700">应缴增值税 (VAT)</span>
                     <span className="text-slate-900">¥{data.finalVAT.toFixed(2)}</span>
                   </div>
                   <div className="flex justify-between">
                     <span className="text-slate-500">附加税费合计 (Reduced 50%)</span>
                     <span className="font-medium">¥{data.totalSurcharges.toFixed(2)}</span>
                   </div>
                </div>
                
                <div className="pt-4 mt-4 border-t border-slate-100 flex justify-between items-center">
                   <span className="font-bold text-slate-700">本季应缴总额</span>
                   <span className="text-xl font-bold text-blue-600">
                      ¥{(data.finalVAT + data.totalSurcharges).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                   </span>
                </div>
             </div>
          </div>
        ))}
      </div>
    </div>
  );

  const SpecialInvoiceModule = () => {
    // Flatten all special invoices for the year
    const specialInvoices = transactions.filter(t => 
        t.type === 'income' && 
        t.invoiceType === 'special' && 
        new Date(t.date).getFullYear() === currentYear
    ).sort((a,b) => b.date.localeCompare(a.date));

    const totalSpecialSales = specialInvoices.reduce((sum, t) => sum + t.amount, 0);
    const totalSpecialTax = specialInvoices.reduce((sum, t) => sum + (t.amount / (1 + (t.taxRate || 0.01)) * (t.taxRate || 0.01)), 0);

    return (
        <div className="space-y-6 animate-fade-in">
             <div className="bg-purple-50 border border-purple-100 rounded-lg p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                    <h3 className="text-lg font-bold text-purple-900 flex items-center gap-2">
                        <FileText className="w-5 h-5"/> 增值税专用发票管理
                    </h3>
                    <p className="text-purple-700 text-sm mt-1 max-w-xl">
                        注意：小规模纳税人开具的增值税专用发票，无论季度销售额是否超过 30 万元，均需缴纳增值税。
                        下方列表显示了本年度所有已开具的专票。
                    </p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm min-w-[200px] text-center">
                    <p className="text-slate-500 text-xs">因开专票产生的增值税</p>
                    <p className="text-2xl font-bold text-purple-600 mt-1">¥{totalSpecialTax.toFixed(2)}</p>
                    <p className="text-slate-400 text-xs mt-1">涉及金额: ¥{totalSpecialSales.toLocaleString()}</p>
                </div>
             </div>

             <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 font-bold text-slate-700">专票开具记录 (本年度)</div>
                {specialInvoices.length > 0 ? (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                            <tr>
                                <th className="px-6 py-3 font-medium">日期</th>
                                <th className="px-6 py-3 font-medium">客户/描述</th>
                                <th className="px-6 py-3 font-medium">分类</th>
                                <th className="px-6 py-3 font-medium text-right">含税金额</th>
                                <th className="px-6 py-3 font-medium text-right">预计税额</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {specialInvoices.map(t => {
                                const rate = t.taxRate || 0.01;
                                const tax = (t.amount / (1 + rate)) * rate;
                                return (
                                    <tr key={t.id} className="hover:bg-purple-50/30">
                                        <td className="px-6 py-3 text-slate-600">{t.date}</td>
                                        <td className="px-6 py-3 text-slate-800">{t.description}</td>
                                        <td className="px-6 py-3 text-slate-500">{t.category}</td>
                                        <td className="px-6 py-3 text-right font-medium">¥{t.amount.toLocaleString()}</td>
                                        <td className="px-6 py-3 text-right text-purple-600">¥{tax.toFixed(2)}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                ) : (
                    <div className="p-12 text-center text-slate-400">
                        本年度暂无增值税专用发票记录
                    </div>
                )}
             </div>
        </div>
    )
  }

  const CITModule = () => (
    <div className="animate-fade-in space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">企业所得税 (Corporate Income Tax)</h3>
            <p className="text-slate-500 text-sm">适用小型微利企业优惠政策</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
           <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-slate-500 text-sm mb-1">年度应纳税所得额</p>
              <h4 className="text-xl font-bold text-slate-800">¥{citData.profit.toLocaleString()}</h4>
              <p className="text-xs text-slate-400 mt-1">= 收入 - 支出</p>
           </div>
           <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-slate-500 text-sm mb-1">实际适用税率</p>
              <h4 className="text-xl font-bold text-indigo-600">5%</h4>
              <p className="text-xs text-slate-400 mt-1">减按 25% 计入应纳税所得额，按 20% 税率缴纳</p>
           </div>
           <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-lg">
              <p className="text-indigo-600 text-sm mb-1">预计应纳税额</p>
              <h4 className="text-2xl font-bold text-indigo-700">¥{citData.estimatedTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h4>
           </div>
        </div>
      </div>
    </div>
  );

  const StampModule = () => (
    <div className="animate-fade-in bg-white rounded-xl shadow-sm border border-slate-200 p-6">
       <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-full bg-rose-100 text-rose-600">
            <Stamp className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">印花税 (Stamp Duty)</h3>
            <p className="text-slate-500 text-sm">购销合同按万分之三贴花，小规模纳税人减半</p>
          </div>
        </div>

        <div className="space-y-4">
           <div className="flex justify-between items-center p-4 bg-slate-50 rounded-lg">
              <div>
                 <p className="font-medium text-slate-700">销售合同 (Sales Contracts)</p>
                 <p className="text-xs text-slate-400">基于年度总收入预估</p>
              </div>
              <div className="text-right">
                 <p className="text-sm text-slate-500">金额: ¥{stampData.salesVolume.toLocaleString()}</p>
                 <p className="font-bold text-slate-800">税额: ¥{(stampData.salesVolume * 0.0003 * 0.5).toFixed(2)}</p>
              </div>
           </div>

           <div className="flex justify-between items-center p-4 bg-slate-50 rounded-lg">
              <div>
                 <p className="font-medium text-slate-700">采购合同 (Purchase Contracts)</p>
                 <p className="text-xs text-slate-400">基于采购类支出预估</p>
              </div>
              <div className="text-right">
                 <p className="text-sm text-slate-500">金额: ¥{stampData.purchaseVolume.toLocaleString()}</p>
                 <p className="font-bold text-slate-800">税额: ¥{(stampData.purchaseVolume * 0.0003 * 0.5).toFixed(2)}</p>
              </div>
           </div>
        </div>
    </div>
  );

  const PITModule = () => {
    const [salary, setSalary] = useState('');
    const [insurance, setInsurance] = useState('0'); // Social insurance deduction
    const [deduction, setDeduction] = useState('5000'); // Standard deduction

    const calculatePIT = () => {
      const s = parseFloat(salary) || 0;
      const i = parseFloat(insurance) || 0;
      const d = parseFloat(deduction) || 5000;
      
      const taxable = Math.max(0, s - i - d);
      let rate = 0.03;
      let quickDeduction = 0;

      // Simple Monthly Tax Table (2019 onwards)
      if (taxable > 80000) { rate = 0.45; quickDeduction = 15160; }
      else if (taxable > 55000) { rate = 0.35; quickDeduction = 7160; }
      else if (taxable > 35000) { rate = 0.30; quickDeduction = 4410; }
      else if (taxable > 25000) { rate = 0.25; quickDeduction = 2660; }
      else if (taxable > 12000) { rate = 0.20; quickDeduction = 1410; }
      else if (taxable > 3000) { rate = 0.10; quickDeduction = 210; }
      
      return Math.max(0, taxable * rate - quickDeduction);
    };

    const tax = calculatePIT();

    return (
      <div className="animate-fade-in bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-full bg-emerald-100 text-emerald-600">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">个人所得税计算器 (PIT Calculator)</h3>
            <p className="text-slate-500 text-sm">工资薪金所得预扣预缴（深圳标准）</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="space-y-4">
              <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">月工资收入 (Monthly Salary)</label>
                 <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400">¥</span>
                    <input 
                      type="number" 
                      value={salary} 
                      onChange={e => setSalary(e.target.value)}
                      className="w-full pl-8 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                      placeholder="0.00"
                    />
                 </div>
              </div>
              <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">社保公积金扣除 (Social Insurance)</label>
                 <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400">¥</span>
                    <input 
                      type="number" 
                      value={insurance} 
                      onChange={e => setInsurance(e.target.value)}
                      className="w-full pl-8 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                    />
                 </div>
              </div>
           </div>

           <div className="bg-emerald-50 rounded-xl p-6 flex flex-col justify-center items-center text-center">
              <p className="text-emerald-800 font-medium mb-2">预计本月应缴个税</p>
              <h2 className="text-4xl font-bold text-emerald-600 mb-2">¥{tax.toFixed(2)}</h2>
              <p className="text-sm text-emerald-700 opacity-80">
                 实发工资: ¥{(parseFloat(salary || '0') - parseFloat(insurance || '0') - tax).toFixed(2)}
              </p>
           </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
         <h2 className="text-2xl font-bold text-slate-800">税务申报模块 (Tax Modules)</h2>
         <div className="flex bg-white p-1 rounded-lg shadow-sm border border-slate-200 overflow-x-auto no-scrollbar">
            <button 
              onClick={() => setActiveTab('vat_surcharges')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'vat_surcharges' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <Coins className="w-4 h-4" /> 增值税及附加
            </button>
            <button 
              onClick={() => setActiveTab('special_invoice')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'special_invoice' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <FileText className="w-4 h-4" /> 增值税专票
            </button>
            <button 
              onClick={() => setActiveTab('cit')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'cit' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <Building2 className="w-4 h-4" /> 企业所得税
            </button>
            <button 
              onClick={() => setActiveTab('stamp')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'stamp' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <Stamp className="w-4 h-4" /> 印花税
            </button>
            <button 
              onClick={() => setActiveTab('pit')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'pit' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <User className="w-4 h-4" /> 个人所得税
            </button>
         </div>
      </div>

      <div className="min-h-[400px]">
        {activeTab === 'vat_surcharges' && <VATModule />}
        {activeTab === 'special_invoice' && <SpecialInvoiceModule />}
        {activeTab === 'cit' && <CITModule />}
        {activeTab === 'stamp' && <StampModule />}
        {activeTab === 'pit' && <PITModule />}
      </div>
    </div>
  );
};

export default TaxReport;