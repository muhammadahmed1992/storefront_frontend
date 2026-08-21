"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import EmptyState from "@/components/ui/EmptyState";
import { UserIcon, ShieldCheck as ShieldIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectAuthInitializing,
  selectUserProfile,
} from "@/store/slices";
import { getDisplayName, logout } from "@/services/thunks/userThunks";
import { useRequireAuth } from "@/hooks/useRequireAuth";

function ProfileSkeleton() {
  return (
    <div aria-busy className="grid gap-6 animate-pulse">
      <div className="card p-6">
        <div className="mb-4 h-5 w-24 rounded bg-neutral-200" />
        <div className="space-y-3">
          <div className="h-4 w-3/4 rounded bg-neutral-200" />
          <div className="h-4 w-1/2 rounded bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}

/** Account page: /account — profile from GET /auth/me. */
export default function AccountView() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { initializing, resolved, isAuthenticated } = useRequireAuth("/account");
  const authInitializing = useAppSelector(selectAuthInitializing);
  const { data: profile } = useAppSelector(selectUserProfile);

  const signOut = async () => {
    await dispatch(logout());
    router.push("/");
  };

  const loading = authInitializing || initializing || !resolved;

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!isAuthenticated || !profile) {
    return (
      <EmptyState
        icon={<UserIcon />}
        title="You are not signed in"
        message="Sign in to see your profile and manage your account."
        ctaLabel="Sign in"
        ctaHref="/signin?next=/account"
      />
    );
  }

  return (
    <div className="grid gap-6">
      {/* Profile Information */}
      <div className="card overflow-hidden">
        <div className="border-b bg-neutral-50 px-6 py-4">
          <h4>Profile Information</h4>
        </div>
        <dl className="divide-y">
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <dt className="text-sm font-medium text-secondary">Full name</dt>
            <dd className="text-sm font-semibold">{getDisplayName(profile)}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <dt className="text-sm font-medium text-secondary">
              Email address
            </dt>
            <dd className="text-sm">{profile.email}</dd>
          </div>
        </dl>
        <div className="bg-blue-50 border-t border-blue-100 px-6 py-3 text-xs text-blue-700">
          Profile updates are not available yet. Contact support if you need to
          change your details.
        </div>
      </div>

      {/* Security */}
      <div className="card overflow-hidden">
        <div className="border-b bg-neutral-50 px-6 py-4">
          <h4>Security</h4>
        </div>
        <div className="p-6">
          <div className="flex items-start gap-3">
            <ShieldIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-neutral-400" />
            <div className="flex-1">
              <p className="text-sm font-medium">Password</p>
              <p className="mt-1 text-sm text-secondary">
                Secure your account with a strong password
              </p>
            </div>
            <Link
              href="/forgot-password"
              className="btn btn-default btn-sm shrink-0"
            >
              Reset password
            </Link>
          </div>
        </div>
      </div>

      {/* Sign out */}
      <div className="flex justify-end">
        <button type="button" onClick={signOut} className="btn btn-ghost">
          Sign out
        </button>
      </div>
    </div>
  );
}
