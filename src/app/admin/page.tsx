import type { Metadata } from "next";
import App from "@/components/admin/app/App";

export const metadata: Metadata = { title: "Spabi, pannello", robots: { index: false, follow: false }, appleWebApp: { capable: true, title: "Spabi", statusBarStyle: "default" } };

export default function AdminPage() {
  return <App />;
}
