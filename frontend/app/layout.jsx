import FeedbackProvider from "@/components/Feedback";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

export const metadata = {
  title: "PromptToInvoice",
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider><FeedbackProvider>{children}</FeedbackProvider></AuthProvider>
      </body>
    </html>
  );
}
