import { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  FlatList,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { Product, Category } from "../lib/types";

interface SearchModalProps {
  visible: boolean;
  onClose: () => void;
  products: Product[];
  categories: Category[];
  currencySymbol: string;
  themeColor: string;
  onSelectProduct: (product: Product) => void;
}

export default function SearchModal({
  visible,
  onClose,
  products,
  categories,
  currencySymbol,
  themeColor,
  onSelectProduct,
}: SearchModalProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    let result = products;

    if (selectedCategory) {
      result = result.filter((p) => p.category_id === selectedCategory);
    }

    if (query.trim()) {
      const search = query.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          (p.description && p.description.toLowerCase().includes(search))
      );
    }

    return result;
  }, [products, query, selectedCategory]);

  const handleSelect = (product: Product) => {
    onClose();
    setQuery("");
    setSelectedCategory(null);
    onSelectProduct(product);
  };

  const handleClose = () => {
    setQuery("");
    setSelectedCategory(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { paddingTop: insets.top || 48 }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor="#9ca3af"
              value={query}
              onChangeText={setQuery}
              autoFocus
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={20} color="#9ca3af" />
              </Pressable>
            )}
          </View>
          <Pressable style={styles.cancelBtn} onPress={handleClose}>
            <Text style={[styles.cancelText, { color: themeColor }]}>
              Cancel
            </Text>
          </Pressable>
        </View>

        {/* Category filters */}
        <View style={styles.categorySection}>
          <FlatList
            data={categories}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isActive = selectedCategory === item.id;
              return (
                <Pressable
                  style={[
                    styles.categoryPill,
                    isActive && { backgroundColor: themeColor },
                  ]}
                  onPress={() =>
                    setSelectedCategory(isActive ? null : item.id)
                  }
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      isActive && { color: "#fff" },
                    ]}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>

        {/* Results */}
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.resultsList, { paddingBottom: 24 + insets.bottom }]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={48} color="#d1d5db" />
              <Text style={styles.emptyText}>
                {query.trim()
                  ? "No products found"
                  : "Search for a product"}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.resultItem}
              onPress={() => handleSelect(item)}
            >
              {item.image_url ? (
                <Image
                  source={{ uri: item.image_url }}
                  style={styles.resultImage}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={[
                    styles.resultImagePlaceholder,
                    { backgroundColor: themeColor + "15" },
                  ]}
                >
                  <Ionicons
                    name="fast-food-outline"
                    size={20}
                    color={themeColor}
                  />
                </View>
              )}
              <View style={styles.resultInfo}>
                <Text style={styles.resultName} numberOfLines={1}>
                  {item.name}
                </Text>
                {item.description && (
                  <Text style={styles.resultDesc} numberOfLines={1}>
                    {item.description}
                  </Text>
                )}
              </View>
              <Text style={[styles.resultPrice, { color: themeColor }]}>
                {currencySymbol} {item.base_price.toFixed(0)}
              </Text>
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#1a1a2e",
  },
  cancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
  },
  categorySection: {
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  categoryList: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 14,
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
  },
  categoryPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },
  resultsList: {
    paddingHorizontal: 16,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  resultImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  resultImagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  resultInfo: {
    flex: 1,
    marginLeft: 12,
  },
  resultName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a2e",
  },
  resultDesc: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 2,
  },
  resultPrice: {
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 8,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    color: "#9ca3af",
  },
});
