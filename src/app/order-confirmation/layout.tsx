import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order Confirmation | ORYVANE",
  robots: "noindex, follow",
};

export default function OrderConfirmationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
