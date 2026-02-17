import { createContext, useContext, useState, ReactNode } from "react";
import type { Cart, CartItem } from "../lib/types";

interface CartContextType {
  cart: Cart;
  addToCart: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  updateQuantity: (index: number, quantity: number) => void;
  removeItem: (index: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>({ items: [], total: 0 });

  const calculateTotal = (items: CartItem[]): number => {
    return items.reduce((sum, item) => {
      const price = item.selectedVariant?.price || item.product.base_price;
      return sum + price * item.quantity;
    }, 0);
  };

  const addToCart = (
    newItem: Omit<CartItem, "quantity"> & { quantity?: number }
  ) => {
    setCart((prev) => {
      const existingIndex = prev.items.findIndex(
        (item) =>
          item.product.id === newItem.product.id &&
          item.selectedVariant?.id === newItem.selectedVariant?.id
      );

      let newItems: CartItem[];

      if (existingIndex >= 0) {
        newItems = prev.items.map((item, index) =>
          index === existingIndex
            ? { ...item, quantity: item.quantity + (newItem.quantity || 1) }
            : item
        );
      } else {
        newItems = [
          ...prev.items,
          {
            product: newItem.product,
            quantity: newItem.quantity || 1,
            selectedVariant: newItem.selectedVariant,
            specialRequest: newItem.specialRequest,
          },
        ];
      }

      return { items: newItems, total: calculateTotal(newItems) };
    });
  };

  const updateQuantity = (index: number, quantity: number) => {
    if (quantity < 1) {
      removeItem(index);
      return;
    }

    setCart((prev) => {
      const newItems = prev.items.map((item, i) =>
        i === index ? { ...item, quantity } : item
      );
      return { items: newItems, total: calculateTotal(newItems) };
    });
  };

  const removeItem = (index: number) => {
    setCart((prev) => {
      const newItems = prev.items.filter((_, i) => i !== index);
      return { items: newItems, total: calculateTotal(newItems) };
    });
  };

  const clearCart = () => {
    setCart({ items: [], total: 0 });
  };

  return (
    <CartContext.Provider
      value={{ cart, addToCart, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
