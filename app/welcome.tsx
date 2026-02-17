import { useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ImageBackground,
  Pressable,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../context/StoreContext";

const { width } = Dimensions.get("window");
const CARD_WIDTH = Math.min(width * 0.88, 440);

// ── Animated Order Option Card ──
type OrderOption = {
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  onPress: () => void;
  themeColor: string;
  animValue: Animated.Value;
  direction: "left" | "right";
};

function OrderOptionCard({
  title,
  subtitle,
  icon,
  onPress,
  themeColor,
  animValue,
  direction,
}: OrderOption) {
  const translateX = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [direction === "left" ? -40 : 40, 0],
  });

  return (
    <Animated.View style={{ opacity: animValue, transform: [{ translateX }] }}>
      <Pressable
        style={({ pressed }) => [
          styles.optionCard,
          pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
        ]}
        onPress={onPress}
      >
        <View style={[styles.optionIconBox, { backgroundColor: themeColor }]}>
          <MaterialCommunityIcons name={icon} size={24} color="#fff" />
        </View>
        <View style={styles.optionTextContainer}>
          <Text style={styles.optionTitle}>{title}</Text>
          <Text style={styles.optionSubtitle}>{subtitle}</Text>
        </View>
        <View style={styles.arrowCircle}>
          <Ionicons name="chevron-forward" size={16} color="#fff" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const { config, isLoading, themeColor } = useStore();
  const insets = useSafeAreaInsets();

  // ── Staggered animation values (matching website timings) ──
  const cardScale = useRef(new Animated.Value(0.8)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const welcomeAnim = useRef(new Animated.Value(0)).current; // "Welcome to"
  const nameAnim = useRef(new Animated.Value(0)).current; // Store name
  const descAnim = useRef(new Animated.Value(0)).current; // Description
  const badgeAnim = useRef(new Animated.Value(0)).current; // Open/Closed badge
  const questionAnim = useRef(new Animated.Value(0)).current; // "How would you..."
  const takeawayAnim = useRef(new Animated.Value(0)).current; // Takeaway button
  const deliveryAnim = useRef(new Animated.Value(0)).current; // Delivery button
  const footerAnim = useRef(new Animated.Value(0)).current; // Powered by

  useEffect(() => {
    // Fade-in-up helper
    const fadeInUp = (anim: Animated.Value, delay: number) =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        delay,
        useNativeDriver: true,
      });

    Animated.parallel([
      // Card scale-up (0ms)
      Animated.parallel([
        Animated.spring(cardScale, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),

      // Logo bounce (200ms delay)
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.spring(logoScale, {
            toValue: 1,
            friction: 4,
            tension: 50,
            useNativeDriver: true,
          }),
          Animated.timing(logoRotate, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Staggered fade-in-up elements
      fadeInUp(welcomeAnim, 400),
      fadeInUp(nameAnim, 500),
      fadeInUp(descAnim, 600),
      fadeInUp(badgeAnim, 700),
      fadeInUp(questionAnim, 800),

      // Slide-in buttons
      fadeInUp(takeawayAnim, 900),
      fadeInUp(deliveryAnim, 1000),

      // Footer
      fadeInUp(footerAnim, 1200),
    ]).start();
  }, []);

  const handleTakeaway = () => {
    router.push({ pathname: "/menu", params: { orderType: "takeaway" } });
  };

  const handleDelivery = () => {
    router.push({ pathname: "/menu", params: { orderType: "delivery" } });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={themeColor} />
      </View>
    );
  }

  // ── Data from store config (with fallbacks) ──
  const coverSource = config?.cover_image_url
    ? { uri: config.cover_image_url }
    : require("../assets/images/cover-image.png");

  const logoSource = config?.logo_url
    ? { uri: config.logo_url }
    : require("../assets/images/logo.png");

  const storeName = config?.store_name || "Foodies Cafe";
  const description = config?.description || null;
  const isOpen = config?.is_store_open ?? true;
  const allowTakeaway = config?.allow_takeaway ?? true;
  const allowDelivery = config?.allow_delivery ?? true;

  // ── Logo animation interpolations ──
  const logoRotateInterpolate = logoRotate.interpolate({
    inputRange: [0, 0.3, 0.5, 0.7, 1],
    outputRange: ["-180deg", "10deg", "-5deg", "3deg", "0deg"],
  });

  // ── Fade-in-up transform helper ──
  const fadeUpStyle = (anim: Animated.Value) => ({
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0],
        }),
      },
    ],
  });

  // ── Background content ──
  const backgroundContent = (
    <>
      {/* Dark overlay */}
      <View style={styles.overlay} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Main Card ── */}
        <Animated.View
          style={[
            styles.card,
            {
              opacity: cardOpacity,
              transform: [{ scale: cardScale }],
            },
          ]}
        >
          {/* Logo */}
          <Animated.View
            style={[
              styles.logoWrapper,
              {
                transform: [
                  { scale: logoScale },
                  { rotate: logoRotateInterpolate },
                ],
              },
            ]}
          >
            <Image
              source={logoSource}
              style={styles.logo}
              resizeMode="cover"
            />
          </Animated.View>

          {/* Welcome to */}
          <Animated.Text style={[styles.welcomeLabel, fadeUpStyle(welcomeAnim)]}>
            Welcome to
          </Animated.Text>

          {/* Store name */}
          <Animated.Text style={[styles.storeName, fadeUpStyle(nameAnim)]}>
            {storeName}
          </Animated.Text>

          {/* Description */}
          {description && (
            <Animated.Text style={[styles.description, fadeUpStyle(descAnim)]}>
              {description}
            </Animated.Text>
          )}

          {/* Open/Closed badge */}
          <Animated.View
            style={[
              styles.badge,
              { backgroundColor: isOpen ? "#10b981" : "#ef4444" },
              fadeUpStyle(badgeAnim),
            ]}
          >
            <Ionicons name="time-outline" size={14} color="#fff" />
            <Text style={styles.badgeText}>
              {isOpen ? "Open Now" : "Closed"}
            </Text>
          </Animated.View>

          {/* Order section */}
          {isOpen ? (
            <>
              <Animated.Text
                style={[styles.question, fadeUpStyle(questionAnim)]}
              >
                How would you like to order?
              </Animated.Text>

              <View style={styles.optionsContainer}>
                {allowTakeaway && (
                  <OrderOptionCard
                    title="Takeaway"
                    subtitle="Order & pick up at your convenience"
                    icon="package-variant-closed"
                    onPress={handleTakeaway}
                    themeColor={themeColor}
                    animValue={takeawayAnim}
                    direction="left"
                  />
                )}
                {allowDelivery && (
                  <OrderOptionCard
                    title="Delivery"
                    subtitle="We'll deliver fresh to your doorstep"
                    icon="truck-delivery"
                    onPress={handleDelivery}
                    themeColor={themeColor}
                    animValue={deliveryAnim}
                    direction="right"
                  />
                )}
              </View>
            </>
          ) : (
            <Animated.Text
              style={[styles.closedText, fadeUpStyle(questionAnim)]}
            >
              We're currently closed. Please check back during our opening
              hours.
            </Animated.Text>
          )}
        </Animated.View>
      </ScrollView>

      {/* Footer */}
      <Animated.View style={[styles.footer, { bottom: 24 + insets.bottom }, fadeUpStyle(footerAnim)]}>
        <Text style={styles.footerText}>Powered by airoxlab</Text>
      </Animated.View>
    </>
  );

  // ── Render with cover image or gradient fallback ──
  return (
    <ImageBackground
      source={coverSource}
      style={styles.background}
      resizeMode="cover"
    >
      {backgroundContent}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  background: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.30)",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  // ── Card ──
  card: {
    width: CARD_WIDTH,
    backgroundColor: "rgba(249, 250, 251, 0.95)",
    borderRadius: 24,
    paddingTop: 28,
    paddingBottom: 28,
    paddingHorizontal: 20,
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
  },
  // ── Logo ──
  logoWrapper: {
    width: 80,
    height: 80,
    borderRadius: 18,
    backgroundColor: "#fff",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(229, 231, 235, 0.6)",
  },
  logo: {
    width: "100%",
    height: "100%",
  },
  // ── Text ──
  welcomeLabel: {
    fontSize: 13,
    color: "#6b7280",
    fontWeight: "500",
    marginBottom: 2,
  },
  storeName: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
    paddingHorizontal: 8,
  },
  description: {
    fontSize: 13,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  // ── Badge ──
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
    marginBottom: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  // ── Question ──
  question: {
    fontSize: 15,
    color: "#1f2937",
    fontWeight: "600",
    marginBottom: 14,
    textAlign: "center",
  },
  // ── Options ──
  optionsContainer: {
    width: "100%",
    gap: 10,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: "rgba(243, 244, 246, 1)",
  },
  optionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optionTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  optionSubtitle: {
    fontSize: 12,
    color: "#6b7280",
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#1f2937",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  // ── Closed ──
  closedText: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  // ── Footer ──
  footer: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
  },
  footerText: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.6)",
  },
});
