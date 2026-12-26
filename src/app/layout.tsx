import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Manrope } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME } from "@/constants/site";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-manrope",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: "400",
  display: "swap",
  variable: "--font-hind-siliguri",
});

export const metadata: Metadata = {
  applicationName: SITE_NAME,
  title: {
    default: `${SITE_NAME}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#073b31",
  colorScheme: "light",
};

const themeBootstrap = `
  (() => {
    try {
      const saved = localStorage.getItem("sellkoro-theme");
      const mode = saved === "light" || saved === "dark"
        ? saved
        : (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      document.documentElement.dataset.theme = mode === "dark" ? "sellkoro-dark" : "sellkoro";
    } catch {
      document.documentElement.dataset.theme = "sellkoro";
    }
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="sellkoro" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body
        className={`${manrope.variable} ${hindSiliguri.variable} antialiased`}
      >
        <ThemeProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
