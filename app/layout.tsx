import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Lamborghini Ride Video Generator',
  description: 'Create a stylized video of a boy driving a Lamborghini.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
