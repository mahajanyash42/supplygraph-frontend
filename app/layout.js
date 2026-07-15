export const metadata = {
  title: "SupplyGraph",
  description: "Graph-RAG for supply chain risk reasoning",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#0f172a" }}>
        {children}
      </body>
    </html>
  );
}
