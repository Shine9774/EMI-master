import React, { useState, useEffect, useMemo } from 'react';
import { InstallmentPlan, InstallmentType, PaymentSchedule, PaymentStatus } from '../types';
import { Button } from './ui/Button';
import { Calendar, DollarSign, Package, User, FileText, Plus, Trash2, Calculator, AlertCircle, RefreshCw } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

interface AddInstallmentProps {
  initialData?: InstallmentPlan | null;
  onSave: (plan: InstallmentPlan) => void;
  onCancel: () => void;
}

type GenerationMethod = 'duration' | 'amount' | 'manual';

export const AddInstallment: React.FC<AddInstallmentProps> = ({ initialData, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    type: InstallmentType.EMI,
    party: '',
    items: '',
    principalAmount: '', // 48000
    additionalCharges: '0', // 2000
    downPayment: '0',
    startDate: new Date().toISOString().split('T')[0],
    remarks: ''
  });

  // Settings for auto-generation
  const [generationMethod, setGenerationMethod] = useState<GenerationMethod>('duration');
  const [durationMonths, setDurationMonths] = useState('12');
  const [manualMonthlyAmount, setManualMonthlyAmount] = useState('');

  const [schedule, setSchedule] = useState<PaymentSchedule[]>([]);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Initialize form if editing
  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title,
        type: initialData.type,
        party: initialData.party,
        items: initialData.items,
        principalAmount: (initialData.principalAmount || initialData.totalAmount).toString(),
        additionalCharges: (initialData.additionalCharges || 0).toString(),
        downPayment: initialData.downPayment.toString(),
        startDate: initialData.startDate,
        remarks: initialData.remarks || ''
      });
      setSchedule(initialData.schedule);
      setGenerationMethod('manual'); // Default to manual when editing to preserve custom changes
    }
  }, [initialData]);

  // Derived Totals
  const totalAmount = useMemo(() => {
    const p = parseFloat(formData.principalAmount) || 0;
    const a = parseFloat(formData.additionalCharges) || 0;
    return p + a;
  }, [formData.principalAmount, formData.additionalCharges]);

  const remainingAmount = useMemo(() => {
    const d = parseFloat(formData.downPayment) || 0;
    return Math.max(0, totalAmount - d);
  }, [totalAmount, formData.downPayment]);

  const totalScheduled = useMemo(() => {
    return schedule.reduce((sum, item) => sum + item.amount, 0);
  }, [schedule]);

  const isScheduleValid = Math.abs(totalScheduled - remainingAmount) < 0.1;

  const generateSchedule = () => {
    if (remainingAmount <= 0) return;
    
    const start = new Date(formData.startDate);
    const newSchedule: PaymentSchedule[] = [];
    
    if (generationMethod === 'duration') {
        const months = parseInt(durationMonths) || 1;
        const monthlyAmount = remainingAmount / months;
        
        for (let i = 0; i < months; i++) {
            const dueDate = new Date(start);
            dueDate.setMonth(start.getMonth() + i + 1);
            
            // Adjust for exact penny matching on last installment
            let amount = Math.round(monthlyAmount * 100) / 100;
            if (i === months - 1) {
                const currentSum = newSchedule.reduce((acc, curr) => acc + curr.amount, 0);
                amount = Math.round((remainingAmount - currentSum) * 100) / 100;
            }

            newSchedule.push({
                id: uuidv4(),
                dueDate: dueDate.toISOString().split('T')[0],
                amount: amount,
                status: PaymentStatus.PENDING
            });
        }
    } else if (generationMethod === 'amount') {
        const monthlyAmount = parseFloat(manualMonthlyAmount);
        if (!monthlyAmount || monthlyAmount <= 0) return;

        let currentSum = 0;
        let i = 0;
        
        while (currentSum < remainingAmount) {
            const dueDate = new Date(start);
            dueDate.setMonth(start.getMonth() + i + 1);
            
            let amount = monthlyAmount;
            if (currentSum + amount > remainingAmount) {
                amount = remainingAmount - currentSum;
            }
            // Fix floating point issues
            amount = Math.round(amount * 100) / 100;

            if (amount > 0) {
                newSchedule.push({
                    id: uuidv4(),
                    dueDate: dueDate.toISOString().split('T')[0],
                    amount: amount,
                    status: PaymentStatus.PENDING
                });
                currentSum += amount;
                i++;
            } else {
                break;
            }
        }
    }

    setSchedule(newSchedule);
  };

  const handleScheduleChange = (id: string, field: 'dueDate' | 'amount', value: string) => {
    setSchedule(prev => prev.map(item => {
        if (item.id === id) {
            return {
                ...item,
                [field]: field === 'amount' ? parseFloat(value) : value
            };
        }
        return item;
    }));
  };

  const handleAddScheduleRow = () => {
    const lastDate = schedule.length > 0 ? new Date(schedule[schedule.length - 1].dueDate) : new Date(formData.startDate);
    const nextDate = new Date(lastDate);
    nextDate.setMonth(nextDate.getMonth() + 1);

    setSchedule(prev => [
        ...prev,
        {
            id: uuidv4(),
            dueDate: nextDate.toISOString().split('T')[0],
            amount: 0,
            status: PaymentStatus.PENDING
        }
    ]);
  };

  const handleDeleteScheduleRow = (id: string) => {
    setSchedule(prev => prev.filter(item => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;
    
    if (!isScheduleValid) {
        setScheduleError(`Total scheduled ($${totalScheduled.toLocaleString()}) does not match Remaining Payable ($${remainingAmount.toLocaleString()}). Please adjust the schedule.`);
        return;
    }
    setScheduleError(null);

    // Calculate end date from last schedule item
    // Sort schedule by date to find true start/end
    const sortedSchedule = [...schedule].sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    const endDate = sortedSchedule.length > 0 
      ? sortedSchedule[sortedSchedule.length - 1].dueDate 
      : formData.startDate;

    const plan: InstallmentPlan = {
      id: initialData ? initialData.id : uuidv4(),
      title: formData.title,
      type: formData.type,
      party: formData.party,
      items: formData.items,
      remarks: formData.remarks,
      
      principalAmount: parseFloat(formData.principalAmount),
      additionalCharges: parseFloat(formData.additionalCharges),
      totalAmount: totalAmount,
      downPayment: parseFloat(formData.downPayment),
      
      startDate: formData.startDate,
      endDate: endDate,
      schedule: schedule, // Use the potentially modified schedule
      createdAt: initialData ? initialData.createdAt : Date.now()
    };

    onSave(plan);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="pb-24 animate-slide-up">
      <h2 className="text-xl font-bold mb-6 text-slate-900">{initialData ? 'Edit Plan' : 'New Installment Plan'}</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 space-y-4">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Plan Details</h3>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              required
              name="title"
              type="text"
              placeholder="e.g., iPhone 15 EMI"
              className="w-full p-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              value={formData.title}
              onChange={handleChange}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                <select
                    name="type"
                    className="w-full p-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    value={formData.type}
                    onChange={handleChange}
                >
                    <option value={InstallmentType.EMI}>EMI</option>
                    <option value={InstallmentType.FUNDS}>Funds</option>
                    <option value={InstallmentType.OTHERS}>Others</option>
                </select>
             </div>
             <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Party/Bank</label>
                <div className="relative">
                    <User size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                    name="party"
                    type="text"
                    placeholder="HDFC"
                    className="w-full p-2 pl-9 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={formData.party}
                    onChange={handleChange}
                    />
                </div>
             </div>
          </div>
        </section>

        {/* Financials */}
        <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 space-y-4">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Financial Breakdown</h3>
            
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Principal Amount</label>
                    <div className="relative">
                        <DollarSign size={16} className="absolute left-3 top-3 text-slate-400" />
                        <input
                            required
                            name="principalAmount"
                            type="number"
                            min="0"
                            placeholder="0.00"
                            className="w-full p-2 pl-8 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={formData.principalAmount}
                            onChange={handleChange}
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Brokerage / Fees</label>
                    <div className="relative">
                        <DollarSign size={16} className="absolute left-3 top-3 text-slate-400" />
                        <input
                            name="additionalCharges"
                            type="number"
                            min="0"
                            placeholder="0.00"
                            className="w-full p-2 pl-8 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={formData.additionalCharges}
                            onChange={handleChange}
                        />
                    </div>
                </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700">Total Payable</span>
                <span className="text-lg font-bold text-slate-900">${totalAmount.toLocaleString()}</span>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Down Payment</label>
                <div className="relative">
                    <DollarSign size={16} className="absolute left-3 top-3 text-slate-400" />
                    <input
                        name="downPayment"
                        type="number"
                        min="0"
                        placeholder="0.00"
                        className="w-full p-2 pl-8 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={formData.downPayment}
                        onChange={handleChange}
                    />
                </div>
            </div>
            
            <div className="flex justify-between items-center text-sm pt-2 border-t">
                <span className="text-slate-500">Remaining to Schedule</span>
                <span className={`font-bold ${isScheduleValid ? 'text-indigo-600' : 'text-red-500'}`}>
                    ${remainingAmount.toLocaleString()}
                </span>
            </div>
        </section>

        {/* Schedule Generator */}
        <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 space-y-4">
             <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Payment Schedule</h3>
                <div className="flex gap-2">
                    <label className="flex items-center space-x-2">
                         <input 
                            type="date" 
                            name="startDate"
                            value={formData.startDate}
                            onChange={handleChange}
                            className="text-xs p-1 border rounded"
                         />
                    </label>
                </div>
             </div>

             {/* Generation Controls */}
             <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 space-y-3">
                 <div className="flex gap-4 text-sm">
                     <label className="flex items-center gap-2 cursor-pointer">
                         <input 
                            type="radio" 
                            checked={generationMethod === 'duration'} 
                            onChange={() => setGenerationMethod('duration')} 
                            className="text-indigo-600 focus:ring-indigo-500"
                         />
                         <span>By Months</span>
                     </label>
                     <label className="flex items-center gap-2 cursor-pointer">
                         <input 
                            type="radio" 
                            checked={generationMethod === 'amount'} 
                            onChange={() => setGenerationMethod('amount')}
                            className="text-indigo-600 focus:ring-indigo-500"
                         />
                         <span>Fixed Amount</span>
                     </label>
                     <label className="flex items-center gap-2 cursor-pointer">
                         <input 
                            type="radio" 
                            checked={generationMethod === 'manual'} 
                            onChange={() => setGenerationMethod('manual')}
                            className="text-indigo-600 focus:ring-indigo-500"
                         />
                         <span>Manual</span>
                     </label>
                 </div>

                 {generationMethod === 'duration' && (
                     <div className="flex gap-2">
                         <input 
                            type="number" 
                            value={durationMonths}
                            onChange={(e) => setDurationMonths(e.target.value)}
                            className="w-20 p-1.5 rounded border text-sm"
                            placeholder="Months"
                         />
                         <Button type="button" size="sm" onClick={generateSchedule} className="flex-1">
                             <RefreshCw size={14} className="mr-2"/> Generate
                         </Button>
                     </div>
                 )}

                 {generationMethod === 'amount' && (
                     <div className="flex gap-2">
                         <input 
                            type="number" 
                            value={manualMonthlyAmount}
                            onChange={(e) => setManualMonthlyAmount(e.target.value)}
                            className="flex-1 p-1.5 rounded border text-sm"
                            placeholder="Monthly Amount"
                         />
                         <Button type="button" size="sm" onClick={generateSchedule}>
                             <RefreshCw size={14} className="mr-2"/> Generate
                         </Button>
                     </div>
                 )}
             </div>

             {/* Schedule List */}
             <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                 {schedule.map((item, index) => (
                     <div key={item.id} className="flex gap-2 items-center">
                         <div className="w-8 text-xs text-slate-400 text-center font-mono">{index + 1}</div>
                         <input 
                            type="date"
                            value={item.dueDate}
                            onChange={(e) => handleScheduleChange(item.id, 'dueDate', e.target.value)}
                            className="flex-1 p-2 rounded border border-slate-200 text-sm focus:border-indigo-500 outline-none"
                         />
                         <input 
                            type="number"
                            value={item.amount}
                            onChange={(e) => handleScheduleChange(item.id, 'amount', e.target.value)}
                            className="w-24 p-2 rounded border border-slate-200 text-sm focus:border-indigo-500 outline-none"
                         />
                         <button 
                            type="button"
                            onClick={() => handleDeleteScheduleRow(item.id)}
                            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                         >
                             <Trash2 size={16} />
                         </button>
                     </div>
                 ))}
                 
                 {schedule.length === 0 && (
                     <div className="text-center py-6 text-slate-400 text-sm italic">
                         No payments scheduled. Use Generate or Add manually.
                     </div>
                 )}
             </div>

             <div className="flex justify-between items-center pt-2">
                 <button 
                    type="button"
                    onClick={handleAddScheduleRow}
                    className="flex items-center gap-1 text-sm text-indigo-600 font-medium hover:text-indigo-700"
                 >
                     <Plus size={16} /> Add Payment
                 </button>
                 <div className={`text-sm font-bold ${isScheduleValid ? 'text-slate-700' : 'text-red-500'}`}>
                     Total: ${totalScheduled.toLocaleString()}
                 </div>
             </div>
             
             {!isScheduleValid && (
                 <div className="text-xs text-red-500 bg-red-50 p-2 rounded border border-red-100 flex items-start gap-2">
                     <AlertCircle size={14} className="mt-0.5 shrink-0" />
                     <span>Schedule total does not match remaining amount. Difference: ${(remainingAmount - totalScheduled).toFixed(2)}</span>
                 </div>
             )}
        </section>

         {/* Remarks */}
         <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
            <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
            <div className="relative">
                <FileText size={16} className="absolute left-3 top-3 text-slate-400" />
                <textarea
                    name="remarks"
                    rows={3}
                    className="w-full p-2 pl-9 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                    value={formData.remarks}
                    onChange={handleChange}
                    placeholder="Any additional notes..."
                />
            </div>
         </div>

         {scheduleError && (
             <div className="text-sm text-red-600 text-center font-medium bg-red-50 p-3 rounded-lg">
                 {scheduleError}
             </div>
         )}

        <div className="flex space-x-3 pt-4">
            <Button type="button" variant="secondary" fullWidth onClick={onCancel}>
                Cancel
            </Button>
            <Button type="submit" variant="primary" fullWidth disabled={!isScheduleValid}>
                {initialData ? 'Update Plan' : 'Save Plan'}
            </Button>
        </div>
      </form>
    </div>
  );
};