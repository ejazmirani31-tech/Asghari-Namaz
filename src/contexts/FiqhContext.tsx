"use client";
import React, { createContext, useContext, useEffect, useState } from "react";

export type Fiqh = "hanafi" | "ahle_hadith" | "ahle_tashee";

type Ctx = { fiqh: Fiqh; setFiqh: (f: Fiqh) => void };
const FiqhContext = createContext<Ctx | null>(null);

export function FiqhProvider({ children }: { children: React.ReactNode }) {
  const [fiqh, setFiqhState] = useState<Fiqh>("hanafi");
  useEffect(() => {
    const saved = localStorage.getItem("fiqh") as Fiqh | null;
    if (saved === "hanafi" || saved === "ahle_hadith" || saved === "ahle_tashee") setFiqhState(saved);
  }, []);
  const setFiqh = (f: Fiqh) => {
    setFiqhState(f);
    if (typeof window !== "undefined") localStorage.setItem("fiqh", f);
  };
  return <FiqhContext.Provider value={{ fiqh, setFiqh }}>{children}</FiqhContext.Provider>;
}

export function useFiqh() {
  const ctx = useContext(FiqhContext);
  if (!ctx) throw new Error("FiqhProvider missing");
  return ctx;
}