import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { getCustomerOrders } from "../lib/api";
import type { Order, OrderStatus } from "../lib/types";

interface MyOrdersModalProps {
  visible: boolean;
  onClose: () => void;
  customerId: string;
  currencySymbol: string;
  themeColor: string;
}

const STATUS_COLORS: Record<string, string> = {
  Pending: "#f59e0b",
  Preparing: "#3b82f6",
  Ready: "#8b5cf6",
  Dispatched: "#6366f1",
  Completed: "#10b981",
  Cancelled: "#ef4444",
};

export default function MyOrdersModal({
  visible,
  onClose,
  customerId,
  currencySymbol,
  themeColor,
}: MyOrdersModalProps) {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (visible && customerId) {
      setIsLoading(true);
      getCustomerOrders(customerId)
        .then((data) => setOrders(data as Order[]))
        .finally(() => setIsLoading(false));
    }
  }, [visible, customerId]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const renderOrder = ({ item }: { item: Order }) => {
    const statusColor = STATUS_COLORS[item.order_status] || "#6b7280";
    const itemCount = item.order_items?.length || 0;

    return (
      <View style={styles.orderCard}>
        {/* Top row: order number + status */}
        <View style={styles.orderTopRow}>
          <Text style={styles.orderNumber}>#{item.order_number}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + "18" }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {item.order_status}
            </Text>
          </View>
        </View>

        {/* Order details */}
        <View style={styles.orderDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={14} color="#6b7280" />
            <Text style={styles.detailText}>{formatDate(item.created_at)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="bag-outline" size={14} color="#6b7280" />
            <Text style={styles.detailText}>
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="card-outline" size={14} color="#6b7280" />
            <Text style={styles.detailText}>{item.payment_method}</Text>
          </View>
        </View>

        {/* Items preview */}
        {item.order_items && item.order_items.length > 0 && (
          <View style={styles.itemsPreview}>
            {item.order_items.slice(0, 3).map((oi, idx) => (
              <Text key={oi.id || String(idx)} style={styles.itemPreviewText} numberOfLines={1}>
                {oi.quantity}x {oi.product_name}
              </Text>
            ))}
            {item.order_items.length > 3 && (
              <Text style={styles.moreItems}>
                +{item.order_items.length - 3} more
              </Text>
            )}
          </View>
        )}

        {/* Bottom row: type + total */}
        <View style={styles.orderBottomRow}>
          <View style={styles.typeBadge}>
            <Ionicons
              name={item.order_type === "delivery" ? "bicycle-outline" : "walk-outline"}
              size={14}
              color="#6b7280"
            />
            <Text style={styles.typeText}>
              {item.order_type === "delivery"
                ? "Delivery"
                : item.order_type === "walkin"
                ? "Dine-in"
                : "Takeaway"}
            </Text>
          </View>
          <Text style={[styles.totalAmount, { color: themeColor }]}>
            {currencySymbol} {Number(item.total_amount).toFixed(0)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: themeColor, paddingTop: insets.top || 48 }]}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>My Orders</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Content */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={themeColor} />
            <Text style={styles.loadingText}>Loading orders...</Text>
          </View>
        ) : (
          <FlatList
            data={orders}
            renderItem={renderOrder}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.listContent, { paddingBottom: 16 + insets.bottom }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="receipt-outline" size={56} color="#d1d5db" />
                <Text style={styles.emptyTitle}>No orders yet</Text>
                <Text style={styles.emptySubtitle}>
                  Your order history will appear here
                </Text>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    paddingHorizontal: 12,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    color: "#6b7280",
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  orderCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  orderTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  orderDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: "#6b7280",
  },
  itemsPreview: {
    backgroundColor: "#f9fafb",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    gap: 3,
  },
  itemPreviewText: {
    fontSize: 13,
    color: "#374151",
  },
  moreItems: {
    fontSize: 12,
    color: "#9ca3af",
    fontStyle: "italic",
    marginTop: 2,
  },
  orderBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  typeText: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "700",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#374151",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9ca3af",
  },
});
