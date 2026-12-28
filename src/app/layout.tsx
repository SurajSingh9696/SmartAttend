import type { Metadata, Viewport } from 'next';
import { Manrope, Plus_Jakarta_Sans, Newsreader, JetBrains_Mono } from 'next/font/google';
import '@/styles/globals.css';
import { Toaster } from 'react-hot-toast';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SmartAttend — Institutional Attendance & Verification Platform',
  description: 'Multi-layer, fraud-resistant automated attendance platform for universities and colleges.',
  keywords: 'attendance, smart attendance, university, automated, fraud detection, verification',
  icons: {
    icon: '/logo.jpg',
    shortcut: '/logo.jpg',
    apple: '/logo.jpg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${plusJakarta.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Anti-flash: read saved theme BEFORE React hydrates to avoid flicker */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('sa-theme');var theme=t==='light'||t==='dark'?t:'dark';document.documentElement.setAttribute('data-theme',theme);}catch(e){}})();`,
          }}
        />
      </head>
      <body className={manrope.className}>
        {children}
        <Toaster
          position="top-right"
          gutter={10}
          toastOptions={{
            duration: 3800,
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: 500,
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
              padding: '0.75rem 1rem',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#ffffff',
              },
            },
            error: {
              iconTheme: {
                primary: '#e11d48',
                secondary: '#ffffff',
              },
            },
          }}
        />
      </body>
    </html>
  );
}
