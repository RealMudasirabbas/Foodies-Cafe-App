import { View, Text, Image, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Product } from "../lib/types";

interface ProductCardProps {
  product: Product;
  currencySymbol: string;
  themeColor: string;
  cartQuantity?: number;
  onPress: () => void;
  onAddToCart: () => void;
}

export default function ProductCard({
  product,
  currencySymbol,
  themeColor,
  cartQuantity = 0,
  onPress,
  onAddToCart,
}: ProductCardProps) {
  const hasDiscount = (product.discount_percentage ?? 0) > 0;
  const discountedPrice = hasDiscount
    ? product.base_price * (1 - (product.discount_percentage! / 100))
    : product.base_price;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
      ]}
      onPress={onPress}
    >
      {/* Product image */}
      <View style={styles.imageContainer}>
        {product.image_url ? (
          <Image
            source={{ uri: product.image_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: themeColor + "20" }]}>
            <Ionicons name="fast-food-outline" size={32} color={themeColor} />
          </View>
        )}

        {/* Discount badge */}
        {hasDiscount && (
          <View style={[styles.discountBadge, { backgroundColor: themeColor }]}>
            <Text style={styles.discountText}>
              {product.discount_percentage}% OFF
            </Text>
          </View>
        )}

        {/* Cart quantity badge */}
        {cartQuantity > 0 && (
          <View style={[styles.cartBadge, { backgroundColor: themeColor }]}>
            <Text style={styles.cartBadgeText}>{cartQuantity}</Text>
          </View>
        )}
      </View>

      {/* Product info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        {product.description && (
          <Text style={styles.description} numberOfLines={2}>
            {product.description}
          </Text>
        )}

        <View style={styles.priceRow}>
          <View style={styles.priceContainer}>
            <Text style={styles.price}>
              {currencySymbol} {discountedPrice.toFixed(0)}
            </Text>
            {hasDiscount && (
              <Text style={styles.originalPrice}>
                {currencySymbol} {product.base_price.toFixed(0)}
              </Text>
            )}
          </View>

          <Pressable
            style={[styles.addButton, { backgroundColor: themeColor }]}
            onPress={(e) => {
              e.stopPropagation();
              onAddToCart();
            }}
          >
            <Ionicons name="add" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    marginBottom: 12,
  },
  imageContainer: {
    position: "relative",
    height: 140,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  discountBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  cartBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  info: {
    padding: 12,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a2e",
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    color: "#6b7280",
    lineHeight: 16,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  originalPrice: {
    fontSize: 12,
    color: "#9ca3af",
    textDecorationLine: "line-through",
  },
  addButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
