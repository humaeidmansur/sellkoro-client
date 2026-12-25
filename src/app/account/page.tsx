"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, LogOut, ShieldCheck } from "lucide-react";
import { ProfilePicturePanel } from "@/components/account/profile-picture-panel";
import { EditProfileForm } from "@/components/account/edit-profile-form";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";

function AccountContent() {
  const router = useRouter();
  const { user, roles, sellerStatus, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <Header />
      <main className="account-page">
        <Container>
          <div className="account-card">
            <p className="eyebrow">Your SellKoro</p>
            <h1>Welcome, {user?.name || "neighbor"}.</h1>
            <p className="account-intro">You&apos;re signed in to your SellKoro account.</p>
            <ProfilePicturePanel />
            <EditProfileForm />
            <dl className="account-details">
              <div><dt>Email</dt><dd>{user?.email}</dd></div>
              <div><dt>Account access</dt><dd>{roles.length ? roles.join(", ") : "user"}</dd></div>
              <div><dt>Seller application</dt><dd>{sellerStatus.replace("_", " ")}</dd></div>
            </dl>
            <p className="account-role-note">
              <ShieldCheck aria-hidden="true" size={17} />
              Seller tools require a separate application and administrator approval.
            </p>
            <div className="account-actions">
              <Link className="account-primary" href="/products">Explore products <ArrowRight aria-hidden="true" size={16} /></Link>
              <button className="account-signout" onClick={handleSignOut} type="button"><LogOut aria-hidden="true" size={16} /> Log out</button>
            </div>
            <div className="account-session-note"><BadgeCheck aria-hidden="true" size={15} /> Your sign-in is managed securely by SellKoro.</div>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}
