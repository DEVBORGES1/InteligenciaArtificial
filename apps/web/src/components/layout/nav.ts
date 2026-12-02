import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  History,
  Layers,
  LayoutDashboard,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/materiais', label: 'Materiais', icon: BookOpen },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/simulados', label: 'Simulados', icon: ClipboardCheck },
  { to: '/desempenho', label: 'Desempenho', icon: BarChart3 },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
];
