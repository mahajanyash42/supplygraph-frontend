import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";

export const metadata = {
  title: "SupplyGraph",
  description: "Shut down a supplier and see which products it hits, then ask why. A Graph-RAG demo on a sample supply chain.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
