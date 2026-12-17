import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.asghari.namaz",
  appName: "Asghari Namaz",
  webDir: "dist",
  android: {
    allowMixedContent: false,
    backgroundColor: "#0F1535",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
