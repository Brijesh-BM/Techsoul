import {
  Bell,
  Bookmark,
  Compass,
  FileCheck2,
  FolderKanban,
  House,
  Users,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

/** Main navigation, in the order defined by v1 §5.1. */
export const mainNav: NavItem[] = [
  { label: "Home", href: "/home", icon: House },
  { label: "Explore Problems", href: "/explore", icon: Compass },
  { label: "My Problems", href: "/my-problems", icon: FolderKanban },
  { label: "My Solutions", href: "/my-solutions", icon: FileCheck2 },
  { label: "Bookmarks", href: "/bookmarks", icon: Bookmark },
  { label: "Community", href: "/community", icon: Users },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Profile", href: "/profile", icon: UserRound },
];

export const postProblemHref = "/problems/new";

export function isNavItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
