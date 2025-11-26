import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import TransactionForm from './components/TransactionForm';
import TaxReport from './components/TaxReport';
import AIAdvisor from './components/AIAdvisor';
import Login from './components/Login';
import { Transaction, FinancialSummary, User } from './types';
import { Plus, Menu } from 'lucide-react';

const App: React.FC = () => {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('smarttax_current_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Load transactions specific to the current user
  useEffect(() => {
    if (currentUser) {
        const key = `smarttax_transactions_${currentUser.username}`;
        const saved = localStorage.getItem(key);
        if (saved) {
            setTransactions(JSON.parse(saved));
        } else {
            // New User or empty data, start empty (or optional default data)
            setTransactions([]);
        }
    } else {
        setTransactions([]);
    }
  }, [currentUser]);

  // Save transactions when they change, specific to user
  useEffect(() => {
    if (currentUser) {
        const key = `smarttax_transactions_${currentUser.username}`;
        localStorage.setItem(key, JSON.stringify(transactions));
    }
  }, [transactions, currentUser]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('smarttax_current_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('smarttax_current_user');
    setActiveTab('dashboard'); // Reset tab
  };

  const handleAddTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const tx: Transaction = {
      ...newTx,
      id: Date.now().toString(),
    };
    setTransactions(prev => [tx, ...prev]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const summary: FinancialSummary = useMemo(() => {
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    
    // Simple Tax Estimation (Aggregate)
    const estimatedTax = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => {
        const rate = t.taxRate || 0.01;
        if (t.invoiceType === 'special') {
             return sum + (t.amount / (1 + rate)) * rate;
        }
        return sum; 
      }, 0);

    return {
      totalIncome,
      totalExpense,
      netProfit: totalIncome - totalExpense,
      estimatedTax
    };
  }, [transactions]);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard transactions={transactions} summary={summary} />;
      case 'transactions':
        return <TransactionList transactions={transactions} onDelete={handleDeleteTransaction} />;
      case 'tax-report':
        return <TaxReport transactions={transactions} />;
      case 'advisor':
        return <AIAdvisor />;
      default:
        return <Dashboard transactions={transactions} summary={summary} />;
    }
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden animate-fade-in">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen} 
        user={currentUser}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:hidden z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600">
               <Menu className="w-6 h-6" />
            </button>
            <span className="font-bold text-lg text-slate-800">SmartTax</span>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="p-2 bg-blue-600 text-white rounded-full shadow-lg"
          >
            <Plus className="w-5 h-5" />
          </button>
        </header>

        {/* Desktop Header / Toolbar */}
        <header className="hidden md:flex h-16 bg-white border-b border-slate-200 items-center justify-between px-8">
           <h2 className="text-xl font-bold text-slate-800">
             {activeTab === 'dashboard' && '财务概览'}
             {activeTab === 'transactions' && '账目管理'}
             {activeTab === 'tax-report' && '税务申报'}
             {activeTab === 'advisor' && 'AI 顾问'}
           </h2>
           <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowAddModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 font-medium"
              >
                <Plus className="w-5 h-5" /> 记一笔
              </button>
           </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

      {showAddModal && (
        <TransactionForm 
          onAddTransaction={handleAddTransaction} 
          onClose={() => setShowAddModal(false)} 
        />
      )}
    </div>
  );
};

export default App;