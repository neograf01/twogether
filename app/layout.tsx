import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Twogether",
  description: "Un espacio para compartir momentos, sorpresas y recuerdos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
