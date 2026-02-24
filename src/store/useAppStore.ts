import { create } from 'zustand';

interface AppState {
    theme: 'dark' | 'light' | 'system';
    setTheme: (theme: 'dark' | 'light' | 'system') => void;
    isLoading: boolean;
    setIsLoading: (isLoading: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
    theme: 'system',
    setTheme: (theme) => set({ theme }),
    isLoading: false,
    setIsLoading: (isLoading) => set({ isLoading }),
}));
