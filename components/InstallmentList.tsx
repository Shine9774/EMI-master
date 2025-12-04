import React from 'react';
import { InstallmentPlan, PaymentStatus } from '../types';
import { ChevronRight, CheckCircle, Clock } from 'lucide-react';

interface InstallmentListProps {
  plans: InstallmentPlan[];
  onSelectPlan: (plan: InstallmentPlan) => void;
}

export const InstallmentList: React.FC<InstallmentListProps> = ({ plans, onSelectPlan }) => {
  return (
    <div className="pb-24 animate-fade-in">
      <h2 className="text-xl font-bold mb-4 text-slate-900">My Plans</h2>
      
      {plans.length === 0 ? (
        <div className="text-center mt-20 p-8">
            <div className="inline-block p-4 bg-slate-100 rounded-full mb-4">
                <Clock size={32} className="text-slate-400" />
            </div>
            <p className="text-slate-500">No installment plans found.</p>
            <p className="text-slate-400 text-sm mt-2">Tap "Add New" to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
            {plans.map(plan => {
                const paidCount = plan.schedule.filter(s => s.status === PaymentStatus.PAID).length;
                const totalCount = plan.schedule.length;
                const progress = (paidCount / totalCount) * 100;

                return (
                    <div 
                        key={plan.id}
                        onClick={() => onSelectPlan(plan)}
                        className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm active:scale-95 transition-transform cursor-pointer"
                    >
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <h3 className="font-semibold text-slate-900">{plan.title}</h3>
                                <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                    {plan.type}
                                </span>
                            </div>
                            <ChevronRight size={20} className="text-slate-300" />
                        </div>
                        
                        <div className="flex justify-between items-center text-sm text-slate-600 mb-3">
                             <span>${plan.totalAmount.toLocaleString()}</span>
                             <span>{paidCount}/{totalCount} Paid</span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-100 rounded-full h-2">
                            <div 
                                className={`h-2 rounded-full transition-all duration-500 ${progress === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`} 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>
                );
            })}
        </div>
      )}
    </div>
  );
};