import {
  LayoutDashboard,
  FolderOpen,
  BarChart2,
  Users,
  HeadphonesIcon,
  Settings,
  CreditCard,
  MessageSquare,
  Scale,
  BellRing,
  Star,
  Bot,
} from 'lucide-react';

export const mainNav = [
  { label: 'Dashboard',        icon: LayoutDashboard, path: '/admin/dashboard'     },
  { label: 'Scan Reports',     icon: FolderOpen,      path: '/admin/reports'       },
  { label: 'Trade Monitor',    icon: BarChart2,       path: '/admin/trade'         },
  { label: 'Disputes',         icon: Scale,           path: '/admin/disputes'      },
  { label: 'Quality Override', icon: Bot,             path: '/admin/quality'       },
  { label: 'Users',            icon: Users,           path: '/admin/directory'     },
  { label: 'Payments',         icon: CreditCard,      path: '/admin/payments'      },
  { label: 'Conversations',    icon: MessageSquare,   path: '/admin/conversations' },
  { label: 'Reviews',          icon: Star,            path: '/admin/reviews'       },
];

export const helpNav = [
  { label: 'Broadcast',    icon: BellRing,       path: '/admin/broadcast' },
  { label: 'Support Desk', icon: HeadphonesIcon, path: '/admin/support'   },
  { label: 'Settings',     icon: Settings,       path: '/admin/settings'  },
];
