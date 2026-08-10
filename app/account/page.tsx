import type { Metadata } from "next";
import AccountView from "@/components/account/AccountView";

export const metadata: Metadata = {
  title: "My account — Brandname",
  description: "Your Brandname account profile",
};

export default function AccountPage() {
  return <AccountView />;
}
