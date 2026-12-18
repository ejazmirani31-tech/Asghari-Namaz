import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { initDb } from "./offline/db";
import { installFetchShim } from "./offline/api";
import { installOfflineFiles } from "./offline/files";
import { navigate } from "./router-state";
import App from "./routes";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { FiqhProvider } from "@/contexts/FiqhContext";
import VoiceAssistant from "@/components/VoiceAssistant";
import { installNativeVoice } from "./nativeVoice";

async function setupBackButton() {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return;
    const { App: NativeApp } = await import("@capacitor/app");
    await NativeApp.addListener("backButton", () => {
      const path = window.location.pathname.replace(/\/+$/, "") || "/";
      // Go back inside the app first. On the home screen, send the app to the
      // background instead of closing it, so a stray tap cannot lose the place.
      if (path !== "/") {
        if (window.history.length > 1) window.history.back();
        else navigate("/", true);
      } else {
        void NativeApp.minimizeApp();
      }
    });
  } catch {
    // Browser preview has no native back button.
  }
}

// The Home page asks for GPS to look up prayer times. In the Android WebView
// this request arrives before Capacitor's permission launcher is registered and
// crashes the app. The app does not ask for location permission, so answer the
// request as denied; the Home page then uses its default city coordinates.
async function disableNativeGeolocation() {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return;
    const denied = (
      _success?: PositionCallback | null,
      failure?: PositionErrorCallback | null,
    ) => {
      setTimeout(() => {
        failure?.({
          code: 1,
          message: "Location is not available in this app",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError);
      }, 0);
    };
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition: denied, watchPosition: denied, clearWatch: () => {} },
    });
  } catch {
    // Browser preview keeps the normal browser geolocation.
  }
}

async function boot() {
  installFetchShim();
  installOfflineFiles();
  const root = createRoot(document.getElementById("root")!);
  try {
    await initDb();
  } catch (error) {
    console.error("offline database failed", error);
    root.render(
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg px-6 text-center">
        <p className="text-lg text-gold">آف لائن ڈیٹا لوڈ نہیں ہو سکا</p>
        <p className="text-xs text-muted">ایپ دوبارہ کھولیں۔</p>
      </div>,
    );
    return;
  }
  await disableNativeGeolocation();
  await installNativeVoice();
  await setupBackButton();
  root.render(
    <React.StrictMode>
      <LanguageProvider>
        <FiqhProvider>
          <App />
          <VoiceAssistant />
        </FiqhProvider>
      </LanguageProvider>
    </React.StrictMode>,
  );
}

void boot();
