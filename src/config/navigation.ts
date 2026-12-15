import type { LucideIcon } from 'lucide-react';
import {
  Banknote,
  ChartNoAxesCombined,
  ClipboardList,
  FileText,
  Handshake,
  Landmark,
  LayoutDashboard,
  Newspaper,
  Receipt,
  ScrollText,
  Settings,
  Shield,
  Users,
  Wallet,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission?: string;
  match?: 'exact' | 'prefix';
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/', icon: LayoutDashboard },
      { label: 'Analytics', href: '/analytics', icon: ChartNoAxesCombined, permission: 'analytics.read' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Applications', href: '/applications', icon: ClipboardList, permission: 'applications.read' },
      { label: 'Enquiries', href: '/enquiries', icon: ScrollText, permission: 'enquiries.read' },
      { label: 'Investors', href: '/investors', icon: Handshake, permission: 'investors.read' },
      { label: 'Sponsorships', href: '/sponsorships', icon: Landmark, permission: 'sponsorships.read' },
      { label: 'Partners', href: '/partners', icon: Handshake, permission: 'partners.read' },
    ],
  },
  {
    title: 'Content',
    items: [
      { label: 'Content', href: '/content', icon: Newspaper, permission: 'content.read', match: 'prefix' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Overview', href: '/finance', icon: Wallet, permission: 'finance.read' },
      { label: 'Pricing plans', href: '/finance/fees', icon: Banknote, permission: 'fees.read' },
      { label: 'Invoices', href: '/finance/invoices', icon: FileText, permission: 'invoices.read' },
      { label: 'Payments', href: '/finance/payments', icon: Receipt, permission: 'payments.read' },
      { label: 'Bank transfers', href: '/finance/bank-transfers', icon: Landmark, permission: 'bank_transfers.read' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Users', href: '/users', icon: Users, permission: 'users.manage' },
      { label: 'Audit log', href: '/audit-logs', icon: Shield, permission: 'audit.read' },
      { label: 'Privacy & cookies', href: '/privacy', icon: Shield, permission: 'analytics.read' },
      { label: 'Settings', href: '/settings', icon: Settings, permission: 'settings.manage' },
    ],
  },
];

export function flattenNav(groups: NavGroup[] = NAV_GROUPS): NavItem[] {
  return groups.flatMap((group) => group.items);
}

export function crumbsForPath(pathname: string): { label: string; href?: string }[] {
  const crumbs: { label: string; href?: string }[] = [{ label: 'Admin', href: '/' }];
  if (pathname === '/') {
    crumbs.push({ label: 'Dashboard' });
    return crumbs;
  }
  const match = flattenNav().find((item) => item.href === pathname);
  const group = NAV_GROUPS.find((entry) => entry.items.some((item) => item.href === pathname));
  const prefix = flattenNav().find(
    (item) => item.match === 'prefix' && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
  );
  if (group && match) {
    if (group.title !== match.label) crumbs.push({ label: group.title });
    crumbs.push({ label: match.label });
    return crumbs;
  }
  if (prefix) {
    const prefixGroup = NAV_GROUPS.find((entry) => entry.items.some((item) => item.href === prefix.href));
    if (prefixGroup && prefixGroup.title !== prefix.label) crumbs.push({ label: prefixGroup.title });
    crumbs.push({ label: prefix.label, href: prefix.href });
    const rest = pathname.slice(prefix.href.length).split('/').filter(Boolean);
    rest.forEach((segment) => crumbs.push({ label: segment.replaceAll('-', ' ') }));
    return crumbs;
  }
  pathname
    .split('/')
    .filter(Boolean)
    .forEach((segment) => {
      crumbs.push({ label: segment.replaceAll('-', ' ') });
    });
  return crumbs;
}
