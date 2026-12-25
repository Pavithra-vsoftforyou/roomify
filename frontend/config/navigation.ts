import { BedDouble, Building2, CalendarCheck, LayoutDashboard, Users, type LucideIcon } from "lucide-react";

export interface NavigationItem {
  label: string;
  icon: LucideIcon;
  /** Leave out until the page exists. The item then shows as "Soon" instead of a dead link. */
  href?: string;
}

export const navigationItems: NavigationItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Hotels", icon: Building2 },
  { label: "Rooms", icon: BedDouble },
  { label: "Bookings", icon: CalendarCheck },
  { label: "Customers", icon: Users },
];
