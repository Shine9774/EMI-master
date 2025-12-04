import React, { useState, useEffect } from 'react';
import { TabView, InstallmentPlan, PaymentStatus } from './types';
import { getStoredPlans, saveStoredPlans } from './services/storageService';
import { Dashboard } from './components/Dashboard';
import { AddInstallment } from './components/AddInstallment';
import { InstallmentList } from './components/InstallmentList';
import { Reports } from './components/Reports';
import { BottomNav } from './components/BottomNav';
import { ArrowLeft, Trash2, Edit2 } from 'lucide-react';

const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<TabView>('dashboard');
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<InstallmentPlan | null>(null);
  const [editingPlan, setEditingPlan] = useState<InstallmentPlan | null>(null);

  // Load initial data
  useEffect(() => {
    const data = getStoredPlans();
    setPlans(data);
  }, []);

  // Save on change
  useEffect(() => {
    saveStoredPlans(plans);
  }, [plans]);

  const handleSavePlan = (plan: InstallmentPlan) => {
    if (editingPlan) {
        // Update existing
        setPlans(prev => prev.map(p => p.id === plan.id ? plan : p));
        setEditingPlan(null);
        setSelectedPlan(plan); // Update view to show new details
    } else {
        // Create new
        setPlans(prev => [...prev, plan]);
    }
    setCurrentTab('list');
  };

  const handleEditPlan = (plan: InstallmentPlan) => {
      setEditingPlan(plan);
      setSelectedPlan(null); // Clear detailed view
      setCurrentTab('add');
  };

  const handleCancelEdit = () => {
      setEditingPlan(null);
      setCurrentTab('dashboard');
  }

  const handleDeletePlan = (id: string) => {
    if(window.confirm('Are you sure you want to delete this plan?')) {
        setPlans(prev => prev.filter(p => p.id !== id));
        setSelectedPlan(null);
    }
  };

  const handleMarkPaid = (planId: string, scheduleId: string) => {
    setPlans(prev => prev.map(plan => {
      if (plan.id !== planId) return plan;
      
      const updatedSchedule = plan.schedule.map(s => {
        if (s.id === scheduleId) {
          return {
            ...s,
            status: PaymentStatus.PAID,
            paidDate: new Date().toISOString()
          };
        }
        return s;
      });
      
      return { ...plan, schedule: updatedSchedule };
    }));
  };

  const renderContent = () => {
    // If details view
    if (selectedPlan) {
        const principal = selectedPlan.principalAmount || selectedPlan.totalAmount;
        const extra = selectedPlan.additionalCharges || 0;

        return (
            <div className="pb-24 animate-slide-left">
                <div className="flex items-center justify-between mb-6">
                    <button onClick={() => setSelectedPlan(null)} className="p-2 hover:bg-slate-200 rounded-full">
                        <ArrowLeft size={24} className="text-slate-700" />
                    </button>
                    <div className="flex gap-2">
                        <button onClick={() => handleEditPlan(selectedPlan)} className="p-2 hover:bg-indigo-50 rounded-full">
                            <Edit2 size={20} className="text-indigo-600" />
                        </button>
                        <button onClick={() => handleDeletePlan(selectedPlan.id)} className="p-2 hover:bg-red-50 rounded-full">
                            <Trash2 size={20} className="text-red-600" />
                        </button>
                    </div>
                </div>
                
                <h2 className="text-2xl font-bold text-slate-900 mb-1">{selectedPlan.title}</h2>
                <div className="text-slate-500 mb-4">{selectedPlan.party} &bull; {selectedPlan.type}</div>

                <div className="bg-slate-900 text-white p-6 rounded-2xl mb-6 shadow-xl">
                    <div className="flex justify-between items-start">
                        <div>
                            <div className="text-slate-400 text-sm mb-1">Outstanding Balance</div>
                            <div className="text-3xl font-bold">
                                ${selectedPlan.schedule.filter(s => s.status !== PaymentStatus.PAID).reduce((a, b) => a + b.amount, 0).toLocaleString()}
                            </div>
                        </div>
                        {extra > 0 && (
                            <div className="bg-slate-800 px-2 py-1 rounded text-xs text-orange-300">
                                +${extra.toLocaleString()} Charges
                            </div>
                        )}
                    </div>

                    <div className="mt-6 flex justify-between text-sm border-t border-slate-700 pt-4">
                        <div>
                            <span className="block text-slate-400 text-xs">Principal</span>
                            <span className="font-medium">${principal.toLocaleString()}</span>
                        </div>
                        <div className="text-center">
                            <span className="block text-slate-400 text-xs">Total Pay</span>
                            <span className="font-medium">${selectedPlan.totalAmount.toLocaleString()}</span>
                        </div>
                        <div className="text-right">
                            <span className="block text-slate-400 text-xs">Down Pay</span>
                            <span className="font-medium">${selectedPlan.downPayment.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                <h3 className="font-bold text-lg mb-3">Schedule</h3>
                <div className="space-y-3">
                    {selectedPlan.schedule.map((item, idx) => (
                        <div key={item.id} className={`flex justify-between items-center p-3 rounded-lg border ${item.status === PaymentStatus.PAID ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200 shadow-sm'}`}>
                            <div className="flex items-center gap-3">
                                <span className="text-slate-400 font-mono text-sm w-6">#{idx+1}</span>
                                <div>
                                    <div className="text-sm font-medium text-slate-900">{new Date(item.dueDate).toLocaleDateString()}</div>
                                    <div className={`text-xs ${item.status === PaymentStatus.PAID ? 'text-green-600' : 'text-slate-500'}`}>{item.status}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="font-bold">${item.amount.toLocaleString()}</span>
                                {item.status !== PaymentStatus.PAID && (
                                    <button 
                                        onClick={() => handleMarkPaid(selectedPlan.id, item.id)}
                                        className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200"
                                    >
                                        Pay
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
                
                {selectedPlan.remarks && (
                    <div className="mt-6 p-4 bg-yellow-50 rounded-xl text-sm text-yellow-800 border border-yellow-100">
                        <span className="font-semibold block mb-1">Remarks:</span>
                        {selectedPlan.remarks}
                    </div>
                )}
            </div>
        );
    }

    switch (currentTab) {
      case 'dashboard':
        return <Dashboard plans={plans} onMarkPaid={handleMarkPaid} />;
      case 'add':
        return (
            <AddInstallment 
                initialData={editingPlan} 
                onSave={handleSavePlan} 
                onCancel={handleCancelEdit} 
            />
        );
      case 'list':
        return <InstallmentList plans={plans} onSelectPlan={setSelectedPlan} />;
      case 'reports':
        return <Reports plans={plans} />;
      default:
        return <Dashboard plans={plans} onMarkPaid={handleMarkPaid} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
      <div className="max-w-md mx-auto min-h-screen bg-white shadow-2xl overflow-hidden relative">
        <div className="h-full overflow-y-auto no-scrollbar p-6">
             {renderContent()}
        </div>
        
        {!selectedPlan && (
            <BottomNav currentTab={currentTab} onTabChange={setCurrentTab} />
        )}
      </div>
    </div>
  );
};

export default App;