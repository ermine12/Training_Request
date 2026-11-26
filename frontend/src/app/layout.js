import './globals.css';

export const metadata = {
  title: 'Space Science & Geospatial Institute | SSGI',
  description: 'A global network of high-precision technological training, space administration, and advanced mapping capabilities.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
