import { DM_Sans, Space_Grotesk } from "next/font/google";
import { ProgressProvider } from "../lib/progress";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata = {
  title: "Musée du Futur 2046",
  description:
    "Un musée virtuel des réalisations de l'humanité de 2006 à 2046 : visitez-le en 3D ou en vue classique accessible.",
};

export const viewport = { themeColor: "#0b1020" };

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${dmSans.variable} ${spaceGrotesk.variable}`}>
      <body><ProgressProvider>{children}</ProgressProvider></body>
    </html>
  );
}
