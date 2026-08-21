import type { Metadata } from "next";
import AccountLayout from "@/components/account/AccountLayout";
import AccountOrderDetailView from "@/components/account/AccountOrderDetailView";

interface AccountOrderDetailPageProps {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({
  params,
}: AccountOrderDetailPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return {
    title: `Order ${orderNumber} — Brandname`,
    description: "View your order details",
  };
}

export default async function AccountOrderDetailPage({
  params,
}: AccountOrderDetailPageProps) {
  const { orderNumber } = await params;
  return (
    <AccountLayout>
      <AccountOrderDetailView orderNumber={orderNumber} />
    </AccountLayout>
  );
}
