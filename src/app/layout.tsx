import type { Metadata } from "next";
import { Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/contexts/LanguageContext";
import VoiceAssistant from "@/components/VoiceAssistant";

const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Asghari Namaz",
  description: "Islamic prayer learning application",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ur" dir="rtl" className={nastaliq.variable}>
      <body className="min-h-screen bg-white text-slate-800 antialiased">
        <LanguageProvider>
          {children}
          <VoiceAssistant />
        </LanguageProvider>
      </body>
    </html>
  );
}
