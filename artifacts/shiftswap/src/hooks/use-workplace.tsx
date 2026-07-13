import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface WorkplaceContextType {
  activeWorkplaceId: number | null;
  setActiveWorkplaceId: (id: number | null) => void;
}

const WorkplaceContext = createContext<WorkplaceContextType | undefined>(undefined);

export function WorkplaceProvider({ children }: { children: ReactNode }) {
  const [activeWorkplaceId, setActiveWorkplaceId] = useState<number | null>(() => {
    const saved = localStorage.getItem("shiftswap_active_workplace");
    return saved ? parseInt(saved, 10) : null;
  });

  useEffect(() => {
    if (activeWorkplaceId !== null) {
      localStorage.setItem("shiftswap_active_workplace", activeWorkplaceId.toString());
    } else {
      localStorage.removeItem("shiftswap_active_workplace");
    }
  }, [activeWorkplaceId]);

  return (
    <WorkplaceContext.Provider value={{ activeWorkplaceId, setActiveWorkplaceId }}>
      {children}
    </WorkplaceContext.Provider>
  );
}

export function useWorkplace() {
  const context = useContext(WorkplaceContext);
  if (context === undefined) {
    throw new Error("useWorkplace must be used within a WorkplaceProvider");
  }
  return context;
}
