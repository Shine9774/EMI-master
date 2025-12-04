import React, { useMemo, useState } from 'react';
import { InstallmentPlan, PaymentStatus } from '../types';
import { Bell, TrendingUp, AlertCircle, CheckCircle2, Sparkles, X } from 'lucide-react';
import { Button } from './ui/Button';
import { generateFinancialInsight } from '../services/geminiService';

interface DashboardProps {
  plans: InstallmentPlan[];
  onMarkPaid: (planId: string, scheduleId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ plans, onMarkPaid }) => {
  const [insight, setInsight] = useState<string | null>(null);
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);

  // Calculate totals
  const totalMonthlyLiability = useMemo(() => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    let total = 0;
    plans.forEach(plan => {
      plan.schedule.forEach(p => {
        const d = new Date(p.dueDate);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear && p.status !== PaymentStatus.PAID) {
          total += p.amount;
        }
      });
    });
    return total;
  }, [plans]);

  const upcomingPayments = useMemo(() => {
    const allPayments: { planTitle: string; planId: string; payment: any }[] = [];
    const today = new Date();
    
    plans.forEach(plan => {
      plan.schedule.forEach(p => {
        const d = new Date(p.dueDate);
        // Show pending payments and overdue payments
        if (p.status !== PaymentStatus.PAID) {
             allPayments.push({ planTitle: plan.title, planId: plan.id, payment: p });
        }
      });
    });

    // Sort by date ascending
    return allPayments.sort((a, b) => new Date(a.payment.dueDate).getTime() - new Date(b.payment.dueDate).getTime()).slice(0, 5);
  }, [plans]);

  const handleGetInsight = async () => {
    setIsLoadingInsight(true);
    const text = await generateFinancialInsight(plans);
    setInsight(text);
    setIsLoadingInsight(false);
  };

  return (
    <div className="space-y-6 pb-24 animate-fade-in">
      {/* Header */}
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Hello, User</h1>
          <p className="text-slate-500 text-sm">Here's your financial overview</p>
        </div>
        <div className="bg-slate-100 p-2 rounded-full relative">
          <Bell size={20} className="text-slate-600" />
          {upcomingPayments.length > 0 && (
            <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
          )}
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-indigo-600 p-4 rounded-2xl text-white shadow-indigo-200 shadow-lg">
          <div className="flex items-center space-x-2 mb-2 opacity-90">
            <TrendingUp size={18} />
            <span className="text-sm font-medium">Monthly Due</span>
          </div>
          <div className="text-2xl font-bold">${totalMonthlyLiability.toLocaleString()}</div>
          <div className="text-indigo-200 text-xs mt-1">Due this month</div>
        </div>
        
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center space-x-2 mb-2 text-slate-500">
            <CheckCircle2 size={18} className="text-emerald-500" />
            <span className="text-sm font-medium">Active Plans</span>
          </div>
          <div className="text-2xl font-bold text-slate-900">{plans.length}</div>
          <div className="text-slate-400 text-xs mt-1">Running installments</div>
        </div>
      </div>

      {/* AI Insight */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-indigo-100 rounded-2xl p-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
            <Sparkles size={64} className="text-indigo-500"/>
        </div>
        <div className="relative z-10">
          <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
            <Sparkles size={16} className="text-indigo-600" /> 
            Smart Advisor
          </h3>
          
          {!insight && !isLoadingInsight && (
            <div className="mt-2">
              <p className="text-sm text-indigo-800 mb-3">Get personalized insights about your spending and installment habits.</p>
              <Button size="sm" variant="primary" onClick={handleGetInsight} className="bg-indigo-600">
                Analyze Finances
              </Button>
            </div>
          )}

          {isLoadingInsight && (
            <div className="mt-4 flex items-center space-x-2 text-indigo-600 text-sm">
              <div className="animate-spin h-4 w-4 border-2 border-indigo-600 border-t-transparent rounded-full"></div>
              <span>Analyzing your data...</span>
            </div>
          )}

          {insight && (
            <div className="mt-2 animate-fade-in">
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{insight}</p>
              <button 
                onClick={() => setInsight(null)}
                className="absolute top-0 right-0 p-2 text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Payments */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Upcoming Payments</h2>
        {upcomingPayments.length === 0 ? (
          <div className="text-center py-8 bg-white rounded-2xl border border-dashed border-slate-200">
            <p className="text-slate-400">No upcoming payments found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingPayments.map((item, idx) => {
               const isOverdue = new Date(item.payment.dueDate) < new Date() && item.payment.status !== PaymentStatus.PAID;
               const dateStr = new Date(item.payment.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

               return (
                <div key={`${item.planId}-${item.payment.id}`} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isOverdue ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'}`}>
                      {isOverdue ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900">{item.planTitle}</h4>
                      <p className={`text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-500'}`}>
                        Due: {dateStr}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-bold text-slate-900">${item.payment.amount.toLocaleString()}</span>
                    <button 
                      onClick={() => onMarkPaid(item.planId, item.payment.id)}
                      className="text-xs bg-emerald-50 text-emerald-600 px-2 py-1 rounded-md hover:bg-emerald-100 transition-colors"
                    >
                      Mark Paid
                    </button>
                  </div>
                </div>
               );
            })}
          </div>
        )}
      </div>
    </div>
  );
};