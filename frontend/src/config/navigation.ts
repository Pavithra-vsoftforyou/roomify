import {
  BedDouble,
  Building2,
  CalendarDays,
  ClipboardList,
  LayoutGrid,
  ShieldAlert,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavigationItem {
  label: string;
  icon: LucideIcon;
  href: string;
}

/** Admin Portal sidebar, under /admin. */
export const navigationItems: NavigationItem[] = [
  { label: "Overview", icon: LayoutGrid, href: "/admin" },
  { label: "Hotels", icon: Building2, href: "/admin/hotels" },
  { label: "Rooms", icon: BedDouble, href: "/admin/rooms" },
  { label: "Inventory", icon: CalendarDays, href: "/admin/inventory" },
  { label: "Pricing", icon: Tag, href: "/admin/pricing" },
  { label: "Bookings", icon: ClipboardList, href: "/admin/bookings" },
  { label: "Customers", icon: Users, href: "/admin/customers" },
  { label: "Double-Booking Log", icon: ShieldAlert, href: "/admin/conflicts" },
];

/** Guest navbar links. */
export const publicNavigationItems: { label: string; href: string }[] = [
  { label: "Home", href: "/" },
  { label: "Hotels", href: "/properties" },
  { label: "My Bookings", href: "/my-stays" },
];
