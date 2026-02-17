import { useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { Customer } from "../lib/types";

const DRAWER_WIDTH = Dimensions.get("window").width * 0.75;

interface DrawerMenuProps {
  visible: boolean;
  onClose: () => void;
  themeColor: string;
  customer: Customer | null;
  onLogin: () => void;
  onRegister: () => void;
  onMyOrders: () => void;
  onLogout: () => void;
}

export default function DrawerMenu({
  visible,
  onClose,
  themeColor,
  customer,
  onLogin,
  onRegister,
  onMyOrders,
  onLogout,
}: DrawerMenuProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
      fadeAnim.setValue(0);
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      {/* Backdrop */}
      <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
      </Animated.View>

      {/* Drawer panel */}
      <Animated.View
        style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: themeColor, paddingTop: insets.top || 48 }]}>
          {customer ? (
            <>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={28} color={themeColor} />
              </View>
              <Text style={styles.customerName} numberOfLines={1}>
                {customer.full_name || "Customer"}
              </Text>
              <Text style={styles.customerPhone}>{customer.phone}</Text>
            </>
          ) : (
            <>
              <View style={styles.avatarCircle}>
                <Ionicons name="person-outline" size={28} color={themeColor} />
              </View>
              <Text style={styles.customerName}>Welcome</Text>
              <Text style={styles.customerPhone}>Sign in to continue</Text>
            </>
          )}
        </View>

        {/* Menu items */}
        <View style={styles.menuList}>
          {!customer ? (
            <>
              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  handleClose();
                  setTimeout(onLogin, 300);
                }}
              >
                <Ionicons name="log-in-outline" size={22} color="#374151" />
                <Text style={styles.menuItemText}>Login</Text>
              </Pressable>

              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  handleClose();
                  setTimeout(onRegister, 300);
                }}
              >
                <Ionicons name="person-add-outline" size={22} color="#374151" />
                <Text style={styles.menuItemText}>Register</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  handleClose();
                  setTimeout(onMyOrders, 300);
                }}
              >
                <Ionicons name="receipt-outline" size={22} color="#374151" />
                <Text style={styles.menuItemText}>My Orders</Text>
              </Pressable>

              <View style={styles.divider} />

              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  handleClose();
                  setTimeout(onLogout, 300);
                }}
              >
                <Ionicons name="log-out-outline" size={22} color="#ef4444" />
                <Text style={[styles.menuItemText, { color: "#ef4444" }]}>
                  Logout
                </Text>
              </Pressable>
            </>
          )}
        </View>

        {/* Footer */}
        <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
          <Text style={styles.footerText}>Powered by airoxlab</Text>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: "#fff",
    elevation: 16,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  header: {
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  customerName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#fff",
  },
  customerPhone: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  menuList: {
    flex: 1,
    paddingTop: 12,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  menuItemText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  divider: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginHorizontal: 20,
    marginVertical: 4,
  },
  footer: {
    paddingVertical: 16,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  footerText: {
    fontSize: 12,
    color: "#9ca3af",
  },
});
