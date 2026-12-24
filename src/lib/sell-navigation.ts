export interface SellNavigationState {
  isAuthenticated: boolean;
  roles: string[];
  sellerStatus: string;
}

export function getSellDestination(state: SellNavigationState): string {
  if (!state.isAuthenticated) {
    return "/login?returnTo=%2Fdashboard%2Fapplication";
  }
  if (state.roles.includes("admin")) {
    return "/dashboard";
  }
  if (state.roles.includes("seller") || state.sellerStatus === "approved") {
    return "/dashboard/listings";
  }
  return "/dashboard/application";
}
