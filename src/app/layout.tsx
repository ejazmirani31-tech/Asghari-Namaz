import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Amiri, Inter } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { FiqhProvider } from "@/contexts/FiqhContext";
import VoiceAssistant from "@/components/VoiceAssistant";

const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "اصغری نماز",
  description: "Islamic prayer learning application",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F1535",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ur" dir="rtl" className={`${nastaliq.variable} ${amiri.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[#0F1535] text-[#F4EFE6] antialiased">
        <LanguageProvider>
          <FiqhProvider>
            {children}
            <VoiceAssistant />
          </FiqhProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}