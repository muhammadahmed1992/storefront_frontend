import type { Metadata } from "next";
import AccountLayout from "@/components/account/AccountLayout";
import AccountOrdersView from "@/components/account/AccountOrdersView";

export const metadata: Metadata = {
  title: "My orders — Brandname",
  description: "View your Brandname order history",
};

export default function AccountOrdersPage() {
  return (
    <AccountLayout>
      <AccountOrdersView />
    </AccountLayout>
  );
}
