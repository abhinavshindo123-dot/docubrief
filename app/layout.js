import "./globals.css";

export const metadata = {
  title: "DocuBrief — AI Document Summarizer",
  description:
    "Paste or upload a document and get a clear AI-generated summary in seconds.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-body antialiased">{children}</body>
    </html>
  );
}
