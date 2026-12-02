import { LogOut, X } from 'lucide-react';
import { NavLink } from 'react-router';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { Button } from '../ui/button';
import { Brand } from './brand';
import { PRIMARY_NAV, SECONDARY_NAV, type NavItem } from './nav-items';

function NavItemLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
          isActive ? 'bg-primary-subtle text-fg' : 'text-muted hover:bg-card hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary-light"
              aria-hidden
            />
          )}
          <Icon
            className={cn(
              'size-[18px]',
              isActive ? 'text-primary-light' : 'text-subtle group-hover:text-fg',
            )}
            aria-hidden
          />
          {item.label}
        </>
      )}
    </NavLink>
  );
}

export function SidebarContent({
  onNavigate,
  onClose,
}: {
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Brand />
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar menu">
            <X />
          </Button>
        )}
      </div>

      <nav
        aria-label="Navegação principal"
        className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4"
      >
        <ul className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <li key={item.to}>
              <NavItemLink item={item} {...(onNavigate && { onNavigate })} />
            </li>
          ))}
        </ul>
        <ul className="mt-auto space-y-1 border-t border-border pt-4">
          {SECONDARY_NAV.map((item) => (
            <li key={item.to}>
              <NavItemLink item={item} {...(onNavigate && { onNavigate })} />
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-border p-4">
        <UserBox />
      </div>
    </div>
  );
}

function UserBox() {
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  if (!user) return null;

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      showToast({
        title: 'Não foi possível sair',
        description: error instanceof Error ? error.message : undefined,
        variant: 'error',
      });
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-xl bg-card p-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary-subtle text-sm font-semibold text-primary-light uppercase"
        aria-hidden
      >
        {user.displayName.charAt(0)}
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium">{user.displayName}</p>
        <p className="truncate text-xs text-subtle">{user.email}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-8"
        onClick={handleSignOut}
        aria-label="Sair"
        title="Sair"
      >
        <LogOut />
      </Button>
    </div>
  );
}

/** Fixed sidebar for large screens. */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-sidebar lg:block">
      <SidebarContent />
    </aside>
  );
}
