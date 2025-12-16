import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useState,
} from "react"

interface DashboardRefreshContextType {
  refreshFn: () => void
  setRefreshFn: Dispatch<SetStateAction<() => void>>
}

const DashboardRefreshContext = createContext<DashboardRefreshContextType>({
  refreshFn: () => {},
  setRefreshFn: () => {},
})

export function DashboardRefreshProvider({
  children,
}: {
  children: ReactNode
}) {
  const [refreshFn, setRefreshFn] = useState(() => () => {})

  return (
    <DashboardRefreshContext.Provider value={{ refreshFn, setRefreshFn }}>
      {children}
    </DashboardRefreshContext.Provider>
  )
}

export function useDashboardRefresh() {
  return useContext(DashboardRefreshContext)
}
