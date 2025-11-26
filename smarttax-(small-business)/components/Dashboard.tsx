import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Transaction, FinancialSummary } from '../types';
import { TrendingUp, TrendingDown, Wallet, AlertCircle } from 'lucide-react';

interface DashboardProps {
  transactions: Transaction[];
  summary: FinancialSummary;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Dashboard: React.FC<DashboardProps> = ({ transactions, summary }) => {

  const monthlyData = useMemo(() => {
    const data: Record<string, { name: string; income: number; expense: number }> = {};
    
    transactions.forEach(t => {
      const month = t.date.substring(0, 7); // YYYY-MM
      if (!data[month]) {
        data[month] = { name: month, income: 0, expense: 0 };
      }
      if (t.type === 'income') {
        data[month].income += t.amount;
      } else {
        data[month].expense += t.amount;
      }
    });

    return Object.values(data).sort((a, b) => a.name.localeCompare(b.name)).slice(-6);
  }, [transactions]);

  const expenseByCategory = useMemo(() => {
    const data: Record<string, number> = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      data[t.category] = (data[t.category] || 0) + t.amount;
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  // Small scale taxpayer threshold warning (Quarterly 300k RMB approx)
  const quarterIncome = useMemo(() => {
      // Very simplified current quarter calc
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
      
      return transactions
        .filter(t => {
            const d = new Date(t.date);
            return t.type === 'income' && 
                   d.getFullYear() === currentYear && 
                   d.getMonth() >= quarterStartMonth;
        })
        .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);
  
  const threshold = 300000;
  const progress = Math.min((quarterIncome / threshold) * 100, 100);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="总收入 (Total Income)" 
          amount={summary.totalIncome} 
          icon={TrendingUp} 
          color="text-emerald-500" 
          bgColor="bg-emerald-50"
        />
        <StatCard 
          title="总支出 (Total Expense)" 
          amount={summary.totalExpense} 
          icon={TrendingDown} 
          color="text-red-500" 
          bgColor="bg-red-50"
        />
        <StatCard 
          title="净利润 (Net Profit)" 
          amount={summary.netProfit} 
          icon={Wallet} 
          color="text-blue-500" 
          bgColor="bg-blue-50"
        />
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <p className="text-sm font-medium text-slate-500">预估增值税 (Est. VAT)</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">
                    ¥{summary.estimatedTax.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </h3>
                </div>
                <div className={`p-3 rounded-lg bg-orange-50 text-orange-500`}>
                    <AlertCircle className="w-6 h-6" />
                </div>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2">
                <div 
                    className={`h-2 rounded-full ${quarterIncome > threshold ? 'bg-red-500' : 'bg-emerald-500'}`} 
                    style={{ width: `${progress}%` }}
                ></div>
            </div>
            <p className="text-xs text-slate-400 mt-2">
                本季营收: ¥{quarterIncome.toLocaleString()} / 免税额度: 30万
            </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expense Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">收支趋势 (Trend)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Bar dataKey="income" name="收入" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="expense" name="支出" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">支出构成 (Expenses)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {expenseByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" layout="vertical" verticalAlign="middle" align="right" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{
  title: string;
  amount: number;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}> = ({ title, amount, icon: Icon, color, bgColor }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="text-2xl font-bold text-slate-800 mt-1">
          ¥{amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
        </h3>
      </div>
      <div className={`p-3 rounded-lg ${bgColor} ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  </div>
);

export default Dashboard;
