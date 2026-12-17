import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { initDb } from "./offline/db";
import { installFetchShim } from "./offline/api";
import { navigate } from "./router-state";
import App from "./routes";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { FiqhProvider } from "@/contexts/FiqhContext";
import VoiceAssistant from "@/components/VoiceAssistant";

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

async function boot() {
  installFetchShim();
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
