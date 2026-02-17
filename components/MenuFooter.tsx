import { View, Text, Image, StyleSheet, Pressable, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { StoreConfig } from "../lib/types";

interface MenuFooterProps {
  config: StoreConfig | null;
}

export default function MenuFooter({ config }: MenuFooterProps) {
  if (!config) return null;

  const currentYear = new Date().getFullYear();
  const footerBgColor = config.footer_bg_color || "#243B6A";
  const footerTextColor = config.footer_text_color || "#FFFFFF";

  // Location
  const locationParts = [config.city, config.state, config.country].filter(Boolean);
  const location = locationParts.join(", ");

  // Opening hours
  const openingHours =
    config.opening_time && config.closing_time
      ? `${config.opening_time} - ${config.closing_time}`
      : null;

  // Logo source
  const logoSource = config.logo_url
    ? { uri: config.logo_url }
    : require("../assets/images/logo.png");

  // Social links
  const socialLinks = [
    config.facebook_url ? { icon: "logo-facebook" as const, url: config.facebook_url } : null,
    config.instagram_url ? { icon: "logo-instagram" as const, url: config.instagram_url } : null,
    config.twitter_url ? { icon: "logo-twitter" as const, url: config.twitter_url } : null,
    config.tiktok_url ? { icon: "logo-tiktok" as const, url: config.tiktok_url } : null,
  ].filter(Boolean) as { icon: "logo-facebook" | "logo-instagram" | "logo-twitter" | "logo-tiktok"; url: string }[];

  // Policy links
  const policyLinks = [
    { label: "Terms & Conditions", content: config.terms_conditions_content, url: config.terms_conditions_url },
    { label: "Privacy Policy", content: config.privacy_policy_content, url: config.privacy_policy_url },
    { label: "Refund Policy", content: config.refund_policy_content, url: config.refund_policy_url },
  ];

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  const textFaded = { color: footerTextColor, opacity: 0.7 };
  const textBright = { color: footerTextColor };

  return (
    <View style={[styles.container, { backgroundColor: footerBgColor }]}>
      {/* ── Row 1: Store Info + Quick Links ── */}
      <View style={styles.topRow}>
        {/* Store Info */}
        <View style={styles.storeInfoCol}>
          <View style={[styles.logoBox, { backgroundColor: config.footer_logo_bg_color || "#fff" }]}>
            <Image source={logoSource} style={styles.logoImage} resizeMode="cover" />
          </View>
          <Text style={[styles.storeName, textBright]}>{config.store_name}</Text>
          {location ? (
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={14} color={footerTextColor} style={{ opacity: 0.6 }} />
              <Text style={[styles.infoText, textFaded]}>{location}</Text>
            </View>
          ) : null}
          {config.support_phone ? (
            <Pressable style={styles.infoRow} onPress={() => openLink(`tel:${config.support_phone}`)}>
              <Ionicons name="call-outline" size={14} color={footerTextColor} style={{ opacity: 0.6 }} />
              <Text style={[styles.infoText, textFaded]}>{config.support_phone}</Text>
            </Pressable>
          ) : null}
          {config.support_email ? (
            <Pressable style={styles.infoRow} onPress={() => openLink(`mailto:${config.support_email}`)}>
              <Ionicons name="mail-outline" size={14} color={footerTextColor} style={{ opacity: 0.6 }} />
              <Text style={[styles.infoText, textFaded]}>{config.support_email}</Text>
            </Pressable>
          ) : null}
          {openingHours ? (
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={14} color={footerTextColor} style={{ opacity: 0.6 }} />
              <Text style={[styles.infoText, textFaded]}>{openingHours}</Text>
            </View>
          ) : null}
        </View>

        {/* Quick Links + Policies */}
        <View style={styles.linksCol}>
          <Text style={[styles.sectionTitle, textBright]}>Quick Links</Text>
          <Pressable style={styles.linkItem}>
            <Text style={[styles.linkText, textFaded]}>Home</Text>
          </Pressable>
          <Pressable style={styles.linkItem}>
            <Text style={[styles.linkText, textFaded]}>Menu</Text>
          </Pressable>

          <Text style={[styles.sectionTitle, textBright, { marginTop: 18 }]}>Policies</Text>
          {policyLinks.map((link) => (
            <Pressable
              key={link.label}
              style={styles.linkItem}
              onPress={link.url ? () => openLink(link.url!) : undefined}
            >
              <Text style={[styles.linkText, textFaded, !link.content && !link.url && { opacity: 0.4 }]}>
                {link.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* ── Connect With Us ── */}
      <View style={styles.connectSection}>
        <Text style={[styles.sectionTitle, textBright]}>Connect With Us</Text>
        {socialLinks.length > 0 ? (
          <View style={styles.socialRow}>
            {socialLinks.map((social) => (
              <Pressable
                key={social.icon}
                style={[styles.socialButton, { backgroundColor: `${footerTextColor}20` }]}
                onPress={() => openLink(social.url)}
              >
                <Ionicons name={social.icon} size={20} color={footerTextColor} />
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={[styles.infoText, { color: footerTextColor, opacity: 0.4 }]}>
            No social links available
          </Text>
        )}
        {config.whatsapp_number ? (
          <Pressable
            style={styles.whatsappButton}
            onPress={() => openLink(`https://wa.me/${config.whatsapp_number!.replace(/\D/g, "")}`)}
          >
            <Ionicons name="logo-whatsapp" size={18} color="#fff" />
            <Text style={styles.whatsappText}>WhatsApp</Text>
          </Pressable>
        ) : null}
      </View>

      {/* ── Bottom Bar ── */}
      <View style={[styles.bottomBar, { borderTopColor: `${footerTextColor}20` }]}>
        <Text style={[styles.bottomText, textFaded]}>
          {currentYear} {config.store_name}. All rights reserved.
        </Text>
        <Text style={[styles.bottomText, textFaded]}>
          Powered by <Text style={[styles.bottomTextBold, textBright]}>Airoxlab</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
    paddingTop: 28,
    paddingBottom: 80,
  },
  topRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 20,
  },
  storeInfoCol: {
    flex: 1,
  },
  linksCol: {
    flex: 1,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 10,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  storeName: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 10,
  },
  linkItem: {
    marginBottom: 8,
  },
  linkText: {
    fontSize: 13,
  },
  connectSection: {
    paddingHorizontal: 20,
    marginTop: 22,
  },
  socialRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  socialButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  whatsappButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#25D366",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginTop: 12,
  },
  whatsappText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  bottomBar: {
    borderTopWidth: 1,
    marginTop: 24,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bottomText: {
    fontSize: 12,
  },
  bottomTextBold: {
    fontWeight: "700",
  },
});
