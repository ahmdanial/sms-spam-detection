"use client";

import { MotionConfig } from "framer-motion";
import { createContext, useContext, useEffect, useState } from "react";
import { health } from "@/lib/api";

type Status = "checking" | "online" | "offline";
const ModelStatusContext = createContext<{ status: Status; recheck: () => void }>({
  status: "checking",
  recheck: () => {},
});

export const useModelStatus = () => useContext(ModelStatusContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    health(ctrl.signal).then((ok) => {
      if (!ctrl.signal.aborted) setStatus(ok ? "online" : "offline");
    });
    const id = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => {
      ctrl.abort();
      window.clearInterval(id);
    };
  }, [tick]);

  return (
    <MotionConfig reducedMotion="user">
      <ModelStatusContext.Provider value={{ status, recheck: () => setTick((t) => t + 1) }}>
        {children}
      </ModelStatusContext.Provider>
    </MotionConfig>
  );
}
