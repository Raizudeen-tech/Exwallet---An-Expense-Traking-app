import { create } from 'zustand';
import { CreatePayableDTO, Payable, PayableType, UpdatePayableDTO } from '../data/models';
import { PayableRepository } from '../data/repositories/PayableRepository';

interface PayableState {
  payables: Payable[];
  loading: boolean;
  error: string | null;

  fetchPayables: () => Promise<void>;
  addPayable: (payable: CreatePayableDTO) => Promise<void>;
  updatePayable: (payable: UpdatePayableDTO) => Promise<void>;
  deletePayable: (id: number) => Promise<void>;
  setPayableSettled: (id: number, settled: boolean) => Promise<void>;
  getByType: (type: PayableType) => Payable[];
}

let payableRepository: PayableRepository | null = null;

const getPayableRepository = () => {
  if (!payableRepository) payableRepository = new PayableRepository();
  return payableRepository;
};

export const usePayableStore = create<PayableState>((set, get) => ({
  payables: [],
  loading: false,
  error: null,

  fetchPayables: async () => {
    set({ loading: true, error: null });
    try {
      const payables = await getPayableRepository().getAll();
      set({ payables, loading: false });
    } catch (error) {
      set({ loading: false, error: (error as Error).message });
    }
  },

  addPayable: async (payable: CreatePayableDTO) => {
    set({ loading: true, error: null });
    try {
      const id = await getPayableRepository().create(payable);
      const newPayable = await getPayableRepository().getById(id);

      if (newPayable) {
        set((state) => ({
          payables: [newPayable, ...state.payables],
          loading: false,
        }));
      } else {
        set({ loading: false });
      }
    } catch (error) {
      set({ loading: false, error: (error as Error).message });
      throw error;
    }
  },

  updatePayable: async (payable: UpdatePayableDTO) => {
    set({ loading: true, error: null });
    try {
      await getPayableRepository().update(payable);
      const updated = await getPayableRepository().getById(payable.id);

      if (updated) {
        set((state) => ({
          payables: state.payables.map((entry) => (entry.id === payable.id ? updated : entry)),
          loading: false,
        }));
      } else {
        set({ loading: false });
      }
    } catch (error) {
      set({ loading: false, error: (error as Error).message });
      throw error;
    }
  },

  deletePayable: async (id: number) => {
    set({ loading: true, error: null });
    try {
      await getPayableRepository().delete(id);
      set((state) => ({
        payables: state.payables.filter((entry) => entry.id !== id),
        loading: false,
      }));
    } catch (error) {
      set({ loading: false, error: (error as Error).message });
      throw error;
    }
  },

  setPayableSettled: async (id: number, settled: boolean) => {
    await get().updatePayable({ id, isSettled: settled });
  },

  getByType: (type: PayableType) => {
    return get().payables.filter((entry) => entry.type === type);
  },
}));
