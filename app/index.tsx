import { useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useStore } from "../context/StoreContext";

const { width } = Dimensions.get("window");

export default function SplashScreenView() {
  const { config, isLoading } = useStore();
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const hasNavigated = useRef(false);
  const animationDone = useRef(false);
  const configReady = useRef(false);

  const maybeNavigate = () => {
    if (animationDone.current && configReady.current && !hasNavigated.current) {
      hasNavigated.current = true;
      router.replace("/welcome");
    }
  };

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Hold on the completed splash for a moment before navigating
      setTimeout(() => {
        animationDone.current = true;
        maybeNavigate();
      }, 800);
    });
  }, []);

  // Navigate after both animation completes and store config loaded
  useEffect(() => {
    if (!isLoading) {
      configReady.current = true;
      maybeNavigate();
    }
  }, [isLoading]);

  // Determine logo source
  const logoSource = config?.logo_url
    ? { uri: config.logo_url }
    : require("../assets/images/logo.png");

  const storeName = config?.store_name || "BizPOS";
  const description = config?.description || "Point of Sale System";

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <Image source={logoSource} style={styles.logo} resizeMode="contain" />
      </Animated.View>

      <Animated.Text style={[styles.appName, { opacity: textOpacity }]}>
        {storeName}
      </Animated.Text>

      <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
        {description}
      </Animated.Text>

      {isLoading && (
        <ActivityIndicator
          size="small"
          color="#9ca3af"
          style={styles.loader}
        />
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>Powered by airoxlab</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  logoContainer: {
    width: width * 0.4,
    height: width * 0.4,
    borderRadius: 24,
    backgroundColor: "#fff",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logo: {
    width: "85%",
    height: "85%",
  },
  appName: {
    fontSize: 32,
    fontWeight: "700",
    color: "#1a1a2e",
    marginTop: 24,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    marginTop: 8,
  },
  loader: {
    marginTop: 24,
  },
  footer: {
    position: "absolute",
    bottom: 48,
  },
  footerText: {
    fontSize: 13,
    color: "#9ca3af",
  },
});
