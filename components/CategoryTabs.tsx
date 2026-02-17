import { useRef, useEffect, useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  LayoutChangeEvent,
} from "react-native";
import type { Category } from "../lib/types";

const SCREEN_WIDTH = Dimensions.get("window").width;

interface CategoryTabsProps {
  categories: Category[];
  activeId: string | null;
  onSelect: (id: string) => void;
  themeColor: string;
}

export default function CategoryTabs({
  categories,
  activeId,
  onSelect,
  themeColor,
}: CategoryTabsProps) {
  const scrollRef = useRef<ScrollView>(null);
  const tabLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const [layoutReady, setLayoutReady] = useState(false);

  const handleTabLayout = useCallback(
    (id: string, e: LayoutChangeEvent) => {
      const { x, width } = e.nativeEvent.layout;
      tabLayouts.current[id] = { x, width };
      // Mark ready once all tabs have reported layout
      if (Object.keys(tabLayouts.current).length === categories.length) {
        setLayoutReady(true);
      }
    },
    [categories.length]
  );

  // Scroll to center the active tab
  useEffect(() => {
    if (!activeId || !layoutReady) return;
    const layout = tabLayouts.current[activeId];
    if (layout && scrollRef.current) {
      // Center the tab in the scroll view
      const scrollX = layout.x - SCREEN_WIDTH / 2 + layout.width / 2;
      scrollRef.current.scrollTo({
        x: Math.max(0, scrollX),
        animated: true,
      });
    }
  }, [activeId, layoutReady]);

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {categories.map((category) => {
          const isActive = category.id === activeId;
          return (
            <Pressable
              key={category.id}
              onPress={() => onSelect(category.id)}
              onLayout={(e) => handleTabLayout(category.id, e)}
              style={[
                styles.tab,
                isActive && { backgroundColor: themeColor },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  isActive && styles.tabTextActive,
                ]}
                numberOfLines={1}
              >
                {category.name}
              </Text>
              {category.product_count !== undefined && category.product_count > 0 && (
                <View
                  style={[
                    styles.countBadge,
                    isActive && { backgroundColor: "rgba(255,255,255,0.3)" },
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      isActive && { color: "#fff" },
                    ]}
                  >
                    {category.product_count}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    gap: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  tabTextActive: {
    color: "#fff",
  },
  countBadge: {
    backgroundColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: "center",
  },
  countText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6b7280",
  },
});
