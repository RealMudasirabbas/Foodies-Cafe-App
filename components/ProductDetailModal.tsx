import { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useCart } from "../context/CartContext";
import { getProductVariants } from "../lib/api";
import type { Product, ProductVariant } from "../lib/types";

interface ProductDetailModalProps {
  product: Product;
  visible: boolean;
  onClose: () => void;
  currencySymbol: string;
  themeColor: string;
  editIndex?: number;
  editVariant?: ProductVariant;
  editQuantity?: number;
  editSpecialRequest?: string;
}

export default function ProductDetailModal({
  product,
  visible,
  onClose,
  currencySymbol,
  themeColor,
  editIndex,
  editVariant,
  editQuantity,
  editSpecialRequest,
}: ProductDetailModalProps) {
  const { addToCart, removeItem } = useCart();
  const insets = useSafeAreaInsets();
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<
    ProductVariant | undefined
  >(editVariant);
  const [quantity, setQuantity] = useState(editQuantity || 1);
  const [specialRequest, setSpecialRequest] = useState(
    editSpecialRequest || ""
  );
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [variantsExpanded, setVariantsExpanded] = useState(true);
  const isEditing = editIndex !== undefined;

  useEffect(() => {
    if (visible) {
      setLoadingVariants(true);
      getProductVariants(product.id).then((v) => {
        setVariants(v);
        if (!isEditing && v.length > 0) {
          setSelectedVariant(v[0]);
        }
        setLoadingVariants(false);
      });
    } else {
      setVariants([]);
      setSelectedVariant(editVariant);
      setQuantity(editQuantity || 1);
      setSpecialRequest(editSpecialRequest || "");
    }
  }, [visible, product.id]);

  const displayPrice =
    variants.length > 0
      ? (selectedVariant?.price || 0) * quantity
      : product.base_price * quantity;

  const handleAddToCart = () => {
    if (isEditing && editIndex !== undefined) {
      removeItem(editIndex);
    }
    addToCart({
      product,
      quantity,
      selectedVariant,
      specialRequest: specialRequest.trim() || undefined,
    });
    onClose();
  };

  const incrementQty = () => setQuantity((q) => q + 1);
  const decrementQty = () => setQuantity((q) => Math.max(1, q - 1));

  const canAddToCart = variants.length === 0 || !!selectedVariant;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.sheet}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* ── Product Image ── */}
            {product.image_url ? (
              <View style={styles.imageContainer}>
                <Image
                  source={{ uri: product.image_url }}
                  style={styles.image}
                  resizeMode="cover"
                />
                <Pressable style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={20} color="#374151" />
                </Pressable>
              </View>
            ) : (
              <View style={styles.noImageHeader}>
                <View
                  style={[
                    styles.imagePlaceholder,
                    { backgroundColor: themeColor + "15" },
                  ]}
                >
                  <Ionicons
                    name="fast-food-outline"
                    size={64}
                    color={themeColor}
                  />
                </View>
                <Pressable style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={20} color="#374151" />
                </Pressable>
              </View>
            )}

            {/* ── Product Info ── */}
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Text style={styles.name}>{product.name.toUpperCase()}</Text>
                <View
                  style={[styles.menuBadge, { borderColor: themeColor }]}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={14}
                    color={themeColor}
                  />
                  <Text style={[styles.menuBadgeText, { color: themeColor }]}>
                    Menu
                  </Text>
                </View>
              </View>
              {product.description ? (
                <Text style={styles.description}>{product.description}</Text>
              ) : null}
            </View>

            {/* ── Variants Section ── */}
            {loadingVariants ? (
              <ActivityIndicator
                size="small"
                color={themeColor}
                style={{ marginVertical: 16 }}
              />
            ) : variants.length > 0 ? (
              <View style={styles.variantsSection}>
                {/* Header */}
                <Pressable
                  style={styles.variantsHeader}
                  onPress={() => setVariantsExpanded(!variantsExpanded)}
                >
                  <View style={styles.variantsHeaderLeft}>
                    <Text style={styles.variantsTitle}>Choose Flavour</Text>
                    <Text style={styles.variantsCount}>
                      ({selectedVariant ? "1" : "0"}/{variants.length}{" "}
                      selected)
                    </Text>
                  </View>
                  <View style={styles.variantsHeaderRight}>
                    <View
                      style={[
                        styles.requiredBadge,
                        { backgroundColor: themeColor },
                      ]}
                    >
                      <Ionicons name="checkmark" size={12} color="#fff" />
                      <Text style={styles.requiredText}>Required</Text>
                    </View>
                    <Ionicons
                      name={variantsExpanded ? "chevron-up" : "chevron-down"}
                      size={20}
                      color="#9ca3af"
                    />
                  </View>
                </Pressable>

                {/* Variant options */}
                {variantsExpanded && (
                  <View style={styles.variantsList}>
                    {variants.map((variant) => {
                      const isSelected = selectedVariant?.id === variant.id;
                      return (
                        <Pressable
                          key={variant.id}
                          style={styles.variantRow}
                          onPress={() => setSelectedVariant(variant)}
                        >
                          <View style={styles.variantLeft}>
                            <View
                              style={[
                                styles.radio,
                                isSelected && {
                                  borderColor: themeColor,
                                },
                              ]}
                            >
                              {isSelected && (
                                <View
                                  style={[
                                    styles.radioInner,
                                    { backgroundColor: themeColor },
                                  ]}
                                />
                              )}
                            </View>
                            <Text style={styles.variantName}>
                              {variant.name}
                            </Text>
                          </View>
                          <Text style={styles.variantPrice}>
                            {currencySymbol} {variant.price.toFixed(0)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {/* ── Special Requests ── */}
            <View style={styles.specialSection}>
              <Text style={styles.specialTitle}>Special Requests</Text>
              <Text style={styles.specialSubtitle}>
                We'll try our best to accommodate requests, but can't make
                changes that affect pricing.
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="Add a short note to your item..."
                placeholderTextColor="#9ca3af"
                value={specialRequest}
                onChangeText={setSpecialRequest}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* ── Footer: Quantity + Add to Cart ── */}
          <View style={[styles.footer, { paddingBottom: insets.bottom }]}>
            {/* Quantity stepper (centered) */}
            <View style={styles.quantityRow}>
              <Pressable
                style={[
                  styles.qtyButton,
                  quantity <= 1
                    ? styles.qtyButtonDisabled
                    : { borderColor: "#d1d5db" },
                ]}
                onPress={decrementQty}
                disabled={quantity <= 1}
              >
                <Ionicons
                  name="remove"
                  size={18}
                  color={quantity <= 1 ? "#d1d5db" : "#374151"}
                />
              </Pressable>
              <Text style={styles.qtyText}>{quantity}</Text>
              <Pressable
                style={[styles.qtyButtonPlus, { backgroundColor: themeColor }]}
                onPress={incrementQty}
              >
                <Ionicons name="add" size={18} color="#fff" />
              </Pressable>
            </View>

            {/* Add to Cart button */}
            <Pressable
              style={[
                styles.addButton,
                { backgroundColor: themeColor },
                !canAddToCart && { opacity: 0.5 },
              ]}
              onPress={handleAddToCart}
              disabled={!canAddToCart}
            >
              <Text style={styles.addButtonLabel}>
                {isEditing ? "Update Cart" : "Add to Cart"}
              </Text>
              <View style={styles.addButtonPriceBadge}>
                <Text style={styles.addButtonPrice}>
                  {currencySymbol} {displayPrice.toFixed(0)}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  backdrop: {
    display: "none",
  },
  sheet: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollContent: {
    paddingBottom: 8,
  },

  // ── Image ──
  imageContainer: {
    position: "relative",
  },
  image: {
    width: "100%",
    height: 260,
  },
  noImageHeader: {
    position: "relative",
  },
  imagePlaceholder: {
    width: "100%",
    height: 200,
    alignItems: "center",
    justifyContent: "center",
  },
  closeButton: {
    position: "absolute",
    top: 12,
    left: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },

  // ── Info ──
  infoSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  name: {
    flex: 1,
    fontSize: 19,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: 0.3,
  },
  menuBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  menuBadgeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  description: {
    fontSize: 13,
    color: "#6b7280",
    lineHeight: 19,
    marginTop: 6,
  },

  // ── Variants ──
  variantsSection: {
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  variantsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  variantsHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  variantsTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  variantsCount: {
    fontSize: 13,
    color: "#6b7280",
  },
  variantsHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  requiredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  requiredText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  variantsList: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  variantRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  variantLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#d1d5db",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  variantName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#111827",
  },
  variantPrice: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },

  // ── Special Requests ──
  specialSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  specialTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  specialSubtitle: {
    fontSize: 11,
    color: "#9ca3af",
    marginBottom: 10,
    lineHeight: 15,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 14,
    padding: 12,
    fontSize: 14,
    color: "#374151",
    minHeight: 68,
  },

  // ── Footer ──
  footer: {
    borderTopWidth: 1,
    borderTopColor: "#f3f4f6",
    backgroundColor: "#fff",
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 12,
  },
  qtyButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyButtonDisabled: {
    borderColor: "#e5e7eb",
  },
  qtyButtonPlus: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    minWidth: 30,
    textAlign: "center",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  addButtonLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  addButtonPriceBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  addButtonPrice: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
});
