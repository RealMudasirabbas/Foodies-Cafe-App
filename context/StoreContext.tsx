import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { getStoreConfig } from "../lib/api";
import type { StoreConfig } from "../lib/types";

// Set your store slug here or via env variable
const STORE_SLUG =
  process.env.EXPO_PUBLIC_STORE_SLUG || "foodies-cafe";

interface StoreContextType {
  config: StoreConfig | null;
  isLoading: boolean;
  error: string | null;
  themeColor: string;
  currencySymbol: string;
  reload: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConfig = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getStoreConfig(STORE_SLUG);
      if (data) {
        setConfig(data);
      } else {
        setError("Store not found");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load store config"
      );
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const themeColor = config?.theme_color || "#EF4444";
  const currencySymbol = config?.currency_symbol || "Rs.";

  return (
    <StoreContext.Provider
      value={{
        config,
        isLoading,
        error,
        themeColor,
        currencySymbol,
        reload: loadConfig,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
