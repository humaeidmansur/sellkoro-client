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

const sectionTitles: Record<string, string> = {
  overview: "Overview", orders: "Orders", reviews: "Reviews", profile: "Profile",
  settings: "Account settings", listings: "Listings", analytics: "Analytics", application: "Seller application",
  applications: "Seller applications", moderation: "Listing moderation",
  categories: "Categories", users: "User management",
};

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

function money(value: unknown, currency = "USD"): string {
  const amount = number(value);
  if (amount === undefined) return "—";
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(amount);
  }
}

function dateLabel(value: unknown): string {
  if (!(typeof value === "string" || value instanceof Date)) return "—";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date) : "—";
}

function human(value: unknown): string {
  return text(value, "Unknown").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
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

async function request(path: string, init?: RequestInit): Promise<ApiData> {
  const response = await authenticatedFetch(path, init);
  const payload = await response.json().catch(() => undefined) as ApiData | undefined;
  if (!response.ok) throw new Error(payload?.message || `SellKoro request failed (${response.status}).`);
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
  return <span className={`dashboard-status is-${statusTone(value)}`}>{human(value)}</span>;
}

function LoadingPanel() {
  return <div aria-label="Loading dashboard data" className="dashboard-loading" role="status"><Skeleton height="2.1rem" width="13rem" /><Skeleton height="7rem" /><Skeleton height="12rem" /></div>;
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
  return <div className="dashboard-denied"><Shield aria-hidden="true" size={25} /><h1>Dashboard access unavailable</h1><p>{reason}</p><Link className="dashboard-button" href="/account">Return to account</Link></div>;
}

function roleFor(roles: string[]): DashboardRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("seller")) return "seller";
  return "buyer";
}

export function Dashboard({ section }: { section: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, roles, sellerStatus, isAuthenticated, isPending, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resource, setResource] = useState<Resource>({ loading: true });
  const [revision, setRevision] = useState(0);
  const [actionError, setActionError] = useState("");
  const role = roleFor(roles);
  const currentSection = section[0] || "overview";
  const detailId = section[1] || "";
  const title = sectionTitles[currentSection] || "Dashboard";
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const navigation = useMemo(() => {
    if (role === "admin") return [
      { href: "/dashboard", title: "Overview", icon: <LayoutDashboard size={17} /> },
      { href: "/assistant", title: "Shopping assistant", icon: <Sparkles size={17} /> },
      { href: "/dashboard/applications", title: "Seller applications", icon: <Users size={17} /> },
      { href: "/dashboard/moderation", title: "Listing moderation", icon: <PackageCheck size={17} /> },
      { href: "/dashboard/orders", title: "Orders", icon: <ClipboardList size={17} /> },
      { href: "/dashboard/reviews", title: "Review moderation", icon: <Star size={17} /> },
      { href: "/dashboard/categories", title: "Categories", icon: <FolderTree size={17} /> },
      { href: "/dashboard/analytics", title: "Analytics", icon: <ChartNoAxesCombined size={17} /> },
      { href: "/dashboard/profile", title: "Profile", icon: <BadgeCheck size={17} /> },
    ];
    if (role === "seller") return [
      { href: "/dashboard", title: "Overview", icon: <LayoutDashboard size={17} /> },
      { href: "/assistant", title: "Shopping assistant", icon: <Sparkles size={17} /> },
      { href: "/dashboard/listings", title: "Listings", icon: <Package size={17} /> },
      { href: "/dashboard/orders", title: "Orders", icon: <ClipboardList size={17} /> },
      { href: "/dashboard/analytics", title: "Analytics", icon: <ChartNoAxesCombined size={17} /> },
      { href: "/dashboard/profile", title: "Profile", icon: <BadgeCheck size={17} /> },
    ];
    return [
      { href: "/dashboard", title: "Overview", icon: <LayoutDashboard size={17} /> },
      { href: "/assistant", title: "Shopping assistant", icon: <Sparkles size={17} /> },
      { href: "/dashboard/orders", title: "My orders", icon: <ShoppingBag size={17} /> },
      { href: "/dashboard/reviews", title: "My reviews", icon: <Star size={17} /> },
      { href: "/dashboard/application", title: "Seller application", icon: <Store size={17} /> },
      { href: "/dashboard/profile", title: "My profile", icon: <BadgeCheck size={17} /> },
      { href: "/dashboard/settings", title: "Settings", icon: <Shield size={17} /> },
    ];
  }, [role]);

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
        request("/admin/analytics/sales?interval=month"),
        request("/admin/analytics/users?interval=month"),
        request("/admin/analytics/products"),
      ]).then(([sales, users, products]) => {
        if (active) setResource({ loading: false, data: {
          ...(isRow(sales.data) ? sales.data : {}),
          totalUsers: isRow(users.data) ? users.data.totalUsers : undefined,
          approvedSellers: isRow(users.data) ? users.data.approvedSellers : undefined,
          users: isRow(users.data) ? users.data : {},
          products: isRow(products.data) ? products.data : {},
        } });
      }).catch((error: unknown) => {
        if (active) setResource({ loading: false, error: error instanceof Error ? error.message : "Could not load analytics." });
      });
      return () => { active = false; };
    }

    if (role === "buyer" && currentSection === "reviews") {
      let active = true;
      void Promise.all([
        request("/reviews/my-reviews?page=1&limit=50"),
        request("/orders/my-orders?page=1&limit=100"),
      ]).then(([reviews, orders]) => {
        if (active) setResource({ loading: false, data: { reviews: reviews.data, orders: orders.data } });
      }).catch((error: unknown) => {
        if (active) setResource({ loading: false, error: error instanceof Error ? error.message : "Could not load review data." });
      });
      return () => { active = false; };
    }

    if (!base) {
      return;
    }
    let active = true;
    void request(base).then((payload) => {
      if (!active) return;
      if (currentSection === "applications") setResource({ loading: false, data: payload.applications ?? [] });
      else if (currentSection === "application") setResource({ loading: false, data: payload.application });
      else setResource({ loading: false, data: unwrap(payload) });
    }).catch((error: unknown) => {
      if (active) setResource({ loading: false, error: error instanceof Error ? error.message : "Could not load dashboard data." });
    });
    return () => { active = false; };
  }, [currentSection, detailId, isAuthenticated, isPending, pathname, refresh, revision, role, router, sellerStatus]);

  async function doAction(path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) {
    setActionError("");
    try {
      await request(path, { method, ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
      refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "The action could not be completed.");
    }
  }

  async function logout() {
    await signOut();
    router.replace("/");
    router.refresh();
  }

  if (isPending || !isAuthenticated) return <><Header /><main className="dashboard-page"><div className="dashboard-frame"><LoadingPanel /></div></main><Footer /></>;
  if (role === "seller" && sellerStatus !== "approved") {
    return <><Header /><main className="dashboard-page"><div className="dashboard-frame"><DashboardDenied reason={`Seller access is ${human(sellerStatus).toLowerCase()}. Seller tools are available only after administrator approval.`} /><SellerApplicationPanel refresh={refresh} /></div></main><Footer /></>;
  }
  const restricted = (role !== "admin" && ["applications", "moderation", "categories", "users"].includes(currentSection))
    || (role === "buyer" && ["listings", "analytics"].includes(currentSection))
    || (role === "seller" && ["reviews", "settings", "application"].includes(currentSection))
  ;
  if (restricted) return <><Header /><main className="dashboard-page"><div className="dashboard-frame"><DashboardDenied reason="Your authenticated account does not have permission to view this dashboard section." /></div></main><Footer /></>;

  const activeHref = navigation.find((item) => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)))?.href;
  const userName = text(user?.name, "SellKoro member");
  const userEmail = text(user?.email, "");
  const staticSection = ["profile", "settings", "listings", "application", "users"].includes(currentSection);
  const body = resource.loading && !staticSection ? <LoadingPanel /> : resource.error
    ? <ErrorState message={resource.error} action={<Button onClick={refresh}>Try again</Button>} />
    : <DashboardContent role={role} section={currentSection} detailId={detailId} resource={resource} actionError={actionError} act={doAction} refresh={refresh} userName={userName} userEmail={userEmail} sellerStatus={sellerStatus} />;

  return (
    <>
      <Header />
      <main className="dashboard-page">
        <div className="dashboard-frame">
          <aside aria-label="Dashboard navigation" className={`dashboard-sidebar${drawerOpen ? " is-open" : ""}`}>
            <div className="dashboard-brand"><span className="dashboard-brand-icon"><Store size={19} /></span><div><strong>{role === "admin" ? "Admin workspace" : role === "seller" ? "Seller studio" : "Buyer account"}</strong><small>SellKoro dashboard</small></div><button aria-label="Close dashboard navigation" className="dashboard-drawer-close" onClick={() => setDrawerOpen(false)} type="button"><X size={18} /></button></div>
            <nav className="dashboard-nav">
              <p className="dashboard-nav-label">Workspace</p>
              {navigation.map((item) => <Link aria-current={activeHref === item.href ? "page" : undefined} className={activeHref === item.href ? "is-active" : ""} href={item.href} key={item.href} onClick={() => setDrawerOpen(false)}>{item.icon}<span>{item.title}</span></Link>)}
              {role === "admin" ? <p className="dashboard-nav-hint">User directory is not available in the current API.</p> : null}
              {role === "seller" ? <p className="dashboard-nav-hint">Listing files require configured persistent storage; image URLs are supported.</p> : null}
            </nav>
            <div className="dashboard-sidebar-bottom"><Link href="/products"><Boxes size={16} /> Explore marketplace</Link><button onClick={() => void logout()} type="button"><LogOut size={16} /> Log out</button></div>
          </aside>
          {drawerOpen ? <button aria-label="Close navigation" className="dashboard-drawer-backdrop" onClick={() => setDrawerOpen(false)} type="button" /> : null}
          <section className="dashboard-main">
            <div className="dashboard-topbar"><button aria-label="Open dashboard navigation" className="dashboard-menu-button" onClick={() => setDrawerOpen(true)} type="button"><Menu size={19} /></button><div className="dashboard-breadcrumb"><span>Workspace</span><ChevronDown aria-hidden="true" size={13} /><strong>{title}</strong></div><div className="dashboard-user"><ProfileAvatar email={userEmail} image={user?.image} name={user?.name} /><div><strong>{userName}</strong><span>{userEmail}</span></div></div></div>
            <div className="dashboard-content"><header className="dashboard-page-heading"><div><p className="eyebrow">{role === "admin" ? "Platform administration" : role === "seller" ? "Seller workspace" : "Your marketplace activity"}</p><h1>{title}</h1></div><span className="dashboard-role-pill"><Shield size={14} />{role === "admin" ? "Administrator" : role === "seller" ? "Approved seller" : "Buyer"}</span></header>{body}</div>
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
  const rows = rowArray(resource);
  if (section === "profile") return <div className="dashboard-profile"><article className="dashboard-panel"><h2>Account details</h2><dl className="dashboard-account-details"><div><dt>Name</dt><dd>{userName}</dd></div><div><dt>Email</dt><dd>{userEmail || "Not provided"}</dd></div></dl></article><ProfilePicturePanel /><EditProfileForm /></div>;
  if (section === "settings") return <article className="dashboard-panel"><h2>Account settings</h2><p>Authentication is managed by your existing Better Auth account.</p><p>Profile display name is updated with Edit Profile; profile pictures use the profile picture panel.</p><Link className="dashboard-button dashboard-button-subtle" href="/account">Open account details</Link></article>;
  if (section === "application" && role === "buyer") return <SellerApplicationPanel refresh={refresh} />;
  if (section === "listings" && role === "seller") return <SellerListingSection />;
  if (section === "users" && role === "admin") return <EmptyState title="User management is not supported" description="The backend exposes user counts and analytics, but no user-list or account-management endpoints." />;
  if (section === "applications" && role === "admin") return <AdminApplications rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "moderation" && role === "admin") return <AdminListings rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "reviews" && role === "admin") return <AdminReviews rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "categories" && role === "admin") return <AdminCategories rows={rows} act={act} refresh={refresh} actionError={actionError} />;
  if (section === "orders") {
    if (detailId) return role === "buyer" || role === "admin"
      ? <BuyerOrderDetail id={detailId} role={role} refresh={refresh} actionError={actionError} act={act} />
      : <EmptyState title="Order details are not available" description="The seller API provides an owned-order list and status updates, but no seller-specific order detail endpoint." />;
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
  const pending = rows.filter((order) => ["pending", "confirmed", "processing", "shipped"].includes(String(order.status))).length;
  const completed = rows.filter((order) => order.status === "delivered").length;
  return <><div className="dashboard-welcome"><div><h2>Welcome back, {userName.split(" ")[0]}.</h2><p>Here is a snapshot of your marketplace activity.</p></div><Link className="dashboard-button" href="/products">Explore products</Link></div>{sellerStatus !== "not_applied" ? <article className="dashboard-notice"><Store size={18} /><div><strong>Seller application: {human(sellerStatus)}</strong><p>Seller privileges require administrator approval. <Link href="/dashboard/application">View your application status</Link></p></div></article> : null}<div className="dashboard-metrics"><Metric label="Orders shown" value={rows.length} detail="Latest page" icon={<ShoppingBag size={19} />} /><Metric label="In progress" value={pending} icon={<Activity size={19} />} /><Metric label="Delivered" value={completed} icon={<PackageCheck size={19} />} /></div><SectionHeading title="Recent orders" action={<Link className="dashboard-text-link" href="/dashboard/orders">View all available</Link>} /><BuyerOrderCards rows={rows.slice(0, 5)} /></>;
}

function SellerOverview({ data }: { data: unknown }) {
  const value = isRow(data) ? data : {};
  const statuses = listData(value.ordersByStatus);
  return <><div className="dashboard-welcome"><div><h2>Your seller workspace</h2><p>Statistics are returned by seller-scoped backend analytics.</p></div><Link className="dashboard-button dashboard-button-subtle" href="/dashboard/analytics">View analytics</Link></div><div className="dashboard-metrics"><Metric label="Total listings" value={number(value.totalListings) ?? "—"} icon={<Package size={19} />} /><Metric label="Active listings" value={number(value.activeListings) ?? "—"} icon={<BadgeCheck size={19} />} /><Metric label="Pending approval" value={number(value.pendingListings) ?? "—"} icon={<Activity size={19} />} /><Metric label="Orders received" value={number(value.totalOrders) ?? "—"} icon={<ClipboardList size={19} />} /><Metric label="Paid revenue" value={money(value.successfulRevenue)} detail={`${number(value.paidOrders) ?? 0} paid orders`} icon={<ChartNoAxesCombined size={19} />} /></div><SectionHeading title="Order status" description="Counts come from your authenticated seller-scoped analytics." /><StatusCounts rows={statuses} /></>;
}

function AdminOverview({ data }: { data: unknown }) {
  const value = isRow(data) ? data : {};
  return <><div className="dashboard-welcome"><div><h2>Platform overview</h2><p>Current totals supplied by administrator analytics.</p></div><Link className="dashboard-button dashboard-button-subtle" href="/dashboard/analytics">Platform analytics</Link></div><div className="dashboard-metrics"><Metric label="Users" value={number(value.totalUsers) ?? "—"} icon={<Users size={19} />} /><Metric label="Approved sellers" value={number(value.approvedSellers) ?? "—"} icon={<Store size={19} />} /><Metric label="Listings" value={number(value.totalListings) ?? "—"} icon={<Package size={19} />} /><Metric label="Pending listings" value={number(value.pendingListings) ?? "—"} icon={<Activity size={19} />} /><Metric label="Orders" value={number(value.totalOrders) ?? "—"} icon={<ClipboardList size={19} />} /><Metric label="Paid revenue" value={money(value.successfulRevenue)} detail={`${number(value.paidOrders) ?? 0} paid orders`} icon={<ChartNoAxesCombined size={19} />} /></div><SectionHeading title="Order status" /><StatusCounts rows={listData(value.ordersByStatus)} /><AdminRecentActivity rows={listData(value.recentActivity)} /></>;
}

function StatusCounts({ rows }: { rows: Row[] }) {
  return rows.length ? <div className="dashboard-status-grid">{rows.map((row, index) => <div className="dashboard-status-count" key={`${text(row.status)}-${index}`}><StatusBadge value={row.status} /><strong>{number(row.count) ?? 0}</strong></div>)}</div> : <p className="dashboard-muted">No status totals were returned.</p>;
}

function AdminRecentActivity({ rows }: { rows: Row[] }) {
  return <><SectionHeading title="Recent activity" />{rows.length ? <div className="dashboard-activity-list">{rows.slice(0, 8).map((row, index) => <div key={`${text(row.type)}-${text(row.id)}-${index}`}><span className="dashboard-activity-icon">{row.type === "order" ? <ShoppingBag size={16} /> : <Package size={16} />}</span><div><strong>{text(row.title, "Marketplace activity")}</strong><small>{human(row.type)} · {dateLabel(row.createdAt)}</small></div><StatusBadge value={row.status} /></div>)}</div> : <p className="dashboard-muted">No recent activity was returned.</p>}</>;
}

function BuyerOrderCards({ rows }: { rows: Row[] }) {
  return rows.length ? <div className="dashboard-order-cards">{rows.map((order, index) => <OrderCard key={getId(order) || index} order={order} />)}</div> : <EmptyState title="No orders yet" description="Orders you place will appear here after the backend records them." action={<Link className="dashboard-button" href="/products">Explore products</Link>} />;
}

function OrderCard({ order }: { order: Row }) {
  const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {};
  const image = safeImageUrl(snapshot.image);
  const id = getId(order);
  return <article className="dashboard-order-card"><div className="dashboard-order-image">{image ? <MarketplaceImage alt="" src={image} /> : <Package size={23} />}</div><div className="dashboard-order-main"><strong>{text(snapshot.title, "Marketplace order")}</strong><span>Order {id ? id.slice(-8).toUpperCase() : "—"} · Qty {number(order.quantity) ?? "—"}</span><small>{dateLabel(order.createdAt)}</small></div><div className="dashboard-order-state"><StatusBadge value={order.status} /><StatusBadge value={order.paymentStatus} /></div><div className="dashboard-order-total">{money(order.totalPrice)}{id ? <Link href={`/dashboard/orders/${id}`}>View details</Link> : null}</div></article>;
}

function BuyerOrders({ rows, role, actionError }: { rows: Row[]; role: DashboardRole; actionError: string }) {
  return <><SectionHeading title={role === "admin" ? "Platform orders" : "My orders"} description={role === "admin" ? "Read-only order records; the backend documents no administrator order mutation." : "Orders are scoped to your authenticated account by the backend."} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<BuyerOrderCards rows={rows} />{role === "admin" ? null : <p className="dashboard-footnote">Cancellation is available from order details only while the order is pending or confirmed and payment has not started. The server enforces eligibility.</p>}</>;
}

function BuyerOrderDetail({ id, role, refresh, actionError, act }: { id: string; role: DashboardRole; refresh: () => void; actionError: string; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void> }) {
  const [detail, setDetail] = useState<Resource>({ loading: true });
  useEffect(() => {
    let active = true;
    void request(role === "admin" ? `/admin/orders/${encodeURIComponent(id)}` : `/orders/${encodeURIComponent(id)}`)
      .then((payload) => { if (active) setDetail({ loading: false, data: payload.data }); })
      .catch((error: unknown) => { if (active) setDetail({ loading: false, error: error instanceof Error ? error.message : "Could not load order." }); });
    return () => { active = false; };
  }, [id, role, refresh]);
  if (detail.loading) return <LoadingPanel />;
  if (detail.error) return <ErrorState title="Order unavailable" message={detail.error} />;
  const order = isRow(detail.data) ? detail.data : {};
  const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {};
  const shipping = isRow(order.shippingAddress) ? order.shippingAddress : {};
  const canCancel = role === "buyer" && ["pending", "confirmed"].includes(String(order.status)) && order.paymentStatus !== "paid" && !order.paymentSessionPending;
  return <><SectionHeading title={text(snapshot.title, "Order details")} description={`Order reference ${id}`} /><div className="dashboard-detail-grid"><article className="dashboard-panel"><h3>Order summary</h3><dl className="dashboard-detail-list"><div><dt>Product</dt><dd>{text(snapshot.title)}</dd></div><div><dt>Quantity</dt><dd>{number(order.quantity) ?? "—"}</dd></div><div><dt>Unit price</dt><dd>{money(order.unitPrice)}</dd></div><div><dt>Total</dt><dd>{money(order.totalPrice)}</dd></div><div><dt>Order status</dt><dd><StatusBadge value={order.status} /></dd></div><div><dt>Payment status</dt><dd><StatusBadge value={order.paymentStatus} /></dd></div><div><dt>Placed</dt><dd>{dateLabel(order.createdAt)}</dd></div></dl></article><article className="dashboard-panel"><h3>Shipping address</h3><address className="dashboard-address">{text(shipping.fullName)}<br />{text(shipping.phone)}<br />{text(shipping.line1)}{shipping.line2 ? <><br />{text(shipping.line2)}</> : null}<br />{text(shipping.city)}, {text(shipping.postalCode)}<br />{text(shipping.country)}</address>{role === "admin" ? <p className="dashboard-footnote">Shipping details are shown only on this authenticated admin order-detail endpoint.</p> : null}</article></div>{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}{canCancel ? <button className="dashboard-button dashboard-button-danger" onClick={() => { if (window.confirm("Cancel this unpaid order?")) void act(`/orders/${encodeURIComponent(id)}/cancel`, "PATCH"); }} type="button">Cancel order</button> : null}{canCancel ? <p className="dashboard-footnote">The backend allows cancellation only for eligible unpaid orders.</p> : null}<button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">Refresh order</button></>;
}

function SellerOrders({ rows, act, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; actionError: string }) {
  const nextStatus: Record<string, string> = { pending: "confirmed", confirmed: "processing", processing: "shipped", shipped: "delivered" };
  return <><SectionHeading title="Received orders" description="Only orders for your authenticated seller account are returned. The server enforces each status transition." />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={["Order", "Product", "Quantity", "Total", "Payment", "Status", "Action"]} empty={<EmptyState title="No received orders" description="Seller orders will appear when buyers place orders for your listings." />}>{rows.map((order, index) => { const id = getId(order); const next = nextStatus[String(order.status)]; const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {}; return <tr key={id || index}><td className="dashboard-mono">{id ? id.slice(-8).toUpperCase() : "—"}<small>{dateLabel(order.createdAt)}</small></td><td>{text(snapshot.title, "Listing")}</td><td>{number(order.quantity) ?? "—"}</td><td>{money(order.totalPrice)}</td><td><StatusBadge value={order.paymentStatus} /></td><td><StatusBadge value={order.status} /></td><td>{id && next ? <button className="dashboard-small-button" onClick={() => void act(`/seller/orders/${id}/status`, "PATCH", { status: next })} type="button">Mark {human(next).toLowerCase()}</button> : "—"}</td></tr>; })}</DataTable></>;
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

function validateProductFiles(files: File[], existingCount: number): string {
  if (existingCount + files.length > MAX_PRODUCT_IMAGES) return `You can keep up to ${MAX_PRODUCT_IMAGES} images per listing.`;
  for (const file of files) {
    if (!PRODUCT_IMAGE_TYPES.has(file.type)) return `"${file.name}" is not supported. Use JPEG, PNG, or WebP.`;
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) return `"${file.name}" is larger than 5 MB.`;
  }
  return "";
}

async function uploadProductImageFiles(listingId: string, files: File[], onProgress: (index: number, progress: number) => void): Promise<string[]> {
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
    xhr.onerror = () => reject(new Error("Could not reach the image upload service."));
    xhr.onload = () => {
      let payload: { data?: { images?: string[] }; message?: string } | undefined;
      try { payload = JSON.parse(xhr.responseText) as { data?: { images?: string[] }; message?: string }; } catch { payload = undefined; }
      if (xhr.status < 200 || xhr.status >= 300) { reject(new Error(payload?.message || "The images could not be uploaded.")); return; }
      resolve(Array.isArray(payload?.data?.images) ? payload.data.images : []);
    };
    xhr.send(form);
  });
}

function SellerListingSection() {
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
    void request(`/products/seller/mine?${query}`).then((payload) => {
      if (!active) return;
      setListings(rowArray({ loading: false, data: payload.data }));
      setTotalPages(number(payload.pagination?.totalPages) ?? 1);
      setError("");
    }).catch((caught: unknown) => {
      if (active) setError(caught instanceof Error ? caught.message : "Could not load your listings.");
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [filter, page, revision]);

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
    const validation = validateProductFiles(files, existingCount);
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
    const payload = await request(`/products/seller/mine?page=1&limit=50`);
    const next = rowArray({ loading: false, data: payload.data }).find((item) => getId(item) === listingId);
    if (next) setEditing(next);
    setBusy(true); setRevision((value) => value + 1);
  }
  async function uploadSelectedImages(listingId: string) {
    const files = selectedImages.flatMap((image) => image.file ? [image.file] : []);
    if (!files.length) return [] as string[];
    const validation = validateProductFiles(files, listingImages(editing).length);
    if (validation) throw new Error(validation);
    setImageBusy(true); setImageError(""); setImageMessage("");
    setSelectedImages((current) => current.map((image) => image.isLocal ? { ...image, progress: 0, error: undefined } : image));
    try {
      const uploaded = await uploadProductImageFiles(listingId, files, (index, progress) => {
        setSelectedImages((current) => { let localIndex = -1; return current.map((image) => { if (!image.isLocal) return image; localIndex += 1; return localIndex === index ? { ...image, progress } : image; }); });
      });
      setSelectedImages((current) => { current.forEach((image) => { if (image.isLocal && image.url.startsWith("blob:")) URL.revokeObjectURL(image.url); }); return []; });
      return uploaded;
    } finally { setImageBusy(false); }
  }
  async function handleUploadToListing() {
    const listingId = getId(editing ?? {});
    if (!listingId) { setImageError("Save the listing first, then upload images."); return; }
    try {
      const uploaded = await uploadSelectedImages(listingId);
      if (uploaded.length) { setImageMessage(`Uploaded ${uploaded.length} image${uploaded.length === 1 ? "" : "s"}. The listing was resubmitted for administrator approval.`); await refreshEditingListing(listingId); }
    } catch (caught) { setImageError(caught instanceof Error ? caught.message : "Could not upload images."); }
  }
  async function removeExistingImage(imageUrl: string) {
    const listingId = getId(editing ?? {});
    if (!listingId) return;
    if (!window.confirm("Remove this image from the listing? The listing will be resubmitted for administrator approval.")) return;
    setImageBusy(true); setImageError(""); setImageMessage("");
    try {
      const response = await authenticatedFetch(`/products/${encodeURIComponent(listingId)}/images`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageUrl }) });
      const payload = await response.json().catch(() => undefined) as { message?: string } | undefined;
      if (!response.ok) throw new Error(payload?.message || "Could not remove the image.");
      setImageMessage(payload?.message || "Listing image removed. The listing was resubmitted for administrator approval.");
      await refreshEditingListing(listingId);
    } catch (caught) { setImageError(caught instanceof Error ? caught.message : "Could not remove the image."); } finally { setImageBusy(false); }
  }
  async function saveListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const price = Number(form.get("price"));
    const quantity = Number(form.get("quantity"));
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1) { setError("Enter a positive price and whole-number quantity."); return; }
    const pendingFiles = selectedImages.flatMap((image) => image.file ? [image.file] : []);
    const fileValidation = validateProductFiles(pendingFiles, listingImages(editing).length);
    if (fileValidation) { setError(fileValidation); return; }
    setBusy(true); setError(""); setMessage(""); setImageError(""); setImageMessage("");
    try {
      const imageUrl = String(form.get("image") ?? "").trim();
      const payload = await request(editing ? `/products/${getId(editing)}` : "/products", {
        method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: String(form.get("title") ?? "").trim(), description: String(form.get("description") ?? "").trim(), price, category: String(form.get("category") ?? "").trim(), condition: String(form.get("condition") ?? "").trim(), location: String(form.get("location") ?? "").trim(), quantity, ...(imageUrl ? { image: imageUrl } : {}) }),
      });
      const savedId = objectId((payload.data as Row | undefined)?._id) || objectId((payload.data as Row | undefined)?.id) || getId(editing ?? {});
      let uploadNote = "";
      if (pendingFiles.length && savedId) {
        try {
          const uploaded = await uploadProductImageFiles(savedId, pendingFiles, (index, progress) => {
            setSelectedImages((current) => { let localIndex = -1; return current.map((image) => { if (!image.isLocal) return image; localIndex += 1; return localIndex === index ? { ...image, progress } : image; }); });
          });
          if (uploaded.length) {
            uploadNote = ` Uploaded ${uploaded.length} image${uploaded.length === 1 ? "" : "s"}.`;
            setSelectedImages((current) => { current.forEach((image) => { if (image.isLocal && image.url.startsWith("blob:")) URL.revokeObjectURL(image.url); }); return []; });
          }
        } catch (uploadCaught) {
          const uploadMessage = uploadCaught instanceof Error ? uploadCaught.message : "Could not upload images.";
          setMessage(`${payload.message || "Listing saved."} The listing was saved, but image upload failed.`);
          setImageError(uploadMessage);
          await refreshEditingListing(savedId);
          setBusy(false);
          return;
        }
      }
      setMessage(`${payload.message || "Listing submitted for administrator approval."}${uploadNote}`);
      formElement.reset(); setEditing(null); resetImageSelection(); setBusy(true); setRevision((value) => value + 1);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not save listing."); } finally { setBusy(false); }
  }

  const currentImages = listingImages(editing);
  return <><SectionHeading title="My listings" description="Manage listings owned by your authenticated seller account. Content edits and image changes are resubmitted for administrator approval." />{error ? <p className="dashboard-inline-error" role="alert">{error}</p> : null}{message ? <p className="dashboard-success" role="status">{message}</p> : null}<div className="dashboard-listing-toolbar"><label>Status filter<select onChange={(event) => { setBusy(true); setFilter(event.target.value); setPage(1); }} value={filter}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label><span>{busy ? "Loading listings…" : `${listings.length} listings on this page`}</span></div><div className="dashboard-seller-listings">{listings.map((listing) => { const id = getId(listing); const imageCount = listingImages(listing).length; return <article className="dashboard-panel dashboard-seller-listing" key={id}><MarketplaceImage alt={text(listing.title, "Listing")} className="dashboard-listing-image" src={safeImageUrl(listing.image)} /><div className="dashboard-seller-listing-copy"><div className="dashboard-review-heading"><h3>{text(listing.title, "Untitled listing")}</h3><StatusBadge value={listing.approvalStatus || listing.listingStatus || listing.status} /></div><p>{text(listing.description, "No description")}</p><strong>{money(listing.price, typeof listing.currency === "string" ? listing.currency : "USD")}</strong><small>Quantity {number(listing.quantity) ?? "—"} · {text(listing.category, "Uncategorised")} · {imageCount} image{imageCount === 1 ? "" : "s"}</small>{text(listing.rejectionReason) ? <p className="dashboard-inline-error">Reason: {text(listing.rejectionReason)}</p> : null}<div className="dashboard-action-group"><button className="dashboard-small-button" onClick={() => startEditing(listing)} type="button">Edit</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (window.confirm("Delete this listing? Listings with non-cancelled order history cannot be deleted.")) void request(`/products/${id}`, { method: "DELETE" }).then(() => { setMessage("Listing deleted."); setRevision((v) => v + 1); }).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not delete listing.")); }} type="button">Delete</button></div></div></article>; })}</div><div className="dashboard-pagination"><button className="dashboard-small-button" disabled={page <= 1 || busy} onClick={() => { setBusy(true); setPage((value) => value - 1); }} type="button">Previous</button><span>Page {page} of {totalPages}</span><button className="dashboard-small-button" disabled={page >= totalPages || busy} onClick={() => { setBusy(true); setPage((value) => value + 1); }} type="button">Next</button></div><form className="dashboard-application-form dashboard-listing-form" onSubmit={(event) => void saveListing(event)}><h3>{editing ? "Edit listing" : "Create a listing"}</h3><label>Title<input defaultValue={text(editing?.title, "")} key={`${getId(editing ?? {})}-title`} maxLength={180} name="title" required /></label><label>Description<textarea defaultValue={text(editing?.description, "")} key={`${getId(editing ?? {})}-description`} maxLength={5000} name="description" required rows={4} /></label><div className="dashboard-inline-form"><label>Price<input defaultValue={number(editing?.price) ?? undefined} key={`${getId(editing ?? {})}-price`} min="0.01" name="price" required step="0.01" type="number" /></label><label>Quantity<input defaultValue={number(editing?.quantity) ?? undefined} key={`${getId(editing ?? {})}-quantity`} min="0" name="quantity" required step="1" type="number" /></label></div><div className="dashboard-inline-form"><label>Category<input defaultValue={text(editing?.category, "")} key={`${getId(editing ?? {})}-category`} maxLength={120} name="category" required /></label><label>Condition<input defaultValue={text(editing?.condition, "")} key={`${getId(editing ?? {})}-condition`} maxLength={80} name="condition" required /></label><label>Location<input defaultValue={text(editing?.location, "")} key={`${getId(editing ?? {})}-location`} maxLength={120} name="location" required /></label></div><label>Fallback image URL (optional)<input defaultValue={text(editing?.image, "")} key={`${getId(editing ?? {})}-image`} maxLength={2048} name="image" placeholder="https://…" type="url" /></label><div className="dashboard-image-manager"><div className="dashboard-image-manager-heading"><div><h4>Product images</h4><p>Upload JPEG, PNG, or WebP images up to 5 MB each. You can store up to 12 images per listing.</p></div>{editing ? <span className="dashboard-footnote">Editing: {text(editing.title, "listing")}</span> : <span className="dashboard-footnote">New listing</span>}</div>{imageError ? <p className="dashboard-inline-error" role="alert">{imageError}</p> : null}{imageMessage ? <p className="dashboard-success" role="status">{imageMessage}</p> : null}{editing ? <div className="dashboard-image-block"><p className="dashboard-image-block-title">Current images</p>{currentImages.length ? <div className="dashboard-image-grid">{currentImages.map((image) => <figure className="dashboard-image-card" key={image.url}><MarketplaceImage alt="Current listing image" className="dashboard-image-thumb" src={safeImageUrl(image.url)} /><figcaption><span className="dashboard-image-name" title={image.url}>Stored image</span><button className="dashboard-small-button dashboard-small-danger" disabled={imageBusy} onClick={() => void removeExistingImage(image.url)} type="button">Remove</button></figcaption></figure>)}</div> : <p className="dashboard-footnote">No images uploaded yet. Use the uploader below to add product photos.</p>}</div> : <p className="dashboard-footnote">You can select images now and they will be uploaded after the listing is created.</p>}<label className={`dashboard-dropzone${dragActive ? " is-active" : ""}`} onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }} onDragLeave={(event) => { event.preventDefault(); if (event.currentTarget === event.target) setDragActive(false); }} onDragOver={(event) => { event.preventDefault(); setDragActive(true); }} onDrop={(event) => { event.preventDefault(); setDragActive(false); addSelectedFiles(event.dataTransfer.files); }}><input accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { if (event.target.files) addSelectedFiles(event.target.files); event.target.value = ""; }} type="file" /><strong>Drag and drop images here, or click to select</strong><span>JPEG, PNG, WebP · max 5 MB each · up to 12 total</span></label>{selectedImages.length ? <div className="dashboard-image-block"><p className="dashboard-image-block-title">Selected images</p><div className="dashboard-image-grid">{selectedImages.map((image, index) => <figure className="dashboard-image-card" key={`${image.url}-${index}`}><MarketplaceImage alt={image.file?.name || "Selected listing image"} className="dashboard-image-thumb" src={image.url} /><figcaption><span className="dashboard-image-name" title={image.file?.name}>{image.file?.name || "Selected image"}</span>{typeof image.progress === "number" && imageBusy ? <div className="dashboard-upload-progress" aria-label="Upload progress"><span style={{ width: `${image.progress}%` }} /></div> : null}<button className="dashboard-small-button" disabled={imageBusy} onClick={() => removeSelectedImage(index)} type="button">Remove</button></figcaption></figure>)}</div>{editing ? <button className="dashboard-button dashboard-button-subtle" disabled={imageBusy || !selectedImages.some((image) => image.isLocal)} onClick={() => void handleUploadToListing()} type="button">{imageBusy ? "Uploading images…" : "Upload selected images"}</button> : <p className="dashboard-footnote">Selected images will upload automatically after the listing is saved.</p>}</div> : <p className="dashboard-footnote">No new images selected.</p>}</div><p className="dashboard-footnote">Seller identity and moderation status are controlled by the server. Image uploads/removals use the authenticated listing image endpoints and may return the listing to pending approval.</p><div className="dashboard-action-group"><button className="dashboard-button" disabled={busy || imageBusy} type="submit">{busy ? "Saving…" : editing ? "Save changes" : "Submit for approval"}</button>{editing ? <button className="dashboard-button dashboard-button-subtle" onClick={stopEditing} type="button">Cancel edit</button> : null}</div></form></>;
}
function BuyerReviews({ rows, orders, act, actionError, refresh }: { rows: Row[]; orders: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; actionError: string; refresh: () => void }) {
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
      const payload = await request("/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: formOrder, rating, text: String(form.get("text") ?? "").trim() }) });
      setMessage(payload.message || "Review submitted for administrator moderation.");
      setFormOrder("");
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit review.");
    } finally {
      setBusy(false);
    }
  }
  return <><SectionHeading title="My reviews" description="Eligibility follows the backend rule: your order must be delivered and paid, with one review per order." />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}{error ? <p className="dashboard-inline-error" role="alert">{error}</p> : null}{message ? <p className="dashboard-success" role="status">{message}</p> : null}{eligible.length ? <form className="dashboard-inline-form dashboard-review-form" onSubmit={(event) => void submit(event)}><label>Eligible purchase<select onChange={(event) => setFormOrder(event.target.value)} required value={formOrder}><option value="">Choose an order</option>{eligible.map((order) => { const id = objectId(order.id); const snapshot = isRow(order.listingSnapshot) ? order.listingSnapshot : {}; return <option key={id} value={id}>{text(snapshot.title, "Purchased listing")} · {id.slice(-8)}</option>; })}</select></label><fieldset className="dashboard-rating-picker"><legend>Rating: {rating} out of 5</legend>{[1, 2, 3, 4, 5].map((value) => <button aria-label={`Rate ${value} out of 5 stars`} aria-pressed={rating === value} className={value <= rating ? "is-selected" : ""} key={value} onClick={() => setRating(value)} type="button">★</button>)}</fieldset><label>Review<textarea maxLength={2000} minLength={3} name="text" required rows={3} /></label><button className="dashboard-button" disabled={busy || !formOrder} type="submit">{busy ? "Submitting…" : "Submit review"}</button></form> : null}{rows.length ? <div className="dashboard-review-list">{rows.map((review, index) => <BuyerReviewCard key={getId(review) || index} review={review} act={act} />)}</div> : eligible.length ? null : <EmptyState title="No reviews yet" description="No eligible purchase is available yet. After an order is delivered and paid, you can share your experience here." />}</>;
}

function BuyerReviewCard({ review, act }: { review: Row; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const id = getId(review);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await act(`/reviews/${id}`, "PATCH", { rating: Number(form.get("rating")), text: String(form.get("text") ?? "").trim() });
    setEditing(false);
  }
  return <article className="dashboard-panel"><div className="dashboard-review-heading"><div><strong>{number(review.rating) ?? "—"} / 5</strong><span className="dashboard-review-stars" aria-label={`${number(review.rating) ?? 0} out of 5 stars`}>{"★".repeat(number(review.rating) ?? 0)}</span></div><StatusBadge value={review.status} /></div>{editing ? <form className="dashboard-review-edit" onSubmit={(event) => void save(event)}><label>Rating<select defaultValue={String(number(review.rating) ?? 5)} name="rating"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select></label><label>Review<textarea defaultValue={text(review.text, "")} maxLength={2000} minLength={3} name="text" required rows={3} /></label><button className="dashboard-small-button" type="submit">Save review</button><button className="dashboard-small-button dashboard-button-subtle" onClick={() => setEditing(false)} type="button">Cancel</button></form> : <><p>{text(review.text, "No review text")}</p><small>Product {objectId(review.productId) || "—"} · {dateLabel(review.createdAt)}</small></>}{id ? <div className="dashboard-action-group">{!editing ? <button className="dashboard-small-button" onClick={() => setEditing(true)} type="button">Edit review</button> : null}<button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (window.confirm("Delete this review?")) void act(`/reviews/${id}`, "DELETE"); }} type="button">Delete review</button></div> : null}</article>;
}

function AdminReviews({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  return <><SectionHeading title="Review moderation" description="Only reviews returned by the authenticated administrator endpoint are shown. Buyer contact details are not requested or rendered." />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={["Review", "Rating", "Product", "Submitted", "Status", "Actions"]} empty={<EmptyState title="No reviews to moderate" description="No reviews match the current moderation queue." />}>{rows.map((review, index) => { const id = getId(review); return <tr key={id || index}><td>{text(review.text, "No review text")}</td><td>{number(review.rating) ?? "—"} / 5</td><td className="dashboard-mono">{objectId(review.productId) || "—"}</td><td>{dateLabel(review.createdAt)}</td><td><StatusBadge value={review.status} /></td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" disabled={review.status === "approved"} onClick={() => void act(`/admin/reviews/${id}/status`, "PATCH", { status: "approved" })} type="button">Approve</button><button className="dashboard-small-button dashboard-small-danger" disabled={review.status === "rejected"} onClick={() => void act(`/admin/reviews/${id}/status`, "PATCH", { status: "rejected" })} type="button">Reject</button><button className="dashboard-small-button" disabled={review.status === "hidden"} onClick={() => void act(`/admin/reviews/${id}/status`, "PATCH", { status: "hidden" })} type="button">Hide</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">Refresh reviews</button></>;
}

function AnalyticsView({ role, data }: { role: DashboardRole; data: unknown }) {
  const value = isRow(data) ? data : {};
  if (role === "seller") {
    return <><SectionHeading title="Sales performance" description="Seller analytics are scoped from the verified token." /><div className="dashboard-metrics"><Metric label="Paid revenue" value={money(value.successfulRevenue)} icon={<ChartNoAxesCombined size={19} />} /><Metric label="Paid orders" value={number(value.paidOrders) ?? "—"} icon={<ShoppingBag size={19} />} /></div><SectionHeading title="Revenue trend" description="Actual paid-order records; no chart points are generated when the API returns none." /><TrendTable rows={listData(value.trend)} /></>;
  }
  const users = isRow(value.users) ? value.users : {};
  const products = isRow(value.products) ? value.products : {};
  return <><SectionHeading title="Platform performance" description="Totals and trends come from authenticated administrator analytics." /><div className="dashboard-metrics"><Metric label="Paid revenue" value={money(value.successfulRevenue)} icon={<ChartNoAxesCombined size={19} />} /><Metric label="Paid orders" value={number(value.paidOrders) ?? "—"} icon={<ShoppingBag size={19} />} /><Metric label="Users" value={number(value.totalUsers) ?? "—"} icon={<Users size={19} />} /><Metric label="Approved sellers" value={number(value.approvedSellers) ?? "—"} icon={<Store size={19} />} /></div><SectionHeading title="Sales trend" /><TrendTable rows={listData(value.trend)} /><SectionHeading title="Orders by status" /><StatusCounts rows={listData(value.ordersByStatus)} /><SectionHeading title="Listings by status" /><StatusCounts rows={listData(products.listingsByStatus)} /><SectionHeading title="User registrations" /><DataTable headers={["Period", "Registrations"]} empty={<EmptyState title="No registration data" description="No user registration trend data was returned for this period." />}>{listData(users.registrations).map((item, index) => <tr key={`${text(item.date)}-${index}`}><td>{dateLabel(item.date)}</td><td>{number(item.registrations) ?? "—"}</td></tr>)}</DataTable></>;
}

function TrendTable({ rows }: { rows: Row[] }) {
  return <DataTable headers={["Period", "Revenue", "Orders"]} empty={<EmptyState title="No trend data" description="The API returned no records for this period." />}>{rows.map((row, index) => <tr key={`${text(row.date)}-${index}`}><td>{dateLabel(row.date)}</td><td>{money(row.revenue)}</td><td>{number(row.orders) ?? "—"}</td></tr>)}</DataTable>;
}

function AdminApplications({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  return <><SectionHeading title="Pending seller applications" description="Applicant and business-summary fields only. Identity documents are intentionally not requested or rendered." />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={["Applicant ID", "Business", "Description", "Submitted", "Actions"]} empty={<EmptyState title="No pending applications" description="There are no pending seller applications in the current API response." />}>{rows.map((app, index) => { const id = getId(app); return <tr key={id || index}><td className="dashboard-mono">{objectId(app.userId) || "—"}</td><td>{text(app.businessName)}</td><td className="dashboard-description-cell">{text(app.businessDescription)}</td><td>{dateLabel(app.createdAt)}</td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" onClick={() => { if (window.confirm("Approve this seller application?")) void act(`/admin/seller-applications/${id}/approve`, "PATCH"); }} type="button">Approve</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (!window.confirm("Reject this seller application?")) return; const reason = window.prompt("Optional rejection reason"); void act(`/admin/seller-applications/${id}/reject`, "PATCH", reason?.trim() ? { reason: reason.trim() } : {}); }} type="button">Reject</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">Refresh applications</button></>;
}

function AdminListings({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  return <><SectionHeading title="Pending listing moderation" description="Pending listings from the authenticated admin endpoint." />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}<DataTable headers={["Listing", "Seller ID", "Category", "Price", "Submitted", "Actions"]} empty={<EmptyState title="No pending listings" description="There are no pending listings in the current API response." />}>{rows.map((row, index) => { const id = getId(row); return <tr key={id || index}><td><strong>{text(row.title, "Untitled listing")}</strong><small className="dashboard-table-description">{text(row.description, "No description")}</small></td><td className="dashboard-mono">{objectId(row.sellerId) || "—"}</td><td>{text(row.category || row.categorySlug)}</td><td>{money(row.price, typeof row.currency === "string" ? row.currency : "USD")}</td><td>{dateLabel(row.createdAt)}</td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" onClick={() => { if (window.confirm("Approve this listing?")) void act(`/admin/products/${id}/approve`, "PATCH", {}); }} type="button">Approve</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { const reason = window.prompt("Enter a rejection reason (required):"); if (reason?.trim()) void act(`/admin/products/${id}/reject`, "PATCH", { reason: reason.trim() }); }} type="button">Reject</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">Refresh moderation queue</button></>;
}

function AdminCategories({ rows, act, refresh, actionError }: { rows: Row[]; act: (path: string, method: "POST" | "PATCH" | "DELETE", body?: Row) => Promise<void>; refresh: () => void; actionError: string }) {
  const [formOpen, setFormOpen] = useState(false);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await act("/admin/categories", "POST", { name: String(form.get("name") ?? "").trim(), description: String(form.get("description") ?? "").trim() });
    setFormOpen(false);
  }
  return <><SectionHeading title="Category management" description="Create, rename, activate, deactivate, and delete categories using documented admin endpoints." action={<button className="dashboard-button" onClick={() => setFormOpen((value) => !value)} type="button"><Plus size={16} /> Add category</button>} />{actionError ? <p className="dashboard-inline-error" role="alert">{actionError}</p> : null}{formOpen ? <form className="dashboard-inline-form" onSubmit={(event) => void create(event)}><label>Category name<input maxLength={100} minLength={2} name="name" required /></label><label>Description<input maxLength={1000} name="description" /></label><button className="dashboard-button" type="submit">Create category</button></form> : null}<DataTable headers={["Category", "Slug", "Description", "Status", "Actions"]} empty={<EmptyState title="No categories" description="The admin categories endpoint returned no records." />}>{rows.map((row, index) => { const id = getId(row); const active = row.isActive === true; return <tr key={id || index}><td>{text(row.name)}</td><td className="dashboard-mono">{text(row.slug)}</td><td>{text(row.description)}</td><td><StatusBadge value={active ? "active" : "inactive"} /></td><td className="dashboard-action-group">{id ? <><button className="dashboard-small-button" onClick={() => { const name = window.prompt("Category name", text(row.name, "")); if (name?.trim()) void act(`/admin/categories/${id}`, "PATCH", { name: name.trim() }); }} type="button">Rename</button><button className="dashboard-small-button" onClick={() => void act(`/admin/categories/${id}/status`, "PATCH", { isActive: !active })} type="button">{active ? "Deactivate" : "Activate"}</button><button className="dashboard-small-button dashboard-small-danger" onClick={() => { if (window.confirm("Delete this category? The backend blocks deletion when listings reference it.")) void act(`/admin/categories/${id}`, "DELETE"); }} type="button">Delete</button></> : "—"}</td></tr>; })}</DataTable><button className="dashboard-button dashboard-button-subtle" onClick={refresh} type="button">Refresh categories</button></>;
}

function SellerApplicationPanel({ refresh }: { refresh: () => void }) {
  const [application, setApplication] = useState<Resource>({ loading: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void request("/seller-applications/me").then((payload) => { if (active) setApplication({ loading: false, data: payload.application }); }).catch((caught: unknown) => {
      if (!active) return;
      const message = caught instanceof Error ? caught.message : "Could not load application status.";
      if (message.toLowerCase().includes("404") || message.toLowerCase().includes("not found")) setApplication({ loading: false, data: null });
      else setApplication({ loading: false, error: message });
    });
    return () => { active = false; };
  }, [refresh]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      const result = await request("/seller-applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ businessName: String(form.get("businessName") ?? "").trim(), businessDescription: String(form.get("businessDescription") ?? "").trim(), identityDocument: { type: String(form.get("documentType") ?? ""), number: String(form.get("documentNumber") ?? "").trim() } }) });
      setApplication({ loading: false, data: result.application });
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not submit application."); }
    finally { setBusy(false); }
  }
  return <section className="dashboard-application"><SectionHeading title="Seller application" description="Seller privileges require administrator approval. Application status is verified by the backend." />{application.loading ? <LoadingPanel /> : application.error ? <ErrorState message={application.error} /> : isRow(application.data) ? <article className="dashboard-panel"><div className="dashboard-application-heading"><h3>{text(application.data.businessName, "Seller application")}</h3><StatusBadge value={application.data.status} /></div><p>{text(application.data.businessDescription)}</p>{application.data.rejectionReason ? <p className="dashboard-inline-error">{text(application.data.rejectionReason)}</p> : null}<small>Submitted {dateLabel(application.data.createdAt)}</small></article> : <form className="dashboard-application-form" onSubmit={(event) => void submit(event)}><p>Submit a seller application for administrator review. Identity details are sent only to the documented protected application endpoint and are not shown back here.</p>{error ? <p className="dashboard-inline-error" role="alert">{error}</p> : null}<label>Business name<input maxLength={120} minLength={2} name="businessName" required /></label><label>Business description<textarea maxLength={2000} minLength={20} name="businessDescription" required rows={4} /></label><div className="dashboard-inline-form"><label>Document type<select name="documentType" required><option value="">Select type</option><option value="nid">National ID</option><option value="passport">Passport</option><option value="other">Other</option></select></label><label>Document number<input autoComplete="off" maxLength={128} minLength={4} name="documentNumber" required /></label></div><button className="dashboard-button" disabled={busy} type="submit">{busy ? <LoaderCircle className="auth-spinner" size={16} /> : null}Submit application</button></form>}</section>;
}
