export const SITE_NAME = "SellKoro";
export const SITE_DESCRIPTION =
  "Discover, buy and sell pre-owned products in your community.";

export const siteNavigation: ReadonlyArray<{
  label: string;
  href: string;
  current?: boolean;
}> = [
  { label: "Home", href: "/", current: true },
  { label: "Our values", href: "#our-values" },
  { label: "How it works", href: "#how-it-works" },
];
