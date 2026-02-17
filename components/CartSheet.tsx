import { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useCart } from "../context/CartContext";
import { useStore } from "../context/StoreContext";
import { useCustomer } from "../context/CustomerContext";
import { supabase } from "../lib/supabase";
import type { OrderType, PaymentMethodType } from "../lib/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface CartSheetProps {
  visible: boolean;
  onClose: () => void;
  orderType: OrderType;
  currencySymbol: string;
  themeColor: string;
  onOpenLogin?: () => void;
}

type MainView = "order" | "checkout" | "receipt";

// ── Time slot helpers ──────────────────────────────────────────────
function generateTimeSlots(): string[] {
  const slots: string[] = [];
  const now = new Date();
  let startHour = now.getHours();
  let startMinute = Math.ceil(now.getMinutes() / 10) * 10;

  if (startMinute >= 60) {
    startMinute = 0;
    startHour += 1;
  }
  // 30-min minimum
  startMinute += 30;
  if (startMinute >= 60) {
    startMinute -= 60;
    startHour += 1;
  }

  for (let hour = startHour; hour < 24; hour++) {
    const start = hour === startHour ? startMinute : 0;
    for (let minute = start; minute < 60; minute += 10) {
      const d = new Date();
      d.setHours(hour, minute, 0, 0);
      slots.push(
        d.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      );
    }
  }
  return slots.slice(0, 20);
}

function formatDateWithDay(time: string): string {
  const date = new Date();
  const dayName = date.toLocaleDateString("en-US", { weekday: "long" });
  const dayNum = date.getDate();
  const getOrd = (n: number) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  };
  return `${dayName} ${dayNum}${getOrd(dayNum)}, ${time}`;
}

// ════════════════════════════════════════════════════════════════════
export default function CartSheet({
  visible,
  onClose,
  orderType: initialOrderType,
  currencySymbol,
  themeColor,
  onOpenLogin,
}: CartSheetProps) {
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const { config } = useStore();
  const { customer } = useCustomer();
  const insets = useSafeAreaInsets();

  // ── State ──
  const [view, setView] = useState<MainView>("order");
  const [orderTypeState, setOrderTypeState] =
    useState<OrderType>(initialOrderType);
  const [selectedTime, setSelectedTime] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState(
    customer?.addressline || ""
  );
  const [orderInstructions, setOrderInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethodType>("Cash");
  const [isPlacing, setIsPlacing] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  // Sub-modals
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [tempInstructions, setTempInstructions] = useState("");
  const [tempTime, setTempTime] = useState("");

  // Confirmed order snapshot for receipt
  const [confirmedItems, setConfirmedItems] = useState(cart.items);
  const [confirmedTotals, setConfirmedTotals] = useState({
    subtotal: 0,
    tax: 0,
    delivery: 0,
    total: 0,
  });

  // ── Calculations ──
  const subtotal = cart.total;
  const taxRate = config?.tax_percentage || 0;
  const taxAmount = subtotal * (taxRate / 100);
  const rawDeliveryFee =
    orderTypeState === "delivery" ? config?.delivery_fee || 0 : 0;
  const freeAbove = config?.free_delivery_above || 0;
  const isDeliveryFree = freeAbove > 0 && subtotal >= freeAbove;
  const deliveryFee = isDeliveryFree ? 0 : rawDeliveryFee;
  const total = subtotal + taxAmount + deliveryFee;

  const isCartEmpty = cart.items.length === 0;
  const timeSlots = useMemo(generateTimeSlots, []);

  const fullAddress = [config?.address, config?.city, config?.state]
    .filter(Boolean)
    .join(", ");

  // ── Actions ──
  const handlePlaceOrder = async () => {
    if (isCartEmpty) return;
    if (orderTypeState === "delivery" && !deliveryAddress.trim()) {
      Alert.alert("Address Required", "Please enter your delivery address.");
      return;
    }

    setIsPlacing(true);
    try {
      const orderNum = String(Math.floor(Math.random() * 900) + 100);
      const now = new Date();

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: config?.user_id,
          customer_id: customer?.id || null,
          order_number: orderNum,
          order_type: orderTypeState,
          order_source: "Mobile App",
          original_order_source: "Mobile App",
          is_approved: false,
          subtotal,
          tax_amount: taxAmount,
          delivery_charges: deliveryFee,
          total_amount: total,
          payment_method: paymentMethod,
          payment_status: "Pending",
          order_status: "Pending",
          order_instructions: orderInstructions.trim() || null,
          takeaway_time:
            orderTypeState === "takeaway" && selectedTime
              ? selectedTime
              : null,
          delivery_address:
            orderTypeState === "delivery" ? deliveryAddress : null,
          order_date: now.toISOString().split("T")[0],
          order_time: now.toTimeString().split(" ")[0],
          amount_paid: 0,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItems = cart.items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        variant_id: item.selectedVariant?.id || null,
        product_name: item.product.name,
        variant_name: item.selectedVariant?.name || null,
        base_price: item.product.base_price,
        variant_price: item.selectedVariant?.price || null,
        final_price: item.selectedVariant?.price || item.product.base_price,
        quantity: item.quantity,
        total_price:
          (item.selectedVariant?.price || item.product.base_price) *
          item.quantity,
        item_instructions: item.specialRequest || null,
        user_id: config?.user_id,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);
      if (itemsError) throw itemsError;

      // Snapshot for receipt
      setConfirmedItems([...cart.items]);
      setConfirmedTotals({
        subtotal,
        tax: taxAmount,
        delivery: deliveryFee,
        total,
      });
      setOrderNumber(orderNum);
      setView("receipt");
      clearCart();
    } catch (err) {
      console.error("Order error:", err);
      Alert.alert("Error", "Failed to place order. Please try again.");
    }
    setIsPlacing(false);
  };

  const handleClose = () => {
    setView("order");
    setOrderInstructions("");
    onClose();
  };

  const handleOrderButtonPress = () => {
    if (!customer) {
      handleClose();
      onOpenLogin?.();
    } else {
      setView("checkout");
    }
  };

  // ════════════════════════════════════════════════════════════════
  // STEP INDICATOR
  // ════════════════════════════════════════════════════════════════
  const StepIndicator = ({ activeStep }: { activeStep: 0 | 1 | 2 }) => (
    <View style={styles.stepRow}>
      {/* Step 1 – Cart */}
      <View
        style={[
          styles.stepCircle,
          {
            backgroundColor:
              activeStep >= 0 ? themeColor : "#f3f4f6",
          },
        ]}
      >
        <Ionicons
          name="bag-handle"
          size={14}
          color={activeStep >= 0 ? "#fff" : "#9ca3af"}
        />
      </View>
      <View
        style={[
          styles.stepLine,
          { backgroundColor: activeStep >= 1 ? themeColor : "#e5e7eb" },
        ]}
      />
      {/* Step 2 – Payment */}
      <View
        style={[
          styles.stepCircle,
          {
            backgroundColor:
              activeStep >= 1 ? themeColor : "#f3f4f6",
          },
        ]}
      >
        <Ionicons
          name="card"
          size={14}
          color={activeStep >= 1 ? "#fff" : "#9ca3af"}
        />
      </View>
      <View
        style={[
          styles.stepLine,
          { backgroundColor: activeStep >= 2 ? themeColor : "#e5e7eb" },
        ]}
      />
      {/* Step 3 – Confirm */}
      <View
        style={[
          styles.stepCircle,
          {
            backgroundColor:
              activeStep >= 2 ? themeColor : "#f3f4f6",
          },
        ]}
      >
        <Ionicons
          name="checkmark-circle"
          size={14}
          color={activeStep >= 2 ? "#fff" : "#9ca3af"}
        />
      </View>
    </View>
  );

  // ════════════════════════════════════════════════════════════════
  // VIEW 1: ORDER PANEL (matches website sidebar)
  // ════════════════════════════════════════════════════════════════
  const renderOrderView = () => (
    <View style={styles.flex1}>
      {/* ── Header: close + stepper + title + tabs ── */}
      <View style={[styles.orderHeader, { paddingTop: insets.top || 48 }]}>
        <View style={styles.orderTopRow}>
          <Pressable style={styles.roundBtn} onPress={handleClose}>
            <Ionicons name="chevron-back" size={20} color="#374151" />
          </Pressable>
          <Text style={styles.orderTopTitle}>Your Order</Text>
          <View style={{ width: 36 }} />
        </View>

        <StepIndicator activeStep={0} />

        <View style={styles.orderTitleRow}>
          <Text style={styles.orderTitle}>Order</Text>

          <View style={styles.tabContainer}>
            {(config?.allow_takeaway !== false) && (
              <Pressable
                style={[
                  styles.tabBtn,
                  orderTypeState === "takeaway" && styles.tabBtnActive,
                ]}
                onPress={() => setOrderTypeState("takeaway")}
              >
                <Text
                  style={[
                    styles.tabText,
                    orderTypeState === "takeaway" && { color: themeColor },
                  ]}
                >
                  Takeaway
                </Text>
              </Pressable>
            )}
            {(config?.allow_delivery !== false) && (
              <Pressable
                style={[
                  styles.tabBtn,
                  orderTypeState === "delivery" && styles.tabBtnActive,
                ]}
                onPress={() => setOrderTypeState("delivery")}
              >
                <Text
                  style={[
                    styles.tabText,
                    orderTypeState === "delivery" && { color: themeColor },
                  ]}
                >
                  Delivery
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* ── Scrollable content ── */}
      <ScrollView
        style={styles.orderScrollBg}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.orderScrollContent}
      >
        {/* ── Store info card ── */}
        <View style={styles.infoCard}>
          {orderTypeState === "takeaway" ? (
            <>
              {/* Store location */}
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="storefront-outline" size={18} color="#4b5563" />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoTitle} numberOfLines={1}>
                    {config?.store_name || "Store"}
                  </Text>
                  <Text style={styles.infoSub} numberOfLines={1}>
                    {fullAddress || "Store address"}
                  </Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Takeaway time */}
              <Pressable
                style={styles.infoRow}
                onPress={() => {
                  setTempTime(selectedTime);
                  setShowTimePicker(true);
                }}
              >
                <View style={styles.infoIcon}>
                  <Ionicons name="time-outline" size={18} color="#4b5563" />
                </View>
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoTitle}>Takeaway Time</Text>
                  <Text style={styles.infoSub}>
                    {selectedTime
                      ? formatDateWithDay(selectedTime)
                      : "ASAP"}
                  </Text>
                </View>
                <Text style={[styles.changeText, { color: themeColor }]}>
                  Change
                </Text>
              </Pressable>

              <View style={styles.infoDivider} />

              {/* Order instructions */}
              <Pressable
                style={styles.infoRow}
                onPress={() => {
                  setTempInstructions(orderInstructions);
                  setShowInstructions(true);
                }}
              >
                <View style={styles.infoIcon}>
                  <Ionicons name="list-outline" size={18} color="#9ca3af" />
                </View>
                <Text
                  style={[
                    styles.infoPlaceholder,
                    orderInstructions ? styles.infoFilledText : null,
                  ]}
                  numberOfLines={1}
                >
                  {orderInstructions || "Order Instructions"}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {/* Delivery address */}
              <View style={styles.deliveryInputWrap}>
                <View
                  style={[
                    styles.deliveryInputRow,
                    !deliveryAddress && styles.deliveryInputError,
                  ]}
                >
                  {!deliveryAddress && (
                    <Ionicons
                      name="alert-circle"
                      size={18}
                      color="#ef4444"
                    />
                  )}
                  <Ionicons
                    name="search"
                    size={16}
                    color={deliveryAddress ? "#9ca3af" : "#f87171"}
                  />
                  <TextInput
                    style={styles.deliveryInput}
                    placeholder="Enter delivery address"
                    placeholderTextColor={
                      deliveryAddress ? "#9ca3af" : "#f87171"
                    }
                    value={deliveryAddress}
                    onChangeText={setDeliveryAddress}
                  />
                </View>
              </View>

              <View style={styles.infoDivider} />

              {/* Order instructions */}
              <Pressable
                style={styles.infoRow}
                onPress={() => {
                  setTempInstructions(orderInstructions);
                  setShowInstructions(true);
                }}
              >
                <View style={styles.infoIcon}>
                  <Ionicons name="list-outline" size={18} color="#9ca3af" />
                </View>
                <Text
                  style={[
                    styles.infoPlaceholder,
                    orderInstructions ? styles.infoFilledText : null,
                  ]}
                  numberOfLines={1}
                >
                  {orderInstructions || "Order Instructions"}
                </Text>
              </Pressable>
            </>
          )}
        </View>

        {/* ── Cart items ── */}
        {!isCartEmpty && (
          <Text style={styles.itemsLabel}>Items</Text>
        )}

        {isCartEmpty ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="bag-handle-outline" size={28} color="#9ca3af" />
            </View>
            <Text style={[styles.emptyText, { color: themeColor }]}>
              Cart is empty
            </Text>
          </View>
        ) : (
          <View style={styles.cartItemsWrap}>
            {cart.items.map((item, index) => {
              const price =
                item.selectedVariant?.price || item.product.base_price;
              const itemTotal = price * item.quantity;
              return (
                <View key={index} style={styles.cartItemRow}>
                  {/* Image */}
                  <View style={styles.cartItemImg}>
                    {item.product.image_url ? (
                      <Image
                        source={{ uri: item.product.image_url }}
                        style={styles.cartItemImgInner}
                      />
                    ) : (
                      <Ionicons
                        name="bag-handle-outline"
                        size={16}
                        color="#9ca3af"
                      />
                    )}
                  </View>

                  {/* Index */}
                  <Text style={styles.cartItemIndex}>
                    {cart.items.length - index}
                  </Text>

                  {/* Name + variant */}
                  <View style={styles.cartItemInfo}>
                    <Text style={styles.cartItemName} numberOfLines={1}>
                      {item.product.name}
                    </Text>
                    {item.selectedVariant && (
                      <Text style={styles.cartItemVariant} numberOfLines={1}>
                        <Text style={styles.cartItemVariantLabel}>
                          SIZES{" "}
                        </Text>
                        {item.selectedVariant.name}
                      </Text>
                    )}
                    {item.specialRequest && (
                      <Text style={styles.cartItemNote} numberOfLines={1}>
                        Note: {item.specialRequest}
                      </Text>
                    )}
                  </View>

                  {/* Price badge */}
                  <View style={styles.priceBadge}>
                    <Text style={styles.priceBadgeText}>
                      {currencySymbol} {itemTotal.toLocaleString()}
                    </Text>
                  </View>

                  {/* Minus / trash */}
                  <Pressable
                    style={styles.miniBtn}
                    onPress={() =>
                      item.quantity === 1
                        ? removeItem(index)
                        : updateQuantity(index, item.quantity - 1)
                    }
                  >
                    <Ionicons
                      name={item.quantity === 1 ? "trash-outline" : "remove"}
                      size={13}
                      color={item.quantity === 1 ? "#ef4444" : "#6b7280"}
                    />
                  </Pressable>

                  {/* Qty */}
                  <Text style={styles.qtyLabel}>{item.quantity}</Text>

                  {/* Plus */}
                  <Pressable
                    style={styles.miniBtn}
                    onPress={() => updateQuantity(index, item.quantity + 1)}
                  >
                    <Ionicons name="add" size={13} color="#374151" />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ── Footer: price + order button ── */}
      <View style={[styles.orderFooter, { paddingBottom: 16 + insets.bottom }]}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Price</Text>
          <Text style={styles.priceValue}>
            {currencySymbol} {subtotal.toLocaleString()}
          </Text>
        </View>
        {taxRate > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>PST ({taxRate}%)</Text>
            <Text style={styles.priceValue}>
              {currencySymbol} {taxAmount.toLocaleString()}
            </Text>
          </View>
        )}
        {orderTypeState === "delivery" && deliveryFee > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Delivery Fee</Text>
            <Text style={styles.priceValue}>
              {currencySymbol} {deliveryFee.toLocaleString()}
            </Text>
          </View>
        )}

        <Pressable
          style={[
            styles.orderPayBtn,
            { backgroundColor: themeColor },
            isCartEmpty && { opacity: 0.5 },
          ]}
          onPress={handleOrderButtonPress}
          disabled={isCartEmpty}
        >
          <Text style={styles.orderPayText}>
            Order & Pay {currencySymbol} {total.toLocaleString()}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </Pressable>
      </View>
    </View>
  );

  // ════════════════════════════════════════════════════════════════
  // VIEW 2: CHECKOUT REVIEW
  // ════════════════════════════════════════════════════════════════
  const renderCheckoutView = () => (
    <View style={styles.flex1}>
      {/* Header */}
      <View style={[styles.checkoutHeader, { paddingTop: insets.top || 48 }]}>
        <Pressable
          style={styles.roundBtn}
          onPress={() => setView("order")}
        >
          <Ionicons name="chevron-back" size={20} color="#374151" />
        </Pressable>
        <Text style={styles.checkoutTitle}>Review Order</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.checkoutScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <StepIndicator activeStep={1} />

        {/* Store info */}
        <View style={styles.reviewCard}>
          <View style={styles.reviewInfoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name="storefront-outline" size={16} color="#4b5563" />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.reviewInfoLabel}>
                {orderTypeState === "takeaway" ? "Pickup from" : "Deliver to"}
              </Text>
              <Text style={styles.reviewInfoValue} numberOfLines={1}>
                {orderTypeState === "delivery" && deliveryAddress
                  ? deliveryAddress
                  : config?.store_name || "Store"}
              </Text>
            </View>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.reviewInfoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name="time-outline" size={16} color="#4b5563" />
            </View>
            <View style={styles.infoTextWrap}>
              <Text style={styles.reviewInfoLabel}>
                {orderTypeState === "takeaway" ? "Pickup time" : "Delivery time"}
              </Text>
              <Text style={styles.reviewInfoValue}>
                {selectedTime || "ASAP"}
              </Text>
            </View>
            <Pressable onPress={() => setShowTimePicker(true)}>
              <Text style={[styles.changeText, { color: themeColor }]}>
                Change
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Order items */}
        <View style={styles.reviewSection}>
          <View style={styles.reviewSectionHeader}>
            <Text style={styles.reviewSectionTitle}>Your Order</Text>
            <Text style={styles.reviewItemCount}>
              {cart.items.length} {cart.items.length === 1 ? "item" : "items"}
            </Text>
          </View>

          {cart.items.map((item, index) => {
            const price =
              item.selectedVariant?.price || item.product.base_price;
            const itemTotal = price * item.quantity;
            return (
              <View key={index} style={styles.reviewItemCard}>
                <View style={styles.reviewItemImg}>
                  {item.product.image_url ? (
                    <Image
                      source={{ uri: item.product.image_url }}
                      style={styles.reviewItemImgInner}
                    />
                  ) : (
                    <Ionicons
                      name="bag-handle-outline"
                      size={20}
                      color="#d1d5db"
                    />
                  )}
                </View>
                <View style={styles.reviewItemContent}>
                  <Text style={styles.reviewItemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  {item.selectedVariant && (
                    <Text style={styles.reviewItemVariant}>
                      {item.selectedVariant.name}
                    </Text>
                  )}
                  {item.specialRequest && (
                    <Text style={styles.reviewItemNote} numberOfLines={1}>
                      Note: {item.specialRequest}
                    </Text>
                  )}
                  <View style={styles.reviewItemBottom}>
                    <Text style={styles.reviewItemPrice}>
                      {currencySymbol}
                      {itemTotal.toLocaleString()}
                    </Text>
                    <View style={styles.reviewQtyRow}>
                      <Pressable
                        style={styles.reviewQtyBtn}
                        onPress={() =>
                          item.quantity === 1
                            ? removeItem(index)
                            : updateQuantity(index, item.quantity - 1)
                        }
                      >
                        <Ionicons
                          name={
                            item.quantity === 1 ? "trash-outline" : "remove"
                          }
                          size={14}
                          color={item.quantity === 1 ? "#ef4444" : "#4b5563"}
                        />
                      </Pressable>
                      <Text style={styles.reviewQtyText}>
                        {item.quantity}
                      </Text>
                      <Pressable
                        style={[
                          styles.reviewQtyBtn,
                          { backgroundColor: themeColor },
                        ]}
                        onPress={() =>
                          updateQuantity(index, item.quantity + 1)
                        }
                      >
                        <Ionicons name="add" size={14} color="#fff" />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Payment method */}
        <View style={styles.reviewSection}>
          <Text style={styles.reviewSectionTitle}>Payment Method</Text>
          <View style={styles.paymentRow}>
            {(["Cash", "EasyPaisa", "JazzCash", "Bank"] as PaymentMethodType[]).map(
              (method) => (
                <Pressable
                  key={method}
                  style={[
                    styles.paymentChip,
                    paymentMethod === method && {
                      borderColor: themeColor,
                      backgroundColor: themeColor + "12",
                    },
                  ]}
                  onPress={() => setPaymentMethod(method)}
                >
                  <Text
                    style={[
                      styles.paymentChipText,
                      paymentMethod === method && { color: themeColor },
                    ]}
                  >
                    {method}
                  </Text>
                </Pressable>
              )
            )}
          </View>
        </View>
      </ScrollView>

      {/* Bottom bar */}
      <View style={[styles.checkoutFooter, { paddingBottom: 16 + insets.bottom }]}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Subtotal</Text>
          <Text style={styles.priceValue}>
            {currencySymbol} {subtotal.toLocaleString()}
          </Text>
        </View>
        {taxAmount > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Tax</Text>
            <Text style={styles.priceValue}>
              {currencySymbol} {taxAmount.toLocaleString()}
            </Text>
          </View>
        )}
        {deliveryFee > 0 && (
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Delivery</Text>
            <Text style={styles.priceValue}>
              {currencySymbol} {deliveryFee.toLocaleString()}
            </Text>
          </View>
        )}
        <View style={[styles.priceRow, styles.totalBorder]}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>
            {currencySymbol} {total.toLocaleString()}
          </Text>
        </View>

        <Pressable
          style={[
            styles.placeOrderBtn,
            { backgroundColor: themeColor },
            isPlacing && { opacity: 0.7 },
          ]}
          onPress={handlePlaceOrder}
          disabled={isPlacing}
        >
          {isPlacing ? (
            <Text style={styles.placeOrderText}>Processing...</Text>
          ) : (
            <>
              <Text style={styles.placeOrderText}>Place Order</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );

  // ════════════════════════════════════════════════════════════════
  // VIEW 3: RECEIPT
  // ════════════════════════════════════════════════════════════════
  const renderReceiptView = () => (
    <View style={styles.flex1}>
      {/* Header */}
      <View style={[styles.checkoutHeader, { paddingTop: insets.top || 48 }]}>
        <Pressable style={styles.roundBtn} onPress={handleClose}>
          <Ionicons name="chevron-back" size={20} color="#374151" />
        </Pressable>
        <Text style={styles.checkoutTitle}>Order #{orderNumber}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: "#fff" }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <StepIndicator activeStep={2} />

        {/* Success */}
        <View style={styles.receiptSuccess}>
          <View style={styles.receiptSuccessIcon}>
            <Ionicons name="checkmark" size={32} color="#fff" />
          </View>
          <Text style={styles.receiptTitle}>Order Confirmed!</Text>
          <Text style={styles.receiptMessage}>
            Thank you for your order. We'll start preparing your food shortly.
          </Text>
          <View style={styles.receiptTimeCard}>
            <Text style={styles.receiptTimeText}>
              {orderTypeState === "takeaway" ? "Pickup" : "Delivery"} Time:{" "}
              {selectedTime || "30-45 minutes"}
            </Text>
          </View>
        </View>

        {/* Customer info */}
        <View style={styles.receiptSection}>
          <View style={styles.receiptInfoRow}>
            <Ionicons name="person-outline" size={16} color="#9ca3af" />
            <Text style={styles.receiptInfoText}>
              {customer?.full_name || "Guest"}
            </Text>
          </View>
          <View style={styles.receiptInfoRow}>
            <Ionicons name="call-outline" size={16} color="#9ca3af" />
            <Text style={styles.receiptInfoText}>
              {customer?.phone || "---"}
            </Text>
          </View>
          <View style={styles.receiptInfoRow}>
            <Ionicons name="time-outline" size={16} color="#9ca3af" />
            <Text style={styles.receiptInfoText}>
              {orderTypeState === "takeaway" ? "Takeaway" : "Delivery"} •{" "}
              {selectedTime || "ASAP"}
            </Text>
          </View>
        </View>

        {/* Items */}
        <View style={styles.receiptSection}>
          <Text style={styles.receiptSectionLabel}>YOUR ITEMS</Text>
          {confirmedItems.map((item, index) => {
            const price =
              item.selectedVariant?.price || item.product.base_price;
            const itemTotal = price * item.quantity;
            return (
              <View key={index} style={styles.receiptItem}>
                <View style={styles.receiptItemImg}>
                  {item.product.image_url ? (
                    <Image
                      source={{ uri: item.product.image_url }}
                      style={styles.receiptItemImgInner}
                    />
                  ) : (
                    <Ionicons
                      name="bag-handle-outline"
                      size={18}
                      color="#9ca3af"
                    />
                  )}
                </View>
                <View style={styles.receiptItemInfo}>
                  <Text style={styles.receiptItemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <View style={styles.receiptItemBottom}>
                    <Text style={styles.receiptItemQty}>
                      Qty: {item.quantity}
                    </Text>
                    <Text style={styles.receiptItemPrice}>
                      {currencySymbol} {itemTotal.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Totals */}
        <View style={styles.receiptSection}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal</Text>
            <Text style={styles.priceValue}>
              {currencySymbol} {confirmedTotals.subtotal.toLocaleString()}
            </Text>
          </View>
          {confirmedTotals.tax > 0 && (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Tax</Text>
              <Text style={styles.priceValue}>
                {currencySymbol} {confirmedTotals.tax.toLocaleString()}
              </Text>
            </View>
          )}
          {confirmedTotals.delivery > 0 && (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Delivery</Text>
              <Text style={styles.priceValue}>
                {currencySymbol} {confirmedTotals.delivery.toLocaleString()}
              </Text>
            </View>
          )}
          <View style={[styles.priceRow, styles.totalBorder]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={[styles.totalValueLg]}>
              {currencySymbol} {confirmedTotals.total.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Payment method */}
        <View style={styles.receiptPaymentCard}>
          <Text style={styles.receiptPaymentLabel}>Payment Method</Text>
          <Text style={styles.receiptPaymentValue}>{paymentMethod}</Text>
        </View>

        {/* Store info */}
        <View style={styles.receiptStoreInfo}>
          <Text style={styles.receiptStoreName}>
            {config?.store_name || "Store"}
          </Text>
          {config?.address && (
            <Text style={styles.receiptStoreAddress}>{config.address}</Text>
          )}
        </View>
      </ScrollView>

      {/* Back to menu */}
      <View style={[styles.receiptFooter, { paddingBottom: 12 + insets.bottom }]}>
        <Pressable
          style={[styles.placeOrderBtn, { backgroundColor: themeColor }]}
          onPress={handleClose}
        >
          <Ionicons name="bag-handle" size={18} color="#fff" />
          <Text style={styles.placeOrderText}>Back to Menu</Text>
        </Pressable>
      </View>
    </View>
  );

  // ════════════════════════════════════════════════════════════════
  // TIME PICKER MODAL
  // ════════════════════════════════════════════════════════════════
  const renderTimePicker = () => (
    <Modal
      visible={showTimePicker}
      animationType="fade"
      transparent
      onRequestClose={() => setShowTimePicker(false)}
    >
      <View style={styles.subModalOverlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setShowTimePicker(false)}
        />
        <View style={styles.subModalSheet}>
          {/* Header */}
          <View style={styles.subModalHeader}>
            <Pressable
              style={styles.roundBtn}
              onPress={() => setShowTimePicker(false)}
            >
              <Ionicons name="close" size={18} color="#374151" />
            </Pressable>
            <Text style={styles.subModalTitle}>Select Takeaway Time</Text>
            <View style={{ width: 32 }} />
          </View>

          {/* Today tab */}
          <View style={styles.timeTabRow}>
            <View style={[styles.timeTab, { borderBottomColor: themeColor }]}>
              <Text style={[styles.timeTabText, { color: themeColor }]}>
                Today
              </Text>
            </View>
          </View>

          {/* Slots */}
          <ScrollView
            style={styles.timeSlotScroll}
            showsVerticalScrollIndicator={false}
          >
            {timeSlots.map((time, i) => (
              <Pressable
                key={i}
                style={[
                  styles.timeSlot,
                  tempTime === time && {
                    backgroundColor: themeColor,
                  },
                ]}
                onPress={() => setTempTime(time)}
              >
                <Text
                  style={[
                    styles.timeSlotText,
                    tempTime === time && { color: "#fff" },
                  ]}
                >
                  {time}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Footer */}
          <View style={styles.timeFooterNote}>
            <Text style={styles.timeFooterText}>
              Minimum take-away time is 30 minutes
            </Text>
          </View>

          <View style={styles.subModalFooter}>
            <Pressable
              style={[
                styles.selectBtn,
                { backgroundColor: themeColor },
                !tempTime && { opacity: 0.5 },
              ]}
              onPress={() => {
                setSelectedTime(tempTime);
                setShowTimePicker(false);
              }}
              disabled={!tempTime}
            >
              <Text style={styles.selectBtnText}>SELECT</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  // ════════════════════════════════════════════════════════════════
  // INSTRUCTIONS MODAL
  // ════════════════════════════════════════════════════════════════
  const renderInstructionsModal = () => (
    <Modal
      visible={showInstructions}
      animationType="fade"
      transparent
      onRequestClose={() => setShowInstructions(false)}
    >
      <View style={styles.subModalOverlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setShowInstructions(false)}
        />
        <View style={styles.subModalSheet}>
          {/* Header */}
          <View style={styles.subModalHeader}>
            <Pressable
              style={styles.roundBtn}
              onPress={() => setShowInstructions(false)}
            >
              <Ionicons name="close" size={18} color="#374151" />
            </Pressable>
            <Text style={styles.subModalTitle}>Order Instructions</Text>
            <View style={{ width: 32 }} />
          </View>

          {/* Input */}
          <View style={{ padding: 16 }}>
            <TextInput
              style={styles.instructionsInput}
              placeholder="Add any special instructions for your order..."
              placeholderTextColor="#9ca3af"
              value={tempInstructions}
              onChangeText={setTempInstructions}
              multiline
              textAlignVertical="top"
              autoFocus
            />
          </View>

          {/* Save */}
          <View style={styles.subModalFooter}>
            <Pressable
              style={[styles.selectBtn, { backgroundColor: themeColor }]}
              onPress={() => {
                setOrderInstructions(tempInstructions);
                setShowInstructions(false);
              }}
            >
              <Text style={styles.selectBtnText}>Save Instructions</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );

  // ════════════════════════════════════════════════════════════════
  // MAIN RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />

        <View style={styles.sheet}>
          {/* Close handle */}
          <View style={styles.handleBar}>
            <View style={styles.handle} />
          </View>

          {view === "order" && renderOrderView()}
          {view === "checkout" && renderCheckoutView()}
          {view === "receipt" && renderReceiptView()}
        </View>
      </View>

      {renderTimePicker()}
      {renderInstructionsModal()}
    </Modal>
  );
}

// ════════════════════════════════════════════════════════════════════
// STYLES
// ════════════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  flex1: { flex: 1 },

  // ── Overlay & sheet ──
  overlay: {
    flex: 1,
  },
  backdrop: {
    display: "none",
  },
  sheet: {
    flex: 1,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  handleBar: {
    display: "none",
  },
  handle: {
    display: "none",
  },

  // ── Step indicator ──
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingVertical: 12,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 8,
  },

  // ── Order view header ──
  orderHeader: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  orderTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  orderTopTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  orderTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6",
    borderRadius: 10,
    padding: 3,
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  tabBtnActive: {
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6b7280",
  },

  // ── Order scroll ──
  orderScrollBg: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  orderScrollContent: {
    padding: 12,
    paddingBottom: 16,
  },

  // ── Info card ──
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextWrap: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  infoSub: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 1,
  },
  infoPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: "#9ca3af",
  },
  infoFilledText: {
    color: "#374151",
  },
  infoDivider: {
    height: 1,
    backgroundColor: "#f3f4f6",
    marginHorizontal: 14,
  },
  changeText: {
    fontSize: 14,
    fontWeight: "600",
  },

  // ── Delivery input ──
  deliveryInputWrap: {
    padding: 12,
  },
  deliveryInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    backgroundColor: "#fff",
  },
  deliveryInputError: {
    borderColor: "#f87171",
    backgroundColor: "#fef2f2",
  },
  deliveryInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    padding: 0,
  },

  // ── Cart items ──
  itemsLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  emptyCard: {
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: "600",
  },
  cartItemsWrap: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    overflow: "hidden",
  },
  cartItemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    gap: 6,
  },
  cartItemImg: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cartItemImgInner: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  cartItemIndex: {
    fontSize: 12,
    color: "#9ca3af",
    width: 14,
    textAlign: "center",
  },
  cartItemInfo: {
    flex: 1,
    minWidth: 0,
  },
  cartItemName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#111827",
    textTransform: "uppercase",
  },
  cartItemVariant: {
    fontSize: 10,
    color: "#6b7280",
    marginTop: 1,
  },
  cartItemVariantLabel: {
    fontWeight: "600",
    color: "#4b5563",
  },
  cartItemNote: {
    fontSize: 10,
    color: "#6b7280",
    fontStyle: "italic",
    marginTop: 1,
  },
  priceBadge: {
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  priceBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },
  miniBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    minWidth: 16,
    textAlign: "center",
  },

  // ── Order footer ──
  orderFooter: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  priceLabel: {
    fontSize: 13,
    color: "#6b7280",
  },
  priceValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  orderPayBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 10,
  },
  orderPayText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },

  // ── Checkout view ──
  checkoutHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  checkoutTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  roundBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  checkoutScroll: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  reviewCard: {
    marginHorizontal: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    overflow: "hidden",
  },
  reviewInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  reviewInfoLabel: {
    fontSize: 11,
    color: "#6b7280",
  },
  reviewInfoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  reviewSection: {
    marginHorizontal: 12,
    marginTop: 16,
  },
  reviewSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  reviewSectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  reviewItemCount: {
    fontSize: 13,
    color: "#6b7280",
  },
  reviewItemCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  reviewItemImg: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  reviewItemImgInner: {
    width: 56,
    height: 56,
    borderRadius: 10,
  },
  reviewItemContent: {
    flex: 1,
  },
  reviewItemName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  reviewItemVariant: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  reviewItemNote: {
    fontSize: 11,
    color: "#6b7280",
    fontStyle: "italic",
    marginTop: 2,
  },
  reviewItemBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  reviewItemPrice: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  reviewQtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reviewQtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  reviewQtyText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    minWidth: 20,
    textAlign: "center",
  },
  paymentRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  paymentChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#e5e7eb",
  },
  paymentChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },

  // ── Checkout footer ──
  checkoutFooter: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  totalBorder: {
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingTop: 8,
    marginTop: 4,
    marginBottom: 0,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  totalValueLg: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  placeOrderBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  placeOrderText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },

  // ── Receipt ──
  receiptSuccess: {
    alignItems: "center",
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    marginBottom: 16,
  },
  receiptSuccessIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  receiptTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 6,
  },
  receiptMessage: {
    fontSize: 13,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  receiptTimeCard: {
    marginTop: 12,
    backgroundColor: "#f9fafb",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  receiptTimeText: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "500",
  },
  receiptSection: {
    marginBottom: 16,
  },
  receiptSectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6b7280",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  receiptInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  receiptInfoText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#111827",
  },
  receiptItem: {
    flexDirection: "row",
    gap: 10,
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  receiptItemImg: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  receiptItemImgInner: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  receiptItemInfo: {
    flex: 1,
  },
  receiptItemName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  receiptItemBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  receiptItemQty: {
    fontSize: 12,
    color: "#6b7280",
  },
  receiptItemPrice: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  receiptPaymentCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    padding: 14,
    marginBottom: 16,
  },
  receiptPaymentLabel: {
    fontSize: 13,
    color: "#6b7280",
  },
  receiptPaymentValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  receiptStoreInfo: {
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  receiptStoreName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  receiptStoreAddress: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 4,
  },
  receiptFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    backgroundColor: "#fff",
  },

  // ── Sub-modals (time picker, instructions) ──
  subModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  subModalSheet: {
    width: SCREEN_WIDTH * 0.9,
    maxWidth: 400,
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    maxHeight: "80%",
  },
  subModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    gap: 10,
  },
  subModalTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
  },
  subModalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
  },
  selectBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  selectBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },

  // ── Time picker ──
  timeTabRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  timeTab: {
    paddingBottom: 10,
    borderBottomWidth: 2,
    alignSelf: "flex-start",
    paddingHorizontal: 4,
  },
  timeTabText: {
    fontSize: 14,
    fontWeight: "600",
  },
  timeSlotScroll: {
    maxHeight: 250,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  timeSlot: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 6,
  },
  timeSlotText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  timeFooterNote: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    backgroundColor: "#f9fafb",
  },
  timeFooterText: {
    fontSize: 12,
    color: "#6b7280",
    textAlign: "center",
  },

  // ── Instructions modal ──
  instructionsInput: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: "#111827",
    minHeight: 120,
  },
});
