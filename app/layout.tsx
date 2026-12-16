import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FOCUS — SOP Execution & Proof Vault',
  description: 'SAP GUI style SOP Focus Studio, Blueprint Builder & Proof Vault',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/focus-logo.png?v=2',
    shortcut: '/focus-logo.png?v=2',
    apple: '/focus-logo.png?v=2',
  },
};

export const viewport: Viewport = {
  themeColor: '#B4CCE3',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}