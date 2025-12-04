import { InstallmentPlan } from '../types';

const STORAGE_KEY = 'emi_master_data_v1';

export const getStoredPlans = (): InstallmentPlan[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load plans", error);
    return [];
  }
};

export const saveStoredPlans = (plans: InstallmentPlan[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  } catch (error) {
    console.error("Failed to save plans", error);
  }
};
