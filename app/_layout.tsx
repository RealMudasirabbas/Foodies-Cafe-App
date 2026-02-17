import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider } from "../context/StoreContext";
import { CartProvider } from "../context/CartContext";
import { CustomerProvider } from "../context/CustomerContext";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <StoreProvider>
        <CustomerProvider>
          <CartProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="welcome" />
              <Stack.Screen name="menu" />
            </Stack>
          </CartProvider>
        </CustomerProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
