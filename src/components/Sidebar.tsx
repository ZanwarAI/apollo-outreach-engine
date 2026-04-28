import { Link, useLocation } from "@tanstack/react-router";
import {
  FileEdit,
  Globe,
  Layers,
  MessagesSquare,
  Play,
  Settings,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  href: string;
  icon: LucideIcon;
  label: string;
}

const navItems: NavItem[] = [
  { href: "/", icon: MessagesSquare, label: "Chat" },
  { href: "/lists", icon: Layers, label: "Lists" },
  { href: "/contacts", icon: Users, label: "Contacts" },
  { href: "/sequences", icon: Play, label: "Sequences" },
  { href: "/templates", icon: FileEdit, label: "Templates" },
  { href: "/universe", icon: Globe, label: "Universe" },
  { href: "/audit", icon: ShieldCheck, label: "Audit" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

export const Sidebar = () => {
  const { pathname } = useLocation();

  const isActive = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      className="flex shrink-0 flex-col items-center border-r"
      style={{
        background: "var(--bg-primary)",
        borderColor: "var(--border-subtle)",
        width: 56,
      }}
    >
      <Link
        aria-label="Apollo Outreach home"
        className="flex h-14 w-14 items-center justify-center"
        to="/"
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-md"
          style={{ background: "var(--accent-soft)", border: "1px solid var(--accent)" }}
        >
          <Zap size={14} strokeWidth={2.5} style={{ color: "var(--accent)" }} />
        </span>
      </Link>

      <nav className="flex flex-1 flex-col items-center gap-1.5 pt-2">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              aria-label={item.label}
              className="group relative flex h-10 w-10 items-center justify-center rounded-md transition-colors"
              key={item.href}
              style={{
                background: active ? "var(--accent-soft)" : "transparent",
                color: active ? "var(--accent)" : "var(--text-dim)",
              }}
              to={item.href}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
              <span
                className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md px-2 py-1 font-medium text-xs opacity-0 transition-opacity group-hover:opacity-100"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                  zIndex: 50,
                }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};
