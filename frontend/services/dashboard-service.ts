import { apiGet } from "@/lib/api-client";
import type { DashboardSummary, RecentBooking } from "@/types/api";

export function getDashboardSummary() {
  return apiGet<DashboardSummary>("/dashboard/summary");
}

export function getRecentBookings(limit = 8) {
  return apiGet<RecentBooking[]>(`/dashboard/recent-bookings?limit=${limit}`);
}
