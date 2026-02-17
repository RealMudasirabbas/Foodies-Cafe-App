import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../lib/supabase";
import type { Customer, CustomerLoginType } from "../lib/types";

interface RegisterData {
  full_name: string;
  phone: string;
  email: string;
  password: string;
}

interface CustomerContextType {
  customer: Customer | null;
  isLoading: boolean;
  error: string | null;
  login: (
    phone: string,
    password: string,
    rememberMe: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  register: (
    data: RegisterData
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateCustomer: (
    data: Partial<Customer>
  ) => Promise<{ success: boolean; error?: string }>;
}

const CustomerContext = createContext<CustomerContextType | undefined>(
  undefined
);

const CUSTOMER_STORAGE_KEY = "customer";

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load saved customer on mount and validate against DB
  useEffect(() => {
    const loadCustomer = async () => {
      try {
        const saved = await AsyncStorage.getItem(CUSTOMER_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          // Verify customer still exists in DB
          const { data } = await supabase
            .from("customers")
            .select("id")
            .eq("id", parsed.id)
            .maybeSingle();
          if (data) {
            setCustomer(parsed);
          } else {
            // Stale customer from a different DB — clear it
            await AsyncStorage.removeItem(CUSTOMER_STORAGE_KEY);
          }
        }
      } catch {
        await AsyncStorage.removeItem(CUSTOMER_STORAGE_KEY);
      }
      setIsLoading(false);
    };
    loadCustomer();
  }, []);

  const login = async (
    phone: string,
    password: string,
    _rememberMe: boolean
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
        .from("customers")
        .select("*")
        .eq("phone", phone)
        .single();

      if (queryError || !data) {
        setError("Customer not found with this phone number");
        setIsLoading(false);
        return {
          success: false,
          error: "Customer not found with this phone number",
        };
      }

      if (data.password !== password) {
        setError("Invalid password");
        setIsLoading(false);
        return { success: false, error: "Invalid password" };
      }

      const customerData: Customer = {
        id: data.id,
        phone: data.phone,
        email: data.email,
        full_name: data.full_name,
        addressline: data.addressline,
        account_balance: parseFloat(data.account_balance) || 0,
        credit_limit: parseFloat(data.credit_limit) || 0,
        last_payment_date: data.last_payment_date,
        last_payment_amount: data.last_payment_amount
          ? parseFloat(data.last_payment_amount)
          : null,
        login_type: data.login_type || "web",
        created_at: data.created_at,
        updated_at: data.updated_at,
      };

      setCustomer(customerData);
      // Always persist on mobile (no session-only storage distinction)
      await AsyncStorage.setItem(
        CUSTOMER_STORAGE_KEY,
        JSON.stringify(customerData)
      );

      setIsLoading(false);
      return { success: true };
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Login failed";
      setError(errorMessage);
      setIsLoading(false);
      return { success: false, error: errorMessage };
    }
  };

  const register = async (
    data: RegisterData
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: existingCustomers, error: checkError } = await supabase
        .from("customers")
        .select("id")
        .eq("phone", data.phone)
        .limit(1);

      if (checkError) {
        setError("Connection error. Please try again.");
        setIsLoading(false);
        return { success: false, error: "Connection error. Please try again." };
      }

      if (existingCustomers && existingCustomers.length > 0) {
        setError("Phone number already registered");
        setIsLoading(false);
        return { success: false, error: "Phone number already registered" };
      }

      const { data: newCustomer, error: insertError } = await supabase
        .from("customers")
        .insert({
          full_name: data.full_name,
          phone: data.phone,
          email: data.email,
          password: data.password,
          login_type: "app" as CustomerLoginType,
          account_balance: 0,
          credit_limit: 0,
        })
        .select()
        .single();

      if (insertError) {
        const errorMsg = insertError.message || "Registration failed";
        setError(errorMsg);
        setIsLoading(false);
        return { success: false, error: errorMsg };
      }

      if (!newCustomer) {
        setError("Registration failed. Please try again.");
        setIsLoading(false);
        return {
          success: false,
          error: "Registration failed. Please try again.",
        };
      }

      const customerData: Customer = {
        id: newCustomer.id,
        phone: newCustomer.phone,
        email: newCustomer.email,
        full_name: newCustomer.full_name,
        addressline: newCustomer.addressline || null,
        account_balance: parseFloat(newCustomer.account_balance) || 0,
        credit_limit: parseFloat(newCustomer.credit_limit) || 0,
        last_payment_date: newCustomer.last_payment_date || null,
        last_payment_amount: newCustomer.last_payment_amount
          ? parseFloat(newCustomer.last_payment_amount)
          : null,
        login_type: newCustomer.login_type || "web",
        created_at: newCustomer.created_at,
        updated_at: newCustomer.updated_at,
      };

      setCustomer(customerData);
      await AsyncStorage.setItem(
        CUSTOMER_STORAGE_KEY,
        JSON.stringify(customerData)
      );

      setIsLoading(false);
      return { success: true };
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Registration failed";
      setError(errorMessage);
      setIsLoading(false);
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    setCustomer(null);
    await AsyncStorage.removeItem(CUSTOMER_STORAGE_KEY);
  };

  const updateCustomer = async (
    data: Partial<Customer>
  ): Promise<{ success: boolean; error?: string }> => {
    if (!customer) {
      return { success: false, error: "Not logged in" };
    }

    setIsLoading(true);

    try {
      const { error: updateError } = await supabase
        .from("customers")
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", customer.id);

      if (updateError) {
        setIsLoading(false);
        return { success: false, error: updateError.message };
      }

      const updatedCustomer = { ...customer, ...data };
      setCustomer(updatedCustomer);
      await AsyncStorage.setItem(
        CUSTOMER_STORAGE_KEY,
        JSON.stringify(updatedCustomer)
      );

      setIsLoading(false);
      return { success: true };
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Update failed";
      setIsLoading(false);
      return { success: false, error: errorMessage };
    }
  };

  return (
    <CustomerContext.Provider
      value={{
        customer,
        isLoading,
        error,
        login,
        register,
        logout,
        updateCustomer,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (context === undefined) {
    throw new Error("useCustomer must be used within a CustomerProvider");
  }
  return context;
}
