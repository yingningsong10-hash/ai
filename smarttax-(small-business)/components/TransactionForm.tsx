import React, { useState, useRef } from 'react';
import { Transaction, TransactionType, InvoiceType } from '../types';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, TAX_RATES, INVOICE_TYPE_OPTIONS } from '../constants';
import { parseTransactionFromText, analyzeReceiptImage } from '../services/geminiService';
import { Camera, Upload, Sparkles, X, Check, Loader2 } from 'lucide-react';

interface TransactionFormProps {
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onClose: () => void;
}

const TransactionForm: React.FC<TransactionFormProps> = ({ onAddTransaction, onClose }) => {
  const [mode, setMode] = useState<'manual' | 'ai_text' | 'ai_image'>('manual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manual Form State
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [taxRate, setTaxRate] = useState(0.01);
  const [invoiceType, setInvoiceType] = useState<InvoiceType>('normal');

  // AI Inputs
  const [aiText, setAiText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddTransaction({
      date,
      amount: parseFloat(amount),
      type,
      category,
      description: description || category,
      taxRate: type === 'income' ? taxRate : undefined,
      invoiceType: type === 'income' ? invoiceType : undefined,
    });
    onClose();
  };

  const handleAiTextAnalyze = async () => {
    if (!aiText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await parseTransactionFromText(aiText);
      // Pre-fill manual form with AI result for verification
      setType(result.type as TransactionType);
      setAmount(result.amount.toString());
      setCategory(result.category);
      setDescription(result.description);
      setDate(result.date);
      setMode('manual'); // Switch to manual for review
    } catch (err) {
      setError("无法解析文本，请重试或手动输入。");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string;
        const result = await analyzeReceiptImage(base64);
        
        setType('expense'); // Receipts are usually expenses
        setAmount(result.amount.toString());
        setDate(result.date || new Date().toISOString().split('T')[0]);
        setDescription(`From ${result.merchant}: ${result.items?.join(', ')}`);
        setCategory('采购成本 (COGS)'); // Default guess
        setMode('manual');
      } catch (err) {
        setError("无法识别票据，请确保图片清晰。");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50">
          <h2 className="text-xl font-bold text-slate-800">记一笔</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex p-2 bg-slate-50 gap-1">
          <button 
            onClick={() => setMode('manual')}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${mode === 'manual' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            手动录入
          </button>
          <button 
            onClick={() => setMode('ai_text')}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-1 ${mode === 'ai_text' ? 'bg-white text-purple-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Sparkles className="w-4 h-4" /> 智能文本
          </button>
          <button 
            onClick={() => setMode('ai_image')}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-1 ${mode === 'ai_image' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Camera className="w-4 h-4" /> 识别票据
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
              <p>AI 正在分析...</p>
            </div>
          ) : (
            <>
              {mode === 'manual' && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex gap-4">
                     <label className="flex-1 cursor-pointer">
                        <input 
                          type="radio" 
                          name="type" 
                          className="peer sr-only" 
                          checked={type === 'expense'} 
                          onChange={() => setType('expense')} 
                        />
                        <div className="text-center py-2 rounded-lg border border-slate-200 peer-checked:bg-red-50 peer-checked:text-red-600 peer-checked:border-red-200 font-medium">
                          支出 Expense
                        </div>
                     </label>
                     <label className="flex-1 cursor-pointer">
                        <input 
                          type="radio" 
                          name="type" 
                          className="peer sr-only" 
                          checked={type === 'income'} 
                          onChange={() => {
                            setType('income');
                            setCategory(INCOME_CATEGORIES[0]);
                          }} 
                        />
                        <div className="text-center py-2 rounded-lg border border-slate-200 peer-checked:bg-emerald-50 peer-checked:text-emerald-600 peer-checked:border-emerald-200 font-medium">
                          收入 Income
                        </div>
                     </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">金额 (Amount)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400">¥</span>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full pl-8 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">日期 (Date)</label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">分类 (Category)</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {(type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {type === 'income' && (
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="block text-xs font-medium text-slate-500 mb-1">发票类型 (Invoice Type)</label>
                           <select
                             value={invoiceType}
                             onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}
                             className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                           >
                             {INVOICE_TYPE_OPTIONS.map(o => (
                               <option key={o.value} value={o.value}>{o.label}</option>
                             ))}
                           </select>
                        </div>
                        <div>
                           <label className="block text-xs font-medium text-slate-500 mb-1">征收率 (Levy Rate)</label>
                           <select
                             value={taxRate}
                             onChange={(e) => setTaxRate(parseFloat(e.target.value))}
                             className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                           >
                             {TAX_RATES.map(r => (
                               <option key={r.value} value={r.value}>{r.label}</option>
                             ))}
                           </select>
                        </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">备注 (Description)</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={2}
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Transaction details..."
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" /> 保存记录
                  </button>
                </form>
              )}

              {mode === 'ai_text' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">自然语言输入</label>
                    <textarea
                      value={aiText}
                      onChange={(e) => setAiText(e.target.value)}
                      rows={5}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-slate-50"
                      placeholder="例如: 今天中午和客户吃饭花了350元，昨天收到李总咨询费5000元，开了普票..."
                    />
                  </div>
                  <button
                    onClick={handleAiTextAnalyze}
                    className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-bold py-3 rounded-lg transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-5 h-5" /> AI 分析并填单
                  </button>
                  {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                </div>
              )}

              {mode === 'ai_image' && (
                <div className="space-y-6 text-center">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 rounded-2xl p-10 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-slate-700">点击上传发票/收据</h3>
                    <p className="text-slate-400 text-sm mt-2">支持 JPG, PNG 格式</p>
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={handleImageUpload}
                    />
                  </div>
                  {error && <p className="text-red-500 text-sm">{error}</p>}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransactionForm;