// Native Android speech recognition bridge. Sets window.__nativeVoice only
// when the platform is native and the MobileVoice plugin is available and the
// device has a speech recognition service. The shared web UI checks for this
// object when the browser Web Speech API is missing (Android WebView).
import { Capacitor, registerPlugin } from "@capacitor/core";

type MobileVoicePlugin = {
  isAvailable: () => Promise<{ available: boolean }>;
  start: (options: { lang: string }) => Promise<{ text?: string }>;
  stop: () => Promise<void>;
};

const MobileVoice = registerPlugin<MobileVoicePlugin>("MobileVoice");

export async function installNativeVoice(): Promise<void> {
  try {
    if (!Capacitor.isNativePlatform()) return;
    // In the Android WebView the browser speech API is not dependable, so use
    // the native plugin only and show the clear fallback message otherwise.
    (window as any).__nativeSpeechOnly = true;
    if (!Capacitor.isPluginAvailable("MobileVoice")) return;
    const status = await MobileVoice.isAvailable();
    if (!status?.available) return;
    (window as any).__nativeVoice = {
      start: async (lang: string) => {
        const result = await MobileVoice.start({ lang });
        return String(result?.text || "");
      },
      stop: () => {
        try {
          void MobileVoice.stop();
        } catch {
          // No active recognition.
        }
      },
    };
  } catch {
    // Keep the browser behaviour when the plugin is not present.
  }
}
