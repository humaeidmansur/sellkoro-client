"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity, BadgeCheck, Boxes, ChartNoAxesCombined, ChevronDown,
  ClipboardList, FolderTree, LayoutDashboard, LoaderCircle, LogOut, Menu,
  Package, PackageCheck, Plus, Shield, ShoppingBag, Star,
  Store, Users, X, Sparkles,
} from "lucide-react";
import { ProfileAvatar } from "@/components/account/profile-avatar";
import { ProfilePicturePanel } from "@/components/account/profile-picture-panel";
import { EditProfileForm } from "@/components/account/edit-profile-form";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { MarketplaceImage } from "@/components/shared/marketplace-image";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/i18n/LanguageProvider";
import { authenticatedFetch } from "@/lib/auth-token";
import { API_BASE_URL, safeImageUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";

type Row = Record<string, unknown>;
type ApiData = { data?: unknown; pagination?: Row; message?: string; application?: Row; applications?: Row[] };
type Resource = { loading: boolean; data?: unknown; error?: string };
type DashboardRole = "buyer" | "seller" | "admin";

// section titles resolved via i18n in Dashboard component

function isRow(value: unknown): value is Row {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function objectId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-fA-F]{24}$/.test(value)) return "";
  return value;
}

function text(value: unknown, fallback = "—"): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function money(value: unknown, currency = "USD", locale = "en"): string {
  const amount = number(value);
  if (amount === undefined) return "—";
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(amount);
  }
}

function dateLabel(value: unknown, locale = "en"): string {
  if (!(typeof value === "string" || value instanceof Date)) return "—";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date) : "—";
}

function human(value: unknown, unknownLabel = "Unknown"): string {
  return text(value, unknownLabel).replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function useFormat() {
  const { t, language } = useI18n();
  return useMemo(() => {
    const locale = language === "bn" ? "bn-BD" : language === "de" ? "de-DE" : "en";
    return {
      t,
      money: (value: unknown, currency = "USD") => money(value, currency, locale),
      dateLabel: (value: unknown) => dateLabel(value, locale),
      human: (value: unknown) => human(value, t("dashExtra.unknown")),
      apiRequest: (path: string, init?: RequestInit) =>
        request(path, init, (status) => t("dashExtra.requestFailed", { status })),
    };
  }, [t, language]);
}

function unwrap(payload: ApiData): unknown {
  return payload.data;
}

function listData(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(isRow) : [];
}

function getId(row: Row): string {
  return objectId(row.id) || objectId(row._id);
}

function rowArray(resource: Resource): Row[] {
  return listData(resource.data);
}

async function request(path: string, init?: RequestInit, fallback?: (status: number) => string): Promise<ApiData> {
  const response = await authenticatedFetch(path, init);
  const payload = await response.json().catch(() => undefined) as ApiData | undefined;
  if (!response.ok) throw new Error(payload?.message || (fallback ? fallback(response.status) : `SellKoro request failed (${response.status}).`));
  return payload ?? {};
}

function statusTone(value: unknown): string {
  const normalized = typeof value === "string" ? value.toLowerCase() : "";
  if (["approved", "delivered", "paid", "active"].includes(normalized)) return "success";
  if (["pending", "unpaid", "processing", "confirmed", "shipped"].includes(normalized)) return "pending";
  if (["rejected", "cancelled", "failed", "expired", "hidden"].includes(normalized)) return "danger";
  return "neutral";
}

function StatusBadge({ value }: { value: unknown }) {
  const { human } = useFormat();
  return <span className={`dashboard-status is-${statusTone(value)}`}>{human(value)}</span>;
}

function LoadingPanel() {
  const { t } = useI18n();
  return <div aria-label={t("dashExtra.loadingAria")} className="dashboard-loading" role="status"><Skeleton height="2.1rem" width="13rem" /><Skeleton height="7rem" /><Skeleton height="12rem" /></div>;
}

function Metric({ label, value, detail, icon }: { label: string; value: ReactNode; detail?: string; icon: ReactNode }) {
  return <article className="dashboard-metric"><span className="dashboard-metric-icon">{icon}</span><div><p>{label}</p><strong>{value}</strong>{detail ? <small>{detail}</small> : null}</div></article>;
}

function DataTable({ headers, children, empty }: { headers: string[]; children: ReactNode; empty: ReactNode }) {
  return <div className="dashboard-table-wrap">{children ? <table className="dashboard-table"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table> : empty}</div>;
}

function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="dashboard-section-heading"><div><h2>{title}</h2>{description ? <p>{description}</p> : null}</div>{action}</div>;
}

function DashboardDenied({ reason }: { reason: string }) {
  const { t } = useI18n();
  return <div className="dashboard-denied"><Shield aria-hidden="true" size={25} /><h1>{t("dashboard.accessUnavailableTitle")}</h1><p>{reason}</p><Link className="dashboard-button" href="/account">{t("dashboard.returnToAccount")}</Link></div>;
}

function roleFor(roles: string[]): DashboardRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("seller")) return "seller";
  return "buyer";
}

export function Dashboard({ section }: { section: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, human, apiRequest } = useFormat();
  const { user, roles, sellerStatus, isAuthenticated, isPending, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resource, setResource] = useState<Resource>({ loading: true });
  const [revision, setRevision] = useState(0);
  const [actionError, setActionError] = useState("");
  const role = roleFor(roles);
  const currentSection = section[0] || "overview";
  const detailId = section[1] || "";
  const titleKeyMap: Record<string, string> = {
    overview: t("dashboard.overview"),
    orders: t("dashboard.orders"),
    reviews: t("dashboard.reviews"),
    profile: t("dashboard.profile"),
    settings: t("dashboard.settings"),
    listings: t("dashboard.listings"),
    analytics: t("dashboard.analytics"),
    application: t("dashboard.application"),
    applications: t("dashboard.applications"),
    moderation: t("dashboard.moderation"),
    categories: t("dashboard.categories"),
    users: t("dashboard.users"),
  };
  const title = titleKeyMap[currentSection] || t("dashExtra.dashboardTitle");
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const navigation = useMemo(() => {
    if (role === "admin") return [
      { href: "/dashboard", title: t("dashboard.overview"), icon: <LayoutDashboard size={17} /> },
      { href: "/assistant", title: t("dashboard.shoppingAssistant"), icon: <Sparkles size={17} /> },
      { href: "/dashboard/applications", title: t("dashboard.applications"), icon: <Users size={17} /> },
      { href: "/dashboard/moderation", title: t("dashboard.moderation"), icon: <PackageCheck size={17} /> },
      { href: "/dashboard/orders", title: t("dashboard.orders"), icon: <ClipboardList size={17} /> },
      { href: "/dashboard/reviews", title: t("dashboard.reviews"), icon: <Star size={17} /> },
      { href: "/dashboard/categories", title: t("dashboard.categories"), icon: <FolderTree size={17} /> },
      { href: "/dashboard/analytics", title: t("dashboard.analytics"), icon: <ChartNoAxesCombined size={17} /> },
      { href: "/dashboard/profile", title: t("dashboard.profile"), icon: <BadgeCheck size={17} /> },
    ];
    if (role === "seller") return [
      { href: "/dashboard", title: t("dashboard.overview"), icon: <LayoutDashboard size={17} /> },
      { href: "/assistant", title: t("dashboard.shoppingAssistant"), icon: <Sparkles size={17} /> },
      { href: "/dashboard/listings", title: t("dashboard.listings"), icon: <Package size={17} /> },
      { href: "/dashboard/orders", title: t("dashboard.orders"), icon: <ClipboardList size={17} /> },
      { href: "/dashboard/analytics", title: t("dashboard.analytics"), icon: <ChartNoAxesCombined size={17} /> },
      { href: "/dashboard/profile", title: t("dashboard.profile"), icon: <BadgeCheck size={17} /> },
    ];
    return [
      { href: "/dashboard", title: t("dashboard.overview"), icon: <LayoutDashboard size={17} /> },
      { href: "/assistant", title: t("dashboard.shoppingAssistant"), icon: <Sparkles size={17} /> },
      { href: "/dashboard/orders", title: t("dashboard.myOrders"), icon: <ShoppingBag size={17} /> },
      { href: "/dashboard/reviews", title: t("dashboard.myReviews"), icon: <Star size={17} /> },
      { href: "/dashboard/application", title: t("dashboard.application"), icon: <Store size={17} /> },
      { href: "/dashboard/profile", title: t("dashboard.profile"), icon: <BadgeCheck size={17} /> },
      { href: "/dashboard/settings", title: t("dashboard.settings"), icon: <Shield size={17} /> },
    ];
  }, [role, t]);

  useEffect(() => {
    if (isPending) return;
    if (!isAuthenticated) {
      const returnTo = typeof window === "undefined" ? pathname : `${pathname}${window.location.search}`;
      router.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
      return;
    }
    if (role === "seller" && sellerStatus !== "approved") return;
    const adminOnly = ["applications", "moderation", "categories", "users"];
    if (adminOnly.includes(currentSection) && role !== "admin") return;
    if (currentSection === "listings" && role !== "seller" && role !== "admin") return;
    if (role === "seller" && ["reviews", "settings", "application"].includes(currentSection)) return;
    if (role === "buyer" && ["applications", "moderation", "categories", "users", "listings", "analytics"].includes(currentSection)) return;

    const base = role === "admin"
      ? currentSection === "overview" ? "/admin/analytics/overview"
        : currentSection === "analytics" ? "/admin/analytics/overview"
          : currentSection === "orders" ? "/admin/orders?page=1&limit=50"
            : currentSection === "applications" ? "/admin/seller-applications"
              : currentSection === "moderation" ? "/admin/products?status=pending&page=1&limit=50"
                : currentSection === "reviews" ? "/admin/reviews?status=pending&page=1&limit=50"
                : currentSection === "categories" ? "/admin/categories"
                  : ""
      : role === "seller"
        ? currentSection === "overview" ? "/seller/analytics/overview"
          : currentSection === "analytics" ? "/seller/analytics/sales"
            : currentSection === "orders" ? "/seller/orders?page=1&limit=50"
              : ""
        : currentSection === "orders" ? "/orders/my-orders?page=1&limit=50"
          : currentSection === "reviews" ? "/reviews/my-reviews?page=1&limit=50"
            : currentSection === "overview" ? "/orders/my-orders?page=1&limit=50"
              : "";

    if (role === "admin" && currentSection === "analytics") {
      let active = true;
      void Promise.all([
        apiRequest("/admin/analytics/sales?interval=month"),
        apiRequest("/admin/analytics/users?interval=month"),
        apiRequest("/admin/analytics/products"),
      ]).then(([sales, users, products]) => {
        if (active) setResource({ loading: false, data: {
          ...(isRow(sales.data) ? sales.data : {}),
          totalUsers: isRow(users.data) ? users.data.totalUsers : undefined,
          approvedSellers: isRow(users.data) ? users.data.approvedSellers : undefined,
          users: isRow(users.data) ? users.data : {},
          products: isRow(products.data) ? products.data : {},
        } });
      }).catch((error: unknown) => {
        if (active) setResource({ loading: false, error: error instanceof Error ? error.message : t("dashExtra.analyticsLoadError") });
      });
      return () => { active = false; };
    }

    if (role === "buyer" && currentSection === "reviews") {
      let active = true;
      void Promise.all([
        apiRequest("/reviews/my-reviews?page=1&limit=50"),
        apiRequest("/orders/my-orders?page=1&limit=100"),
      ]).then(([reviews, orders]) => {
        if (active) setResource({ loading: false, data: { reviews: reviews.data, orders: orders.data } });
      }).catch((error: unknown) => {
        if (active) setResource({ loading: false, error: error instanceof Error ? error.message : t("dashExtra.reviewDataLoadError") });
      });
      return () => { active = false; };
    }

    if (!base) {
      return;
    }
    let active = true;
    void apiRequest(base).then((payload) => {
      if (!active) return;
      if (currentSection === "applications") setResource({ loading: false, data: payload.applications ?? [] });
      else if (currentSection === "application") setResource({ loading: false, data: payload.application });
      else setResource({ loading: false, data: unwrap(payload) });
    }).catch((error: unknown) => {
      if (active) setResource({ loading: false, error: error instanceof Error ? error.message : t("dashExtra.dashboardLoadError") });
    });
    return () => { active = false; };
  }, [currentSection, detailId, isAuthenticated, isPending, pathname, refresh, revision, role, router, sellerStatus, apiRequest, t]);

  async function doAction(path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) {
    setActionError("");
    try {
      await apiRequest(path, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
      refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("dashExtra.actionError"));
    }
  }

  async function logout() {
    await signOut();
    router.replace("/");
    router.refresh();
  }

  if (isPending || !isAuthenticated) return <><Header /><main className="dashboard-page"><div className="dashboard-frame"><LoadingPanel /></div></main><Footer /></>;
  if (role === "seller" && sellerStatus !== "approved") {
    return <><Header /><main className="dashboard-page"><div className="dashboard-frame"><DashboardDenied reason={t("dashExtra.sellerAccessStatus", { status: human(sellerStatus).toLowerCase() })} /><SellerApplicationPanel refresh={refresh} /></div></main><Footer /></>;
  }
  const restricted = (role !== "admin" && ["applications", "moderation", "categories", "users"].includes(currentSection))
    || (role === "buyer" && ["listings", "analytics"].includes(currentSection))
    || (role === "seller" && ["reviews", "settings", "application"].includes(currentSection))
  ;
  if (restricted) return <><Header /><main className="dashboard-page"><div className="dashboard-frame"><DashboardDenied reason={t("dash.accessDenied")} /></div></main><Footer /></>;

  const activeHref = navigation.find((item) => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)))?.href;
  const userName = text(user?.name, t("dashExtra.member"));
  const userEmail = text(user?.email, "");
  const staticSection = ["profile", "settings", "listings", "application", "users"].includes(currentSection);
  const body = resource.loading && !staticSection ? <LoadingPanel /> : resource.error
    ? <ErrorState message={resource.error} action={<Button onClick={refresh}>{t("dashboard.tryAgain")}</Button>} />
    : <DashboardContent role={role} section={currentSection} detailId={detailId} resource={resource} actionError={actionError} act={doAction} refresh={refresh} userName={userName} userEmail={userEmail} sellerStatus={sellerStatus} />;

  return (
    <>
      <Header />
      <main className="dashboard-page">
        <div className="dashboard-frame">
          <aside aria-label={t("dashExtra.navAria")} className={`dashboard-sidebar${drawerOpen ? " is-open" : ""}`}>
            <div className="dashboard-brand"><span className="dashboard-brand-icon"><Store size={19} /></span><div><strong>{role === "admin" ? t("dash.adminWorkspaceLabel") : role === "seller" ? t("dash.sellerStudio") : t("dash.buyerAccountLabel")}</strong><small>{t("dash.dashboardLabel")}</small></div><button aria-label={t("dashboard.closeNav")} className="dashboard-drawer-close" onClick={() => setDrawerOpen(false)} type="button"><X size={18} /></button></div>
            <nav className="dashboard-nav">
              <p className="dashboard-nav-label">{t("dashboard.workspace")}</p>
              {navigation.map((item) => <Link aria-current={activeHref === item.href ? "page" : undefined} className={activeHref === item.href ? "is-active" : ""} href={item.href} key={item.href} onClick={() => setDrawerOpen(false)}>{item.icon}<span>{item.title}</span></Link>)}
              {role === "admin" ? <p className="dashboard-nav-hint">{t("dashExtra.adminUserHint")}</p> : null}
              {role === "seller" ? <p className="dashboard-nav-hint">{t("dashExtra.sellerStorageHint")}</p> : null}
            </nav>
            <div className="dashboard-sidebar-bottom"><Link href="/products"><Boxes size={16} /> {t("dashboard.exploreMarketplace")}</Link><button onClick={() => void logout()} type="button"><LogOut size={16} /> {t("dashboard.logout")}</button></div>
          </aside>
          {drawerOpen ? <button aria-label={t("dashExtra.closeNav")} className="dashboard-drawer-backdrop" onClick={() => setDrawerOpen(false)} type="button" /> : null}
          <section className="dashboard-main">
            <div className="dashboard-topbar"><button aria-label={t("dashExtra.openNav")} className="dashboard-menu-button" onClick={() => setDrawerOpen(true)} type="button"><Menu size={19} /></button><div className="dashboard-breadcrumb"><span>{t("dashExtra.workspaceBreadcrumb")}</span><ChevronDown aria-hidden="true" size={13} /><strong>{title}</strong></div><div className="dashboard-user"><ProfileAvatar email={userEmail} image={user?.image} name={user?.name} /><div><strong>{userName}</strong><span>{userEmail}</span></div></div></div>
            <div className="dashboard-content"><header className="dashboard-page-heading"><div><p className="eyebrow">{role === "admin" ? t("dash.platformAdmin") : role === "seller" ? t("dash.sellerWorkspaceEyebrow") : t("dash.marketplaceActivity")}</p><h1>{title}</h1></div><span className="dashboard-role-pill"><Shield size={14} />{role === "admin" ? t("dash.administrator") : role === "seller" ? t("dash.approvedSeller") : t("dash.buyer")}</span></header>{body}</div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

function DashboardContent({ role, section, detailId, resource, actionError, act, refresh, userName, userEmail, sellerStatus }: {
  role: DashboardRole; section: string; detailId: string; resource: Resource;
  actionError: string; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>;
  refresh: () => void; userName: string; userEmail: string; sellerStatus: string;
}) {
  const { t } = useI18n();
  const rows = rowArray(resource);
  if (section === "profile") return <div className="dashboard-profile"><article className="dashboard-panel"><h2>{t("dashExtra.accountDetails")}</h2><dl className="dashboard-account-details"><div><dt>{t("dashExtra.name")}</dt><dd>{userName}</dd></div><div><dt>{t("dashExtra.email")}</dt><dd>{userEmail || t("dashExtra.notProvided")}</dd></div></dl></article><ProfilePicturePanel /><EditProfileForm /></div>;
  if (section === "settings") return <article className="dashboard-panel"><h2>{t("dashExtra.accountSettings")}</h2><p>{t("dashExtra.authManaged")}</p><p>{t("dashExtra.settingsProfileNote")}</p><Link className="dashboard-button dashboard-button-subtle" href="/account">{t("dashExtra.openAccountDetails")}</Link></article>;
  if (section === "application" && role === "buyer") return <SellerApplicationPanel refresh={refresh} />;
  if (section === "listings" && role === "seller") return <SellerListingSection />;
  if (section === "users" && role === "admin") return <EmptyState title={t("dashExtra.usersUnsupportedTitle")} description={t("dashExtra.usersUnsupportedDesc")} />;
  if (section === "applications" && role === "admin") return <AdminApplications rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "moderation" && role === "admin") return <AdminListings rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "reviews" && role === "admin") return <AdminReviews rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "categories" && role === "admin") return <AdminCategories rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "orders") {
    if (detailId) return role === "buyer" || role === "admin"
      ? <BuyerOrderDetail id={detailId} role={role} refresh={refresh} actionError={actionError} act={act} />
      : <EmptyState title={t("dashExtra.orderDetailsUnavailable")} description={t("dashExtra.orderDetailsUnavailableDesc")} />;
    return role === "seller"
      ? <SellerOrders rows={rows} act={act} actionError={actionError} />
      : <BuyerOrders rows={rows} role={role} actionError={actionError} />;
  }
  if (section === "reviews" && role === "buyer") {
    const data = isRow(resource.data) ? resource.data : {};
    return <BuyerReviews rows={listData(data.reviews)} orders={listData(data.orders)} act={act} actionError={actionError} refresh={refresh} />;
  }
  if (section === "analytics") return <AnalyticsView role={role} data={resource.data} />;
  if (role === "admin") return <AdminOverview data={resource.data} />;
  if (role === "seller") return <SellerOverview data={resource.data} />;
  return <BuyerOverview rows={rows} userName={userName} sellerStatus={sellerStatus} />;
}

function BuyerOverview({ rows, userName, sellerStatus }: { rows: Row[]; userName: string; sellerStatus: string }) {
  const { t, human } = useFormat();
  const pending = rows.filter((order) => ["pending", "confirmed", "processing", "shipped"].includes(String(order.status))).length;
  const completed = rows.filter((order) => order.status === "delivered").length;
  return <><div className="dashboard-welcome"><div><h2>{t("dash.welcomeBack", { name: userName.split(" ")[0] })}</h2><p>{t("dash.snapshot")}</p></div><Link className="dashboard-button" href="/products">{t("dashboard.exploreMarketplace")}</Link></div>{sellerStatus !== "not_applied" ? <article className="dashboard-notice"><Store size={18} /><div><strong>{t("dash.sellerApplication")}: {human(sellerStatus)}</strong><p>{t("dash.sellerApplicationDesc")} <Link href="/dashboard/application">{t("dash.viewDetails")}</Link></p></div></article> : null}<div className="dashboard-metrics"><Metric label={t("dash.ordersShown")} value={rows.length} detail={t("dash.latestPage")} icon={<ShoppingBag size={19} />} /><Metric label={t("dash.inProgress")} value={pending} icon={<Activity size={19} />} /><Metric label={t("dash.delivered")} value={completed} icon={<PackageCheck size={19} />} /></div><SectionHeading title={t("dash.recentOrders")} action={<Link className="dashboard-text-link" href="/dashboard/orders">{t("dash.viewAllAvailable")}</Link>} /><BuyerOrderCards rows={rows.slice(0, 5)} /></>;
}

function SellerOverview({ data }: { data: unknown }) {
  const { t, money } = useFormat();
  const value = isRow(data) ? data : {};
  const statuses = listData(value.ordersByStatus);
  return <><div className="dashboard-welcome"><div><h2>{t("dash.sellerWorkspaceTitle")}</h2><p>{t("dash.sellerWorkspaceDesc")}</p></div><Link className="dashboard-button dashboard-button-subtle" href="/dashboard/analytics">{t("dash.viewAnalytics")}</Link></div><div className="dashboard-metrics"><Metric label={t("dash.totalListings")} value={number(value.totalListings) ?? "—"} icon={<Package size={19} />} /><Metric label={t("dash.activeListings")} value={number(value.activeListings) ?? "—"} icon={<BadgeCheck size={19} />} /><Metric label={t("dash.pendingApproval")} value={number(value.pendingListings) ?? "—"} icon={<Activity size={19} />} /><Metric label={t("dash.ordersReceived")} value={number(value.totalOrders) ?? "—"} icon={<ClipboardList size={19} />} /><Metric label={t("dash.paidRevenue")} value={money(value.successfulRevenue)} detail={t("dash.paidOrders", { count: String(number(value.paidOrders) ?? 0) })} icon={<ChartNoAxesCombined size={19} />} /></div><SectionHeading title={t("dash.orderStatus")} description={t("dash.orderStatusDesc")} /><StatusCounts rows={statuses} /></>;
}

function AdminOverview({ data }: { data: unknown }) {
  const { t, money } = useFormat();
  const value = isRow(data) ? data : {};
  return <><div className="dashboard-welcome"><div><h2>{t("dash.platformOverview")}</h2><p>{t("dash.platformOverviewDesc")}</p></div><Link className="dashboard-button dashboard-button-subtle" href="/dashboard/analytics">{t("dash.platformAnalytics")}</Link></div><div className="dashboard-metrics"><Metric label={t("dash.usersLabel")} value={number(value.totalUsers) ?? "—"} icon={<Users size={19} />} /><Metric label={t("dash.approvedSellers")} value={number(value.approvedSellers) ?? "—"} icon={<Store size={19} />} /><Metric label={t("dash.totalListings")} value={number(value.totalListings) ?? "?"} icon={<Package size={19} />} /><Metric label={t("dash.pendingListings")} value={number(value.pendingListings) ?? "—"} icon={<Activity size={19} />} /><Metric label={t("dash.totalOrders")} value={number(value.totalOrders) ?? "—"} icon={<ClipboardList size={19} />} /><Metric label={t("dash.paidRevenue")} value={money(value.successfulRevenue)} detail={t("dash.paidOrders", { count: String(number(value.paidOrders) ?? 0) })} icon={<ChartNoAxesCombined size={19} />} /></div><SectionHeading title={t("dash.orderStatus")} /><StatusCounts rows={listData(value.ordersByStatus)} /><AdminRecentActivity rows={listData(value.recentActivity)} /></>;
}

function StatusCounts({ rows }: { rows: Row[] }) {
  const { t } = useI18n();
  return rows.length ? <div className="dashboard-status-grid">{rows.map((row, index) => <div className="dashboard-status-count" key={`${text(row.status)}-${index}`}><StatusBadge value={row.status} /><strong>{number(row.count) ?? 0}</strong></div>)}</div> : <p className="dashboard-muted">{t("dash.noStatusTotals")}</p>;
}

function AdminRecentActivity({ rows }: { rows: Row[] }) {
  const { t, dateLabel, human } = useFormat();
  return <><SectionHeading title={t("dash.recentActivity")} />{rows.length ? <div className="dashboard-activity-list">{rows.slice(0, 8).map((row, index) => <div key={`${text(row.type)}-${text(row.id)}-${index}`}><span className="dashboard-activity-icon">{row.type === "order" ? <ShoppingBag size={16} /> : <Package size={16} />}</span><div><strong>{text(row.title, t("dashExtra.marketplaceActivityFallback"))}</strong><small>{human(row.type)} · {dateLabel(row.createdAt)}</small></div><StatusBadge value={row.status} /></div>)}</div> : <p className="dashboard-muted">{t("dash.noRecentActivity")}</p>}</>;
}

function BuyerOrderCards({ rows }: { rows: Row[] }) {
  const { t } = useI18n();
  return rows.length ? <div className="dashboard-order-cards">{rows.map((order, index) => <OrderCard key={getId(order) || index} order={order} />)}</div> : <EmptyState title={t("dash.noOrdersTitle")} description={t("dash.noOrdersDesc")} action={<Link className="dashboard-button" href="/products">{t("dashboard.exploreMarketplace")}</Link>} />;
}

function OrderCard({ order }: { order: Row }) {
  const { t, dateLabel, money } = useFormat();
  const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {};
  const image = safeImageUrl(snapshot.image);
  const id = getId(order);
  return <article className="dashboard-order-card"><div className="dashboard-order-image">{image ? <MarketplaceImage alt="" src={image} /> : <Package size={23} />}</div><div className="dashboard-order-main"><strong>{text(snapshot.title, t("dashExtra.marketplaceOrderFallback"))}</strong><span>{t("dash.orderRef")} {id ? id.slice(-8).toUpperCase() : "—"} · {t("dash.qty")} {number(order.quantity) ?? "—"}</span><small>{dateLabel(order.createdAt)}</small></div><div className="dashboard-order-state"><StatusBadge value={order.status} /><StatusBadge value={order.paymentStatus} /></div><div className="dashboard-order-total">{money(order.totalPrice)}{id ? <Link href={`/dashboard/orders/${id}`}>{t("dash.viewDetails")}</Link> : null}</div></article>;
}

function BuyerOrders({ rows, role, actionError }: { rows: Row[]; role: DashboardRole; actionError: string }) {
  const { t } = useI18n();
  return <><SectionHeading title={role === "admin" ? t("dash.platformOrders") : t("dashboard.myOrders")} description={role === "admin" ? t("dash.platformOrdersDesc") : t("dash.myOrdersDesc")} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<BuyerOrderCards rows={rows} />{role === "admin" ? null : <p className="dashboard-footnote">{t("dash.cancelNote")}</p>}</>;
}

function BuyerOrderDetail({ id, role, refresh, actionError, act }: { id: string; role: DashboardRole; refresh: () => void; actionError: string; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void> }) {
  const { t, apiRequest, dateLabel, money } = useFormat();
  const [detail, setDetail] = useState<Resource>({ loading: true });
  useEffect(() => {
    let active = true;
    void apiRequest(role === "admin" ? `/admin/orders/${encodeURIComponent(id)}` : `/orders/${encodeURIComponent(id)}`)
      .then((payload) => { if (active) setDetail({ loading: false, data: payload.data }); })
      .catch((error: unknown) => { if (active) setDetail({ loading: false, error: error instanceof Error ? error.message : t("dashExtra.orderLoadError") }); });
    return () => { active = false; };
  }, [id, role, refresh, apiRequest, t]);
  if (detail.loading) return <LoadingPanel />;
  if (detail.error) return <ErrorState title={t("dash.orderUnavailable")} message={detail.error} />;
  const order = isRow(detail.data) ? detail.data : {};
  const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {};
  const shipping = isRow(order.shippingAddress) ? order.shippingAddress : {};
  const canCancel = role === "buyer" && ["pending", "confirmed"].includes(String(order.status)) && order.paymentStatus !== "paid" && !order.paymentSessionPending;
  return <><SectionHeading title={text(snapshot.title, t("dashExtra.orderDetailsFallback"))} description={t("dash.orderReference", { id })} /><div className="dashboard-detail-grid"><article className="dashboard-panel"><h3>{t("dash.orderSummary")}</h3><dl className="dashboard-detail-list"><div><dt>{t("dash.product")}</dt><dd>{text(snapshot.title)}</dd></div><div><dt>{t("dash.quantity")}</dt><dd>{number(order.quantity) ?? "—"}</dd></div><div><dt>{t("dash.unitPrice")}</dt><dd>{money(order.unitPrice)}</dd></div><div><dt>{t("dash.total")}</dt><dd>{money(order.totalPrice)}</dd></div><div><dt>{t("dash.orderStatusLabel")}</dt><dd><StatusBadge value={order.status} /></dd></div><div><dt>{t("dash.paymentStatus")}</dt><dd><StatusBadge value={order.paymentStatus} /></dd></div><div><dt>{t("dash.placed")}</dt><dd>{dateLabel(order.createdAt)}</dd></div></dl></article><article className="dashboard-panel"><h3>{t("dash.shippingAddress")}</h3><address className="dashboard-address">{text(shipping.fullName)}<br />{text(shipping.phone)}<br />{text(shipping.line1)}{shipping.line2 ? <><br />{text(shipping.line2)}</> : null}<br />{text(shipping.city)}, {text(shipping.postalCode)}<br />{text(shipping.country)}</address>{role === "admin" ? <p className="dashboard-footnote">{t("dash.shippingAdminNote")}</p> : null}</article></div>{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}{canCancel ? <button className="dashboard-button dashboard-button-danger" onClick={() => { if (window.confirm(t("dash.cancelConfirm"))) void act(`/orders/${encodeURIComponent(id)}/cancel`, "PATCH"); }} type="button">{t("dash.cancelOrder")}</button> : null}{canCancel ? <p className="dashboard-footnote">{t("dash.cancelBackendNote")}</p> : null}<button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">{t("dash.refreshOrder")}</button></>;
}

function SellerOrders({ rows, act, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; actionError: string }) {
  const { t, dateLabel, money, human } = useFormat();
  const nextStatus: Record<string, string> = { pending: "confirmed", confirmed: "processing", processing: "shipped", shipped: "delivered" };
  return <><SectionHeading title={t("dash.receivedOrders")} description={t("dash.receivedOrdersDesc")} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={[t("dash.orderRef"), t("dash.product"), t("dash.quantity"), t("dash.total"), t("dash.paymentStatus"), t("dash.status"), t("dash.action")]} empty={<EmptyState title={t("dash.noReceivedOrders")} description={t("dash.noReceivedOrdersDesc")} />}>{rows.map((order, index) => { const id = getId(order); const next = nextStatus[String(order.status)]; const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {}; return <tr key={id || index}><td className="dashboard-mono">{id ? id.slice(-8).toUpperCase() : "—"}<small>{dateLabel(order.createdAt)}</small></td><td>{text(snapshot.title, t("dashExtra.listingFallback"))}</td><td>{number(order.quantity) ?? "—"}</td><td>{money(order.totalPrice)}</td><td><StatusBadge value={order.paymentStatus} /></td><td><StatusBadge value={order.status} /></td><td>{id && next ? <button className="dashboard-small-button" onClick={() => void act(`/seller/orders/${id}/status`, "PATCH", { status: next })} type="button">{t("dash.mark", { status: human(next).toLowerCase() })}</button> : "—"}</td></tr>; })}</DataTable></>;
}

type ListingImage = { url: string; isLocal?: boolean; file?: File; progress?: number; error?: string };
const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PRODUCT_IMAGES = 12;
const PRODUCT_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function listingImages(row: Row | null): ListingImage[] {
  if (!row) return [];
  const raw = Array.isArray(row.images) ? row.images : typeof row.image === "string" && row.image ? [row.image] : [];
  return raw.filter((value): value is string => typeof value === "string" && value.trim().length > 0).map((url) => ({ url }));
}

function validateProductFiles(files: File[], existingCount: number, t: (key: "dashExtra.tooManyImages" | "dashExtra.unsupportedFile" | "dashExtra.fileTooLarge", params?: Record<string, string | number>) => string): string {
  if (existingCount + files.length > MAX_PRODUCT_IMAGES) return t("dashExtra.tooManyImages", { count: MAX_PRODUCT_IMAGES });
  for (const file of files) {
    if (!PRODUCT_IMAGE_TYPES.has(file.type)) return t("dashExtra.unsupportedFile", { name: file.name });
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) return t("dashExtra.fileTooLarge", { name: file.name });
  }
  return "";
}

async function uploadProductImageFiles(listingId: string, files: File[], onProgress: (index: number, progress: number) => void, t: (key: "dashExtra.imageUploadServiceError" | "dashExtra.imagesUploadError") => string): Promise<string[]> {
  const token = await (await import("@/lib/auth-token")).getAuthToken();
  return await new Promise((resolve, reject) => {
    const form = new FormData();
    files.forEach((file) => form.append("images", file));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/products/${encodeURIComponent(listingId)}/images`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        files.forEach((_, index) => onProgress(index, percent));
      }
    };
    xhr.onerror = () => reject(new Error(t("dashExtra.imageUploadServiceError")));
    xhr.onload = () => {
      let payload: { data?: { images?: string[] }; message?: string } | undefined;
      try { payload = JSON.parse(xhr.responseText) as { data?: { images?: string[] }; message?: string }; } catch { payload = undefined; }
      if (xhr.status < 200 || xhr.status >= 300) { reject(new Error(payload?.message || t("dashExtra.imagesUploadError"))); return; }
      resolve(Array.isArray(payload?.data?.images) ? payload.data.images : []);
    };
    xhr.send(form);
  });
}

function SellerListingSection() {
  const { t, apiRequest, money } = useFormat();
  const [listings, setListings] = useState<Row[]>([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editing, setEditing] = useState<Row | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const [selectedImages, setSelectedImages] = useState<ListingImage[]>([]);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState("");
  const [imageMessage, setImageMessage] = useState("");
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ page: String(page), limit: "12" });
    if (filter !== "all") query.set("status", filter);
    void apiRequest(`/products/seller/mine?${query}`).then((payload) => {
      if (!active) return;
      setListings(rowArray({ loading: false, data: payload.data }));
      setTotalPages(number(payload.pagination?.totalPages) ?? 1);
      setError("");
    }).catch((caught: unknown) => {
      if (active) setError(caught instanceof Error ? caught.message : t("dashExtra.listingsLoadError"));
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [filter, page, revision, apiRequest, t]);

  function resetImageSelection() {
    setSelectedImages((current) => {
      current.forEach((image) => { if (image.isLocal && image.url.startsWith("blob:")) URL.revokeObjectURL(image.url); });
      return [];
    });
    setImageError(""); setImageMessage(""); setDragActive(false);
  }
  function startEditing(listing: Row) { resetImageSelection(); setEditing(listing); setError(""); setMessage(""); }
  function stopEditing() { resetImageSelection(); setEditing(null); }
  function addSelectedFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (!files.length) return;
    const existingCount = listingImages(editing).length + selectedImages.filter((image) => image.isLocal).length;
    const validation = validateProductFiles(files, existingCount, t);
    if (validation) { setImageError(validation); return; }
    setImageError(""); setImageMessage("");
    setSelectedImages((current) => [...current, ...files.map((file) => ({ url: URL.createObjectURL(file), isLocal: true, file, progress: 0 }))]);
  }
  function removeSelectedImage(index: number) {
    setSelectedImages((current) => {
      const image = current[index];
      if (image?.isLocal && image.url.startsWith("blob:")) URL.revokeObjectURL(image.url);
      return current.filter((_, itemIndex) => itemIndex !== index);
    });
  }
  async function refreshEditingListing(listingId: string) {
    const payload = await apiRequest(`/products/seller/mine?page=1&limit=50`);
    const next = rowArray({ loading: false, data: payload.data }).find((item) => getId(item) === listingId);
    if (next) setEditing(next);
    setBusy(true); setRevision((value) => value + 1);
  }
  async function uploadSelectedImages(listingId: string) {
    const files = selectedImages.flatMap((image) => image.file ? [image.file] : []);
    if (!files.length) return [] as string[];
    const validation = validateProductFiles(files, listingImages(editing).length, t);
    if (validation) throw new Error(validation);
    setImageBusy(true); setImageError(""); setImageMessage("");
    setSelectedImages((current) => current.map((image) => image.isLocal ? { ...image, progress: 0, error: undefined } : image));
    try {
      const uploaded = await uploadProductImageFiles(listingId, files, (index, progress) => {
        setSelectedImages((current) => { let localIndex = -1; return current.map((image) => { if (!image.isLocal) return image; localIndex += 1; return localIndex === index ? { ...image, progress } : image; }); });
      }, t);
      setSelectedImages((current) => { current.forEach((image) => { if (image.isLocal && image.url.startsWith("blob:")) URL.revokeObjectURL(image.url); }); return []; });
      return uploaded;
    } finally { setImageBusy(false); }
  }
  async function handleUploadToListing() {
    const listingId = getId(editing ?? {});
    if (!listingId) { setImageError(t("dashExtra.saveFirstBeforeUpload")); return; }
    try {
      const uploaded = await uploadSelectedImages(listingId);
      if (uploaded.length) { setImageMessage(t(uploaded.length === 1 ? "dashExtra.uploadedOne" : "dashExtra.uploadedMany", { count: uploaded.length })); await refreshEditingListing(listingId); }
    } catch (caught) { setImageError(caught instanceof Error ? caught.message : t("dashExtra.imageUploadFailed")); }
  }
  async function removeExistingImage(imageUrl: string) {
    const listingId = getId(editing ?? {});
    if (!listingId) return;
    if (!window.confirm(t("dashExtra.removeImageConfirm"))) return;
    setImageBusy(true); setImageError(""); setImageMessage("");
    try {
      const response = await authenticatedFetch(`/products/${encodeURIComponent(listingId)}/images`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageUrl }) });
      const payload = await response.json().catch(() => undefined) as { message?: string } | undefined;
      if (!response.ok) throw new Error(payload?.message || t("dashExtra.imageRemoveError"));
      setImageMessage(payload?.message || t("dashExtra.imageRemoved"));
      await refreshEditingListing(listingId);
    } catch (caught) { setImageError(caught instanceof Error ? caught.message : t("dashExtra.imageRemoveError")); } finally { setImageBusy(false); }
  }
  async function saveListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const price = Number(form.get("price"));
    const quantity = Number(form.get("quantity"));
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1) { setError(t("dashExtra.positivePriceQuantity")); return; }
    const pendingFiles = selectedImages.flatMap((image) => image.file ? [image.file] : []);
    const fileValidation = validateProductFiles(pendingFiles, listingImages(editing).length, t);
    if (fileValidation) { setError(fileValidation); return; }
    setBusy(true); setError(""); setMessage(""); setImageError(""); setImageMessage("");
    try {
      const imageUrl = String(form.get("image") ?? "").trim();
      const payload = await apiRequest(editing ? `/products/${getId(editing)}` : "/products", {
        method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: String(form.get("title") ?? "").trim(), description: String(form.get("description") ?? "").trim(), price, category: String(form.get("category") ?? "").trim(), condition: String(form.get("condition") ?? "").trim(), location: String(form.get("location") ?? "").trim(), quantity, ...(imageUrl ? { image: imageUrl } : {}) }),
      });
      const savedId = objectId((payload.data as Row | undefined)?._id) || objectId((payload.data as Row | undefined)?.id) || getId(editing ?? {});
      let uploadNote = "";
      if (pendingFiles.length && savedId) {
        try {
          const uploaded = await uploadProductImageFiles(savedId, pendingFiles, (index, progress) => {
            setSelectedImages((current) => { let localIndex = -1; return current.map((image) => { if (!image.isLocal) return image; localIndex += 1; return localIndex === index ? { ...image, progress } : image; }); });
          }, t);
          if (uploaded.length) {
            uploadNote = t(uploaded.length === 1 ? "dashExtra.uploadNoteOne" : "dashExtra.uploadNoteMany", { count: uploaded.length });
            setSelectedImages((current) => { current.forEach((image) => { if (image.isLocal && image.url.startsWith("blob:")) URL.revokeObjectURL(image.url); }); return []; });
          }
        } catch (uploadCaught) {
          const uploadMessage = uploadCaught instanceof Error ? uploadCaught.message : t("dashExtra.imageUploadFailed");
          setMessage(t("dashExtra.saveWithUploadFailure", { message: payload.message || t("dashExtra.listingSaved") }));
          setImageError(uploadMessage);
          await refreshEditingListing(savedId);
          setBusy(false);
          return;
        }
      }
      setMessage(`${payload.message || t("dashExtra.listingSubmitted")}${uploadNote}`);
      formElement.reset(); setEditing(null); resetImageSelection(); setBusy(true); setRevision((value) => value + 1);
    } catch (caught) { setError(caught instanceof Error ? caught.message : t("dashExtra.listingSaveError")); } finally { setBusy(false); }
  }

  const currentImages = listingImages(editing);
  return <><SectionHeading title={t("dash.myListings")} description={t("dash.myListingsDesc")} />{error ? <p className="dashboard-inline-error" role="alert">{error}</p> : null}{message ? <p className="dashboard-success" role="status">{message}</p> : null}<div className="dashboard-listing-toolbar"><label>{t("dash.statusFilter")}<select onChange={(event) => { setBusy(true); setFilter(event.target.value); setPage(1); }} value={filter}><option value="all">{t("dash.allStatuses")}</option><option value="pending">{t("dash.pending")}</option><option value="approved">{t("dash.approved")}</option><option value="rejected">{t("dash.rejected")}</option></select></label><span>{busy ? t("dash.loadingListings") : t("dash.listingsOnPage", { count: String(listings.length) })}</span></div><div className="dashboard-seller-listings">{listings.map((listing) => { const id = getId(listing); const imageCount = listingImages(listing).length; return <article className="dashboard-panel dashboard-seller-listing" key={id}><MarketplaceImage alt={text(listing.title, t("dashExtra.listingFallback"))} className="dashboard-listing-image" src={safeImageUrl(listing.image)} /><div className="dashboard-seller-listing-copy"><div className="dashboard-review-heading"><h3>{text(listing.title, t("dashExtra.untitledListing"))}</h3><StatusBadge value={listing.approvalStatus || listing.listingStatus || listing.status} /></div><p>{text(listing.description, t("dashExtra.noDescription"))}</p><strong>{money(listing.price, typeof listing.currency === "string" ? listing.currency : "USD")}</strong><small>{t("dashExtra.quantityLabel", { count: number(listing.quantity) ?? "—" })} · {text(listing.category, t("dashExtra.uncategorised"))} · {t(imageCount === 1 ? "dashExtra.imageCountOne" : "dashExtra.imageCountMany", { count: imageCount })}</small>{text(listing.rejectionReason) ? <p className="dashboard-inline-error">{t("dashExtra.reasonLabel", { reason: text(listing.rejectionReason) })}</p> : null}<div className="dashboard-action-group"><button className="dashboard-small-button" onClick={() => startEditing(listing)} type="button">{t("dash.edit")}</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (window.confirm(t("dash.deleteListingConfirm"))) void apiRequest(`/products/${id}`, { method: "DELETE" }).then(() => { setMessage(t("dash.listingDeleted")); setRevision((v) => v + 1); }).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : t("dashExtra.listingDeleteError"))); }} type="button">{t("dash.delete")}</button></div></div></article>; })}</div><div className="dashboard-pagination"><button className="dashboard-small-button" disabled={page <= 1 || busy} onClick={() => { setBusy(true); setPage((value) => value - 1); }} type="button">{t("dash.previous")}</button><span>{t("dash.pageOf", { page: String(page), total: String(totalPages) })}</span><button className="dashboard-small-button" disabled={page >= totalPages || busy} onClick={() => { setBusy(true); setPage((value) => value + 1); }} type="button">{t("dash.next")}</button></div><form className="dashboard-application-form dashboard-listing-form" onSubmit={(event) => void saveListing(event)}><h3>{editing ? t("dash.editListing") : t("dash.createListing")}</h3><label>{t("dash.title")}<input defaultValue={text(editing?.title, "")} key={`${getId(editing ?? {})}-title`} maxLength={180} name="title" required /></label><label>{t("dash.description")}<textarea defaultValue={text(editing?.description, "")} key={`${getId(editing ?? {})}-description`} maxLength={5000} name="description" required rows={4} /></label><div className="dashboard-inline-form"><label>{t("dash.price")}<input defaultValue={number(editing?.price) ?? undefined} key={`${getId(editing ?? {})}-price`} min="0.01" name="price" required step="0.01" type="number" /></label><label>{t("dash.quantity")}<input defaultValue={number(editing?.quantity) ?? undefined} key={`${getId(editing ?? {})}-quantity`} min="0" name="quantity" required step="1" type="number" /></label></div><div className="dashboard-inline-form"><label>{t("dash.category")}<input defaultValue={text(editing?.category, "")} key={`${getId(editing ?? {})}-category`} maxLength={120} name="category" required /></label><label>{t("dash.condition")}<input defaultValue={text(editing?.condition, "")} key={`${getId(editing ?? {})}-condition`} maxLength={80} name="condition" required /></label><label>{t("dash.location")}<input defaultValue={text(editing?.location, "")} key={`${getId(editing ?? {})}-location`} maxLength={120} name="location" required /></label></div><label>{t("dash.fallbackImageUrl")}<input defaultValue={text(editing?.image, "")} key={`${getId(editing ?? {})}-image`} maxLength={2048} name="image" placeholder="https://…" type="url" /></label><div className="dashboard-image-manager"><div className="dashboard-image-manager-heading"><div><h4>{t("dash.productImages")}</h4><p>{t("dash.productImagesHelp")}</p></div>{editing ? <span className="dashboard-footnote">{t("dash.editing")}: {text(editing.title, t("dashExtra.listingTitleFallback"))}</span> : <span className="dashboard-footnote">{t("dash.newListing")}</span>}</div>{imageError ? <p className="dashboard-inline-error" role="alert">{imageError}</p> : null}{imageMessage ? <p className="dashboard-success" role="status">{imageMessage}</p> : null}{editing ? <div className="dashboard-image-block"><p className="dashboard-image-block-title">{t("dash.currentImages")}</p>{currentImages.length ? <div className="dashboard-image-grid">{currentImages.map((image) => <figure className="dashboard-image-card" key={image.url}><MarketplaceImage alt={t("dashExtra.currentImageAlt")} className="dashboard-image-thumb" src={safeImageUrl(image.url)} /><figcaption><span className="dashboard-image-name" title={image.url}>{t("dash.storedImage")}</span><button className="dashboard-small-button dashboard-small-danger" disabled={imageBusy} onClick={() => void removeExistingImage(image.url)} type="button">{t("dash.remove")}</button></figcaption></figure>)}</div> : <p className="dashboard-footnote">{t("dash.noImagesYet")}</p>}</div> : <p className="dashboard-footnote">{t("dash.selectImagesHint")}</p>}<label className={`dashboard-dropzone${dragActive ? " is-active" : ""}`} onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }} onDragLeave={(event) => { event.preventDefault(); if (event.currentTarget === event.target) setDragActive(false); }} onDragOver={(event) => { event.preventDefault(); setDragActive(true); }} onDrop={(event) => { event.preventDefault(); setDragActive(false); addSelectedFiles(event.dataTransfer.files); }}><input accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { if (event.target.files) addSelectedFiles(event.target.files); event.target.value = ""; }} type="file" /><strong>{t("dash.dropImages")}</strong><span>{t("dash.dropImagesHint")}</span></label>{selectedImages.length ? <div className="dashboard-image-block"><p className="dashboard-image-block-title">{t("dash.selectedImages")}</p><div className="dashboard-image-grid">{selectedImages.map((image, index) => <figure className="dashboard-image-card" key={`${image.url}-${index}`}><MarketplaceImage alt={image.file?.name || t("dashExtra.selectedImageAlt")} className="dashboard-image-thumb" src={image.url} /><figcaption><span className="dashboard-image-name" title={image.file?.name}>{image.file?.name || t("dashExtra.selectedImageName")}</span>{typeof image.progress === "number" && imageBusy ? <div className="dashboard-upload-progress" aria-label={t("dashExtra.uploadProgressAria")}><span style={{ width: `${image.progress}%` }} /></div> : null}<button className="dashboard-small-button" disabled={imageBusy} onClick={() => removeSelectedImage(index)} type="button">{t("dash.remove")}</button></figcaption></figure>)}</div>{editing ? <button className="dashboard-button dashboard-button-subtle" disabled={imageBusy || !selectedImages.some((image) => image.isLocal)} onClick={() => void handleUploadToListing()} type="button">{imageBusy ? t("dash.uploadingImages") : t("dash.uploadSelectedImages")}</button> : <p className="dashboard-footnote">{t("dash.selectedImagesAutoUpload")}</p>}</div> : <p className="dashboard-footnote">{t("dash.noNewImages")}</p>}</div><p className="dashboard-footnote">{t("dash.imageModerationNote")}</p><div className="dashboard-action-group"><button className="dashboard-button" disabled={busy || imageBusy} type="submit">{busy ? t("dash.saving") : editing ? t("dash.saveChanges") : t("dash.submitForApproval")}</button>{editing ? <button className="dashboard-button dashboard-button-subtle" onClick={stopEditing} type="button">{t("dash.cancelEdit")}</button> : null}</div></form></>;
}
function BuyerReviews({ rows, orders, act, actionError, refresh }: { rows: Row[]; orders: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; actionError: string; refresh: () => void }) {
  const { t, apiRequest } = useFormat();
  const [formOrder, setFormOrder] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [rating, setRating] = useState(5);
  const reviewedOrders = new Set(rows.map((review) => objectId(review.orderId)).filter(Boolean));
  const eligible = orders.filter((order) => order.status === "delivered" && order.paymentStatus === "paid" && objectId(order.id) && !reviewedOrders.has(objectId(order.id)));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const payload = await apiRequest("/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: formOrder, rating, text: String(form.get("text") ?? "").trim() }) });
      setMessage(payload.message || t("dash.reviewSubmitted"));
      setFormOrder("");
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("dashExtra.reviewSubmitError"));
    } finally {
      setBusy(false);
    }
  }
  return <><SectionHeading title={t("dashboard.myReviews")} description={t("dash.myReviewsDesc")} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}{error ? <p className="dashboard-inline-error" role="alert">{error}</p> : null}{message ? <p className="dashboard-success" role="status">{message}</p> : null}{eligible.length ? <form className="dashboard-inline-form dashboard-review-form" onSubmit={(event) => void submit(event)}><label>{t("dash.eligiblePurchase")}<select onChange={(event) => setFormOrder(event.target.value)} required value={formOrder}><option value="">{t("dash.chooseOrder")}</option>{eligible.map((order) => { const id = objectId(order.id); const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {}; return <option key={id} value={id}>{text(snapshot.title, t("dashExtra.purchasedListing"))} · {id.slice(-8)}</option>; })}</select></label><fieldset className="dashboard-rating-picker"><legend>{t("dash.ratingOutOf", { rating: String(rating) })}</legend>{[1, 2, 3, 4, 5].map((value) => <button aria-label={t("dashExtra.rateStarsAria", { value })} aria-pressed={rating === value} className={value <= rating ? "is-selected" : ""} key={value} onClick={() => setRating(value)} type="button">★</button>)}</fieldset><label>{t("dash.reviewText")}<textarea maxLength={2000} minLength={3} name="text" required rows={3} /></label><button className="dashboard-button" disabled={busy || !formOrder} type="submit">{busy ? t("dash.submitting") : t("dash.submitReview")}</button></form> : null}{rows.length ? <div className="dashboard-review-list">{rows.map((review, index) => <BuyerReviewCard key={getId(review) || index} review={review} act={act} />)}</div> : eligible.length ? null : <EmptyState title={t("dash.noReviewsTitle")} description={t("dash.noReviewsDesc")} />}</>;
}

function BuyerReviewCard({ review, act }: { review: Row; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void> }) {
  const { t, dateLabel } = useFormat();
  const [editing, setEditing] = useState(false);
  const id = getId(review);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await act(`/reviews/${id}`, "PATCH", { rating: Number(form.get("rating")), text: String(form.get("text") ?? "").trim() });
    setEditing(false);
  }
  return <article className="dashboard-panel"><div className="dashboard-review-heading"><div><strong>{number(review.rating) ?? "—"} / 5</strong><span className="dashboard-review-stars" aria-label={t("dashExtra.ratingStarsAria", { value: number(review.rating) ?? 0 })}>{"★".repeat(number(review.rating) ?? 0)}</span></div><StatusBadge value={review.status} /></div>{editing ? <form className="dashboard-review-edit" onSubmit={(event) => void save(event)}><label>{t("dash.rating")}<select defaultValue={String(number(review.rating) ?? 5)} name="rating"><option value="5">{t("dashExtra.ratingExcellent")}</option><option value="4">{t("dashExtra.ratingGood")}</option><option value="3">{t("dashExtra.ratingOkay")}</option><option value="2">{t("dashExtra.ratingPoor")}</option><option value="1">{t("dashExtra.ratingVeryPoor")}</option></select></label><label>{t("dash.reviewText")}<textarea defaultValue={text(review.text, "")} maxLength={2000} minLength={3} name="text" required rows={3} /></label><button className="dashboard-small-button" type="submit">{t("dash.saveReview")}</button><button className="dashboard-small-button dashboard-button-subtle" onClick={() => setEditing(false)} type="button">{t("dash.cancel")}</button></form> : <><p>{text(review.text, t("dashExtra.noReviewText"))}</p><small>{t("dashExtra.productLabel", { id: objectId(review.productId) || "—" })} · {dateLabel(review.createdAt)}</small></>}{id ? <div className="dashboard-action-group">{!editing ? <button className="dashboard-small-button" onClick={() => setEditing(true)} type="button">{t("dash.editReview")}</button> : null}<button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (window.confirm(t("dash.deleteReviewConfirm"))) void act(`/reviews/${id}`, "DELETE"); }} type="button">{t("dash.deleteReview")}</button></div> : null}</article>;
}

function AdminReviews({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  const { t, dateLabel } = useFormat();
  return <><SectionHeading title={t("dash.reviewModeration")} description={t("dash.reviewModerationDesc")} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={[t("dash.reviewText"), t("dash.rating"), t("dash.product"), t("dash.submitted"), t("dash.status"), t("dash.actions")]} empty={<EmptyState title={t("dash.noReviewsModerate")} description={t("dash.noReviewsModerateDesc")} />}>{rows.map((review, index) => { const id = getId(review); return <tr key={id || index}><td>{text(review.text, t("dashExtra.noReviewText"))}</td><td>{number(review.rating) ?? "—"} / 5</td><td className="dashboard-mono">{objectId(review.productId) || "—"}</td><td>{dateLabel(review.createdAt)}</td><td><StatusBadge value={review.status} /></td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" disabled={review.status === "approved"} onClick={() => void act(`/admin/reviews/${id}/status`, "PATCH", { status: "approved" })} type="button">{t("dash.approve")}</button><button className="dashboard-small-button dashboard-small-danger" disabled={review.status === "rejected"} onClick={() => void act(`/admin/reviews/${id}/status`, "PATCH", { status: "rejected" })} type="button">{t("dash.reject")}</button><button className="dashboard-small-button" disabled={review.status === "hidden"} onClick={() => void act(`/admin/reviews/${id}/status`, "PATCH", { status: "hidden" })} type="button">{t("dash.hide")}</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">{t("dash.refreshReviews")}</button></>;
}

function AnalyticsView({ role, data }: { role: DashboardRole; data: unknown }) {
  const { t, money, dateLabel } = useFormat();
  const value = isRow(data) ? data : {};
  if (role === "seller") {
    return <><SectionHeading title={t("dash.salesPerformance")} description={t("dash.salesPerformanceDesc")} /><div className="dashboard-metrics"><Metric label={t("dash.paidRevenue")} value={money(value.successfulRevenue)} icon={<ChartNoAxesCombined size={19} />} /><Metric label={t("dash.totalOrders")} value={number(value.paidOrders) ?? "?"} icon={<ShoppingBag size={19} />} /></div><SectionHeading title={t("dash.revenueTrend")} description={t("dash.revenueTrendDesc")} /><TrendTable rows={listData(value.trend)} /></>;
  }
  const users = isRow(value.users) ? value.users : {};
  const products = isRow(value.products) ? value.products : {};
  return <><SectionHeading title={t("dash.platformPerformance")} description={t("dash.platformPerformanceDesc")} /><div className="dashboard-metrics"><Metric label={t("dash.paidRevenue")} value={money(value.successfulRevenue)} icon={<ChartNoAxesCombined size={19} />} /><Metric label={t("dash.totalOrders")} value={number(value.paidOrders) ?? "?"} icon={<ShoppingBag size={19} />} /><Metric label={t("dash.usersLabel")} value={number(value.totalUsers) ?? "—"} icon={<Users size={19} />} /><Metric label={t("dash.approvedSellers")} value={number(value.approvedSellers) ?? "—"} icon={<Store size={19} />} /></div><SectionHeading title={t("dash.salesTrend")} /><TrendTable rows={listData(value.trend)} /><SectionHeading title={t("dash.ordersByStatus")} /><StatusCounts rows={listData(value.ordersByStatus)} /><SectionHeading title={t("dash.listingsByStatus")} /><StatusCounts rows={listData(products.listingsByStatus)} /><SectionHeading title={t("dash.userRegistrations")} /><DataTable headers={[t("dash.period"), t("dash.registrations")]} empty={<EmptyState title={t("dash.noRegistrationData")} description={t("dash.noRegistrationDataDesc")} />}>{listData(users.registrations).map((item, index) => <tr key={`${text(item.date)}-${index}`}><td>{dateLabel(item.date)}</td><td>{number(item.registrations) ?? "—"}</td></tr>)}</DataTable></>;
}

function TrendTable({ rows }: { rows: Row[] }) {
  const { t, dateLabel, money } = useFormat();
  return <DataTable headers={[t("dash.period"), t("dash.revenue"), t("dash.totalOrders")]} empty={<EmptyState title={t("dash.noTrendData")} description={t("dash.noTrendDataDesc")} />}>{rows.map((row, index) => <tr key={`${text(row.date)}-${index}`}><td>{dateLabel(row.date)}</td><td>{money(row.revenue)}</td><td>{number(row.orders) ?? "—"}</td></tr>)}</DataTable>;
}

function AdminApplications({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  const { t, dateLabel } = useFormat();
  return <><SectionHeading title={t("dash.pendingSellerApplications")} description={t("dash.pendingSellerApplicationsDesc")} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={[t("dash.applicantId"), t("dash.business"), t("dash.description"), t("dash.submittedLabel"), t("dash.actions")]} empty={<EmptyState title={t("dash.noPendingApplications")} description={t("dash.noPendingApplicationsDesc")} />}>{rows.map((app, index) => { const id = getId(app); return <tr key={id || index}><td className="dashboard-mono">{objectId(app.userId) || "—"}</td><td>{text(app.businessName)}</td><td className="dashboard-description-cell">{text(app.businessDescription)}</td><td>{dateLabel(app.createdAt)}</td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" onClick={() => { if (window.confirm(t("dash.approveSellerConfirm"))) void act(`/admin/seller-applications/${id}/approve`, "PATCH"); }} type="button">{t("dash.approve")}</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (!window.confirm(t("dash.rejectSellerConfirm"))) return; const reason = window.prompt(t("dash.rejectReasonPrompt")); void act(`/admin/seller-applications/${id}/reject`, "PATCH", reason?.trim() ? { reason: reason.trim() } : {}); }} type="button">{t("dash.reject")}</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">{t("dash.refreshApplications")}</button></>;
}

function AdminListings({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  const { t, dateLabel, money } = useFormat();
  return <><SectionHeading title={t("dash.pendingListingModeration")} description={t("dash.pendingListingModerationDesc")} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={[t("dash.listing"), t("dash.sellerId"), t("dash.category"), t("dash.price"), t("dash.submittedLabel"), t("dash.actions")]} empty={<EmptyState title={t("dash.noPendingListings")} description={t("dash.noPendingListingsDesc")} />}>{rows.map((row, index) => { const id = getId(row); return <tr key={id || index}><td><strong>{text(row.title, t("dashExtra.untitledListing"))}</strong><small className="dashboard-table-description">{text(row.description, t("dashExtra.noDescription"))}</small></td><td className="dashboard-mono">{objectId(row.sellerId) || "—"}</td><td>{text(row.category || row.categorySlug)}</td><td>{money(row.price, typeof row.currency === "string" ? row.currency : "USD")}</td><td>{dateLabel(row.createdAt)}</td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" onClick={() => { if (window.confirm(t("dash.approveListingConfirm"))) void act(`/admin/products/${id}/approve`, "PATCH", {}); }} type="button">{t("dash.approve")}</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { const reason = window.prompt(t("dash.rejectListingPrompt")); if (reason?.trim()) void act(`/admin/products/${id}/reject`, "PATCH", { reason: reason.trim() }); }} type="button">{t("dash.reject")}</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">{t("dash.refreshModerationQueue")}</button></>;
}

function AdminCategories({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  const { t } = useI18n();
  const [formOpen, setFormOpen] = useState(false);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await act("/admin/categories", "POST", { name: String(form.get("name") ?? "").trim(), description: String(form.get("description") ?? "").trim() });
    setFormOpen(false);
  }
  return <><SectionHeading title={t("dash.categoryManagement")} description={t("dash.categoryManagementDesc")} action={<button className="dashboard-button" onClick={() => setFormOpen((value) => !value)} type="button"><Plus size={16} /> {t("dash.addCategory")}</button>} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}{formOpen ? <form className="dashboard-inline-form" onSubmit={(event) => void create(event)}><label>{t("dash.categoryName")}<input maxLength={100} minLength={2} name="name" required /></label><label>{t("dash.description")}<input maxLength={1000} name="description" /></label><button className="dashboard-button" type="submit">{t("dash.createCategory")}</button></form> : null}<DataTable headers={[t("dash.category"), t("dash.slug"), t("dash.description"), t("dash.status"), t("dash.actions")]} empty={<EmptyState title={t("dash.noCategories")} description={t("dash.noCategoriesDesc")} />}>{rows.map((row, index) => { const id = getId(row); const active = row.isActive === true; return <tr key={id || index}><td>{text(row.name)}</td><td className="dashboard-mono">{text(row.slug)}</td><td>{text(row.description)}</td><td><StatusBadge value={active ? "active" : "inactive"} /></td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" onClick={() => { const name = window.prompt(t("dashExtra.categoryNamePrompt"), text(row.name, "")); if (name?.trim()) void act(`/admin/categories/${id}`, "PATCH", { name: name.trim() }); }} type="button">{t("dash.rename")}</button><button className="dashboard-small-button" onClick={() => void act(`/admin/categories/${id}/status`, "PATCH", { isActive: !active })} type="button">{active ? t("dash.deactivate") : t("dash.activate")}</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (window.confirm(t("dash.deleteCategoryConfirm"))) void act(`/admin/categories/${id}`, "DELETE"); }} type="button">{t("dash.delete")}</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">{t("dash.refreshCategories")}</button></>;
}

function SellerApplicationPanel({ refresh }: { refresh: () => void }) {
  const { t, apiRequest, dateLabel } = useFormat();
  const [application, setApplication] = useState<Resource>({ loading: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void apiRequest("/seller-applications/me").then((payload) => { if (active) setApplication({ loading: false, data: payload.application }); }).catch((caught: unknown) => {
      if (!active) return;
      const message = caught instanceof Error ? caught.message : t("dashExtra.applicationStatusError");
      if (message.toLowerCase().includes("404") || message.toLowerCase().includes("not found")) setApplication({ loading: false, data: null });
      else setApplication({ loading: false, error: message });
    });
    return () => { active = false; };
  }, [refresh, apiRequest, t]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      const result = await apiRequest("/seller-applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessName: String(form.get("businessName") ?? "").trim(), businessDescription: String(form.get("businessDescription") ?? "").trim(), identityDocument: { type: String(form.get("documentType") ?? ""), number: String(form.get("documentNumber") ?? "").trim() } }) });
      setApplication({ loading: false, data: result.application });
    } catch (caught) { setError(caught instanceof Error ? caught.message : t("dashExtra.applicationSubmitError")); }
    finally { setBusy(false); }
  }
  return <section className="dashboard-application"><SectionHeading title={t("dash.sellerApplication")} description={t("dash.sellerApplicationDesc")} />{application.loading ? <LoadingPanel /> : application.error ? <ErrorState message={application.error} /> : isRow(application.data) ? <article className="dashboard-panel"><div className="dashboard-application-heading"><h3>{text(application.data.businessName, t("dash.sellerApplication"))}</h3><StatusBadge value={application.data.status} /></div><p>{text(application.data.businessDescription)}</p>{application.data.rejectionReason ? <p className="dashboard-inline-error">{text(application.data.rejectionReason)}</p> : null}<small>{t("dash.submittedLabel")} {dateLabel(application.data.createdAt)}</small></article> : <form className="dashboard-application-form" onSubmit={(event) => void submit(event)}><p>{t("dash.submitSellerApplication")}</p>{error ? <p className="dashboard-inline-error" role="alert">{error}</p> : null}<label>{t("dash.businessName")}<input maxLength={120} minLength={2} name="businessName" required /></label><label>{t("dash.businessDescription")}<textarea maxLength={2000} minLength={20} name="businessDescription" required rows={4} /></label><div className="dashboard-inline-form"><label>{t("dash.documentType")}<select name="documentType" required><option value="">{t("dash.selectType")}</option><option value="nid">{t("dash.nationalId")}</option><option value="passport">{t("dash.passport")}</option><option value="other">{t("dash.other")}</option></select></label><label>{t("dash.documentNumber")}<input autoComplete="off" maxLength={128} minLength={4} name="documentNumber" required /></label></div><button className="dashboard-button" disabled={busy} type="submit">{busy ? <LoaderCircle className="auth-spinner" size={16} /> : null}{t("dash.submitApplication")}</button></form>}</section>;
}
