import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { Alert, AlertFilters, DataSource } from '@/types'

// ─── App Store ─────────────────────────────────────────────

interface AppState {
  // UI State
  sidebarCollapsed: boolean
  toggleSidebar: () => void

  // Alerts
  alerts: Alert[]
  alertFilters: AlertFilters
  setAlerts: (alerts: Alert[]) => void
  setAlertFilters: (filters: Partial<AlertFilters>) => void
  resetAlertFilters: () => void
  dismissAlert: (id: string) => void

  // Data sources
  dataSources: DataSource[]
  setDataSources: (sources: DataSource[]) => void

  // Refresh
  lastRefreshedAt: Date | null
  isRefreshing: boolean
  setRefreshing: (value: boolean) => void
  setLastRefreshed: () => void

  // Location
  selectedCity: string
  setSelectedCity: (city: string) => void
}

const DEFAULT_FILTERS: AlertFilters = {
  categories: undefined,
  severities: undefined,
  isActive: true,
  search: '',
}

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set) => ({
        // Sidebar
        sidebarCollapsed: false,
        toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

        // Alerts
        alerts: [],
        alertFilters: DEFAULT_FILTERS,
        setAlerts: (alerts) => set({ alerts }),
        setAlertFilters: (filters) =>
          set((s) => ({ alertFilters: { ...s.alertFilters, ...filters } })),
        resetAlertFilters: () => set({ alertFilters: DEFAULT_FILTERS }),
        dismissAlert: (id) =>
          set((s) => ({
            alerts: s.alerts.map((a) => (a.id === id ? { ...a, isActive: false } : a)),
          })),

        // Data sources
        dataSources: [],
        setDataSources: (dataSources) => set({ dataSources }),

        // Refresh
        lastRefreshedAt: null,
        isRefreshing: false,
        setRefreshing: (isRefreshing) => set({ isRefreshing }),
        setLastRefreshed: () => set({ lastRefreshedAt: new Date() }),

        // Location
        selectedCity: 'Maceió, AL',
        setSelectedCity: (selectedCity) => set({ selectedCity }),
      }),
      {
        name: 'ifal-datahub-store',
        partialize: (state) => ({
          sidebarCollapsed: state.sidebarCollapsed,
          selectedCity: state.selectedCity,
        }),
      },
    ),
    { name: 'IFAL DataHub' },
  ),
)
