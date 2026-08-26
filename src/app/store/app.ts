import { create } from 'zustand';
import { branchesApi, notificationsApi } from '@/lib/api';
import type { Notification } from '@/types';

interface AppState {
  currentBranch: { id: number; name: string } | null;
  sidebarCollapsed: boolean;
  theme: 'light' | 'dark';
  notifications: Notification[];
  setBranch: (branch: { id: number; name: string } | null) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  loadNotifications: () => Promise<void>;
  loadBranches: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentBranch: null,
  sidebarCollapsed: false,
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  notifications: [],

  setBranch: (branch) => {
    set({ currentBranch: branch });
    if (branch) {
      localStorage.setItem('branchId', String(branch.id));
      localStorage.setItem('branchName', branch.name);
    } else {
      localStorage.removeItem('branchId');
      localStorage.removeItem('branchName');
    }
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },

  setSidebarCollapsed: (collapsed) => {
    set({ sidebarCollapsed: collapsed });
  },

  setTheme: (theme) => {
    set({ theme });
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  loadNotifications: async () => {
    try {
      const result = await notificationsApi.getAll();
      if (result.success) {
        set({ notifications: result.data });
      }
    } catch {
      // silent fail
    }
  },

  loadBranches: async () => {
    try {
      const result = await branchesApi.getAll();
      if (result.success && result.data.length > 0) {
        const savedId = localStorage.getItem('branchId');
        const savedName = localStorage.getItem('branchName');
        if (savedId && savedName) {
          set({ currentBranch: { id: Number(savedId), name: savedName } });
        } else {
          const branch = result.data[0];
          get().setBranch({ id: branch.id, name: branch.name });
        }
      }
    } catch {
      // silent fail
    }
  },
}));
