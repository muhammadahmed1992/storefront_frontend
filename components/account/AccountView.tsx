"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Container from "@/components/ui/Container";
import { HeartIcon, UserIcon } from "@/components/ui/icons";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectIsAuthenticated, selectUserProfile } from "@/store/slices";
import { getDisplayName, logout } from "@/services/thunks/userThunks";

function ProfileSkeleton() {
  return (
    <div aria-busy className="card grid gap-3 p-6 animate-pulse">
      <div className="h-5 w-1/3 rounded-full bg-neutral-200" />
      <div className="h-4 w-1/2 rounded-full bg-neutral-200" />
      <div className="h-4 w-1/4 rounded-full bg-neutral-200" />
    </div>
  );
}

/** Account page: /account — profile from GET /auth/me plus quick links. */
export default function AccountView() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { data: profile, status } = useAppSelector(selectUserProfile);

  const signOut = async () => {
    await dispatch(logout());
    router.push("/");
  };

  return (
    <section className="my-5">
      <Container className="max-w-150">
        <header className="mb-6">
          <h3>My account</h3>
        </header>

        {status === "loading" || status === "idle" ? (
          <ProfileSkeleton />
        ) : !isAuthenticated || !profile ? (
          <div className="card p-10 text-center">
            <UserIcon
              aria-hidden
              className="mx-auto h-14 w-14 text-neutral-300"
            />
            <h5 className="mt-3">You are not signed in</h5>
            <p className="mt-1 text-secondary">
              Sign in to see your profile and wishlist.
            </p>
            <div className="mt-4">
              <Link href="/signin" className="btn btn-primary">
                Sign in
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6">
            <div className="card p-6">
              <h5 className="mb-3">Profile</h5>
              <dl className="grid gap-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-secondary">Name</dt>
                  <dd className="font-semibold">{getDisplayName(profile)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-secondary">Email</dt>
                  <dd>{profile.email}</dd>
                </div>
              </dl>
            </div>

            <div className="card p-6">
              <h5 className="mb-3">Quick links</h5>
              <div className="grid gap-2 sm:grid-cols-2">
                <Link href="/wishlist" className="btn btn-default w-full">
                  <HeartIcon />
                  My wishlist
                </Link>
                <Link href="/forgot-password" className="btn btn-default w-full">
                  Change password
                </Link>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={signOut}
                className="btn btn-default"
              >
                Sign out
              </button>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
