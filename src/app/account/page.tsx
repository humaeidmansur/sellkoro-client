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
import { useI18n } from "@/i18n/LanguageProvider";

function AccountContent() {
  const router = useRouter();
  const { t } = useI18n();
  const { user, roles, sellerStatus, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    router.replace("/");
    router.refresh();
  }

  const roleLabel = (role: string) => {
    const key = role === "admin" ? "account.roleAdmin" : role === "seller" ? "account.roleSeller" : role === "buyer" ? "account.roleBuyer" : role === "user" ? "account.roleUser" : null;
    return key ? t(key) : role;
  };
  const sellerStatusLabel = () => {
    if (sellerStatus === "pending") return t("account.statusPending");
    if (sellerStatus === "approved") return t("account.statusApproved");
    if (sellerStatus === "rejected") return t("account.statusRejected");
    return t("account.statusNotApplied");
  };

  return (
    <>
      <Header />
      <main className="account-page">
        <Container>
          <div className="account-card">
            <p className="eyebrow">{t("account.eyebrow")}</p>
            <h1>{t("account.welcome", { name: user?.name || t("account.neighbor") })}</h1>
            <p className="account-intro">{t("account.signedIn")}</p>
            <ProfilePicturePanel />
            <EditProfileForm />
            <dl className="account-details">
              <div><dt>{t("account.email")}</dt><dd>{user?.email}</dd></div>
              <div><dt>{t("account.access")}</dt><dd>{roles.length ? roles.map(roleLabel).join(", ") : t("account.roleUser")}</dd></div>
              <div><dt>{t("account.sellerApplication")}</dt><dd>{sellerStatusLabel()}</dd></div>
            </dl>
            <p className="account-role-note">
              <ShieldCheck aria-hidden="true" size={17} />
              {t("account.sellerNote")}
            </p>
            <div className="account-actions">
              <Link className="account-primary" href="/products">{t("account.exploreProducts")} <ArrowRight aria-hidden="true" size={16} /></Link>
              <button className="account-signout" onClick={handleSignOut} type="button"><LogOut aria-hidden="true" size={16} /> {t("account.logOut")}</button>
            </div>
            <div className="account-session-note"><BadgeCheck aria-hidden="true" size={15} /> {t("account.signInManaged")}</div>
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
