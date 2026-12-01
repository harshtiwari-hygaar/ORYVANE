import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shopping Bag | ORYVANE",
  robots: "noindex, follow",
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
