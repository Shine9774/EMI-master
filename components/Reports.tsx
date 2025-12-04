import React, { useMemo } from 'react';
import { InstallmentPlan, PaymentStatus } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface ReportsProps {
  plans: InstallmentPlan[];
}

export const Reports: React.FC<ReportsProps> = ({ plans }) => {
  const typeData = useMemo(() => {
    const data: Record<string, number> = {};
    plans.forEach(p => {
        data[p.type] = (data[p.type] || 0) + p.totalAmount;
    });
    return Object.keys(data).map(key => ({ name: key, value: data[key] }));
  }, [plans]);

  const monthlyData = useMemo(() => {
    // Project payments for next 6 months
    const months: Record<string, number> = {};
    const today = new Date();
    
    // Initialize next 6 months
    for(let i=0; i<6; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
        const key = d.toLocaleDateString('en-US', { month: 'short' });
        months[key] = 0;
    }

    plans.forEach(plan => {
        plan.schedule.forEach(p => {
            const d = new Date(p.dueDate);
            const key = d.toLocaleDateString('en-US', { month: 'short' });
            // Only count if it's within our next 6 months window and not paid
            if (months.hasOwnProperty(key) && p.status !== PaymentStatus.PAID) {
                months[key] += p.amount;
            }
        });
    });

    return Object.keys(months).map(key => ({ name: key, amount: months[key] }));
  }, [plans]);

  const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="pb-24 space-y-8 animate-fade-in">
      <h2 className="text-xl font-bold text-slate-900">Expense Reports</h2>

      {plans.length === 0 ? (
          <div className="text-center text-slate-500 py-10">Add plans to see analysis</div>
      ) : (
        <>
            {/* Monthly Projection */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                <h3 className="font-semibold text-slate-800 mb-4 text-sm">Projected Monthly Outflow (Next 6 Mo)</h3>
                <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyData}>
                            <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                            <Tooltip 
                                cursor={{fill: '#F1F5F9'}} 
                                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                            />
                            <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Allocation by Type */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                <h3 className="font-semibold text-slate-800 mb-4 text-sm">Total Debt by Type</h3>
                <div className="h-64 w-full flex justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={typeData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {typeData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36} iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </>
      )}
    </div>
  );
};