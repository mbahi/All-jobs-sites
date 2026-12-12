export const metadata = { title: 'Job Match NG' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#0d0f13', color: '#e6e8eb', fontFamily: 'system-ui, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
