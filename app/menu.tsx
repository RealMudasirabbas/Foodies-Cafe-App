import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Pressable,
  Dimensions,
  StatusBar,
  Alert,
  ViewToken,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useStore } from "../context/StoreContext";
import { useCart } from "../context/CartContext";
import { useCustomer } from "../context/CustomerContext";
import { getCategories, getProducts, getDeals, getAllCategories, getAllProducts } from "../lib/api";
import type { Category, Product, Deal, OrderType } from "../lib/types";
import ImageSlider from "../components/ImageSlider";
import CategoryTabs from "../components/CategoryTabs";
import ProductCard from "../components/ProductCard";
import ProductDetailModal from "../components/ProductDetailModal";
import CartSheet from "../components/CartSheet";
import SearchModal from "../components/SearchModal";
import LoginModal from "../components/LoginModal";
import DrawerMenu from "../components/DrawerMenu";
import MyOrdersModal from "../components/MyOrdersModal";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const COLUMN_COUNT = SCREEN_WIDTH > 600 ? 3 : 2;
const CARD_GAP = 12;
const CARD_WIDTH =
  (SCREEN_WIDTH - 32 - CARD_GAP * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

type ListItem =
  | { type: "header"; category: Category; productCount: number; id: string }
  | { type: "row"; products: Product[]; id: string; categoryId: string };

export default function MenuScreen() {
  const { orderType } = useLocalSearchParams<{ orderType: string }>();
  const insets = useSafeAreaInsets();
  const { config, themeColor, currencySymbol } = useStore();
  const { cart, addToCart } = useCart();
  const { customer, logout } = useCustomer();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginMode, setLoginMode] = useState<"login" | "register">("login");
  const [showDrawer, setShowDrawer] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  // Refs
  const flatListRef = useRef<FlatList<ListItem>>(null);
  const isManualScroll = useRef(false);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const userId = config?.user_id;
        console.log("Menu: loading data, user_id =", userId);
        if (userId) {
          const [cats, prods, dls] = await Promise.all([
            getCategories(userId),
            getProducts(userId),
            getDeals(userId),
          ]);
          console.log("Menu: got", cats.length, "categories,", prods.length, "products,", dls.length, "deals");
          setCategories(cats);
          setProducts(prods);
          setDeals(dls);
          if (cats.length > 0) {
            setActiveCategory(cats[0].id);
          }
        } else {
          const [cats, prods] = await Promise.all([
            getAllCategories(),
            getAllProducts(),
          ]);
          console.log("Menu (fallback): got", cats.length, "categories,", prods.length, "products");
          setCategories(cats);
          setProducts(prods);
          if (cats.length > 0) {
            setActiveCategory(cats[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load menu data:", err);
      }
      setIsLoading(false);
    };

    loadData();
  }, [config]);

  // Build flat list data: category headers + product rows (chunked by COLUMN_COUNT)
  const listData = useMemo<ListItem[]>(() => {
    const data: ListItem[] = [];
    for (const cat of categories) {
      const catProducts = products.filter((p) => p.category_id === cat.id);
      if (catProducts.length === 0) continue;
      data.push({
        type: "header",
        category: cat,
        productCount: catProducts.length,
        id: `header-${cat.id}`,
      });
      for (let i = 0; i < catProducts.length; i += COLUMN_COUNT) {
        data.push({
          type: "row",
          products: catProducts.slice(i, i + COLUMN_COUNT),
          id: `row-${cat.id}-${i}`,
          categoryId: cat.id,
        });
      }
    }
    return data;
  }, [categories, products]);

  // Map category id -> header index for scrollToIndex
  const headerIndices = useMemo(() => {
    const map: Record<string, number> = {};
    listData.forEach((item, index) => {
      if (item.type === "header") {
        map[item.category.id] = index;
      }
    });
    return map;
  }, [listData]);

  // Get cart quantity for a product
  const getCartQuantity = useCallback(
    (productId: string) => {
      return cart.items
        .filter((item) => item.product.id === productId)
        .reduce((sum, item) => sum + item.quantity, 0);
    },
    [cart.items]
  );

  const totalCartItems = cart.items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      addToCart({ product, quantity: 1 });
    },
    [addToCart]
  );

  // Scroll-spy: update active category based on topmost visible item
  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 0,
  }).current;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (isManualScroll.current || viewableItems.length === 0) return;
      const firstItem = viewableItems[0].item as ListItem;
      const categoryId =
        firstItem.type === "header"
          ? firstItem.category.id
          : firstItem.categoryId;
      setActiveCategory(categoryId);
    }
  ).current;

  // Handle category tab press — scroll to that section
  const handleCategorySelect = useCallback(
    (categoryId: string) => {
      setActiveCategory(categoryId);
      const index = headerIndices[categoryId];
      if (index !== undefined && flatListRef.current) {
        isManualScroll.current = true;
        flatListRef.current.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0,
        });
        setTimeout(() => {
          isManualScroll.current = false;
        }, 500);
      }
    },
    [headerIndices]
  );

  // Fallback if scrollToIndex targets an unmeasured item
  const onScrollToIndexFailed = useCallback(
    (info: {
      index: number;
      highestMeasuredFrameIndex: number;
      averageItemLength: number;
    }) => {
      flatListRef.current?.scrollToOffset({
        offset: info.averageItemLength * info.index,
        animated: true,
      });
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: info.index,
          animated: true,
          viewPosition: 0,
        });
      }, 200);
    },
    []
  );

  // Render each list item (header or product row)
  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === "header") {
        return (
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryTitle}>{item.category.name}</Text>
            <Text style={styles.productCount}>{item.productCount} items</Text>
          </View>
        );
      }

      return (
        <View style={styles.row}>
          {item.products.map((product) => (
            <View key={product.id} style={{ width: CARD_WIDTH }}>
              <ProductCard
                product={product}
                currencySymbol={currencySymbol}
                themeColor={themeColor}
                cartQuantity={getCartQuantity(product.id)}
                onPress={() => setSelectedProduct(product)}
                onAddToCart={() => handleQuickAdd(product)}
              />
            </View>
          ))}
        </View>
      );
    },
    [currencySymbol, themeColor, getCartQuantity, handleQuickAdd]
  );

  const keyExtractor = useCallback((item: ListItem) => item.id, []);

  // List header (image slider)
  const ListHeader = useMemo(
    () =>
      config?.slider_images && config.slider_images.length > 0 ? (
        <ImageSlider images={config.slider_images} height={180} />
      ) : null,
    [config?.slider_images]
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={themeColor} />
        <Text style={styles.loadingText}>Loading menu...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Top navbar */}
      <View style={[styles.navbar, { paddingTop: insets.top || 48 }]}>
        <Pressable onPress={() => setShowDrawer(true)} style={styles.navButton}>
          <Ionicons name="menu" size={24} color="#1a1a2e" />
        </Pressable>

        <Text style={styles.navTitle} numberOfLines={1}>
          {config?.store_name || "Menu"}
        </Text>

        <Pressable onPress={() => setShowSearch(true)} style={styles.navButton}>
          <Ionicons name="search-outline" size={22} color="#1a1a2e" />
        </Pressable>
      </View>

      {/* Sticky category tabs */}
      {categories.length > 0 && (
        <CategoryTabs
          categories={categories}
          activeId={activeCategory}
          onSelect={handleCategorySelect}
          themeColor={themeColor}
        />
      )}

      {/* Virtualized product list */}
      <FlatList
        ref={flatListRef}
        data={listData}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No products available</Text>
          </View>
        }
        ListFooterComponent={<View style={{ height: 100 }} />}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScrollToIndexFailed={onScrollToIndexFailed}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        removeClippedSubviews
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={10}
      />

      {/* Floating cart button */}
      {totalCartItems > 0 && (
        <Pressable
          style={[styles.cartFab, { backgroundColor: themeColor, bottom: 24 + insets.bottom }]}
          onPress={() => setShowCart(true)}
        >
          <View style={styles.cartFabContent}>
            <Ionicons name="cart" size={22} color="#fff" />
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{totalCartItems}</Text>
            </View>
          </View>
          <Text style={styles.cartFabText}>
            {currencySymbol} {cart.total.toFixed(0)}
          </Text>
        </Pressable>
      )}

      {/* Modals */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          visible={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          currencySymbol={currencySymbol}
          themeColor={themeColor}
        />
      )}

      <CartSheet
        visible={showCart}
        onClose={() => setShowCart(false)}
        orderType={(orderType as OrderType) || "takeaway"}
        currencySymbol={currencySymbol}
        themeColor={themeColor}
        onOpenLogin={() => {
          setLoginMode("login");
          setShowLogin(true);
        }}
      />

      <SearchModal
        visible={showSearch}
        onClose={() => setShowSearch(false)}
        products={products}
        categories={categories}
        currencySymbol={currencySymbol}
        themeColor={themeColor}
        onSelectProduct={setSelectedProduct}
      />

      <LoginModal
        visible={showLogin}
        onClose={() => setShowLogin(false)}
        themeColor={themeColor}
        initialMode={loginMode}
      />

      <DrawerMenu
        visible={showDrawer}
        onClose={() => setShowDrawer(false)}
        themeColor={themeColor}
        customer={customer}
        onLogin={() => {
          setLoginMode("login");
          setShowLogin(true);
        }}
        onRegister={() => {
          setLoginMode("register");
          setShowLogin(true);
        }}
        onMyOrders={() => setShowOrders(true)}
        onLogout={() => {
          Alert.alert("Logout", "Are you sure you want to logout?", [
            { text: "Cancel", style: "cancel" },
            { text: "Logout", style: "destructive", onPress: logout },
          ]);
        }}
      />

      {customer && (
        <MyOrdersModal
          visible={showOrders}
          onClose={() => setShowOrders(false)}
          customerId={customer.id}
          currencySymbol={currencySymbol}
          themeColor={themeColor}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    color: "#6b7280",
  },
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a2e",
    textAlign: "center",
    marginHorizontal: 8,
  },
  listContent: {
    paddingBottom: 0,
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: CARD_GAP,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  categoryTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a2e",
  },
  productCount: {
    fontSize: 13,
    color: "#9ca3af",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    color: "#9ca3af",
  },
  cartFab: {
    position: "absolute",
    bottom: 24,
    left: 24,
    right: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 16,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  cartFabContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  cartBadge: {
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
    paddingHorizontal: 6,
  },
  cartBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  cartFabText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
