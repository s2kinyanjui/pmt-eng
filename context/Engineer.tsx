"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import type { Engineer } from "@/types/engineer"

interface EngineerContextType {
  engineer: Engineer | null
  setEngineer: (e: Engineer | null) => void
}

const EngineerContext = createContext<EngineerContextType | undefined>(
  undefined
)

export function EngineerProvider({ children }: { children: React.ReactNode }) {
  const [engineer, setEngineer] = useState<Engineer | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem("engineer")
    if (stored) {
      try {
        setEngineer(JSON.parse(stored))
      } catch {}
    }
  }, [])

  useEffect(() => {
    if (engineer) {
      localStorage.setItem("engineer", JSON.stringify(engineer))
    } else {
      localStorage.removeItem("engineer")
    }
  }, [engineer])

  return (
    <EngineerContext.Provider value={{ engineer, setEngineer }}>
      {children}
    </EngineerContext.Provider>
  )
}

export function useEngineer() {
  const ctx = useContext(EngineerContext)
  if (!ctx)
    throw new Error("useEngineer must be used inside <EngineerProvider/>")
  return ctx
}
