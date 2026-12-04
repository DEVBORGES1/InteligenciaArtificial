import {
  ChevronDown,
  ChevronRight,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '@/hooks/use-auth';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { CountPill } from '../ui/badge';
import { NotebookDot } from '../ui/notebook-tile';
import { Brand } from './brand';
import {
  lastNotebookId,
  libraryPath,
  NAV_SECTIONS,
  notebookPath,
  type NavCounter,
  type NavItem,
} from './nav-items';

const TREE_KEY = 'docsense:tree-open';

function useNavCounters(): Record<NavCounter, number> {
  // The sidebar never triggers its own request: it reuses what pages loaded.
  const { notebooks, flashcardDecks } = useWorkspaceData({ refresh: false });
  return {
    notebooks: notebooks.length,
    sources: notebooks.reduce((sum, notebook) => sum + notebook.sourceCount, 0),
    dueFlashcards: flashcardDecks.reduce((sum, deck) => sum + deck.dueCount, 0),
  };
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onClose,
  onCreateNotebook,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onClose?: () => void;
  onCreateNotebook: () => void;
}) {
  const { pathname } = useLocation();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { notebooks } = useNotebooks();
  const counters = useNavCounters();
  const [treeOpen, setTreeOpen] = useState(() => {
    try {
      return localStorage.getItem(TREE_KEY) !== 'closed';
    } catch {
      return true;
    }
  });

  function toggleTree() {
    setTreeOpen((open) => {
      try {
        localStorage.setItem(TREE_KEY, open ? 'closed' : 'open');
      } catch {
        // Preference is only kept for this session.
      }
      return !open;
    });
  }

  function destination(item: NavItem): string {
    if (item.to) return item.to;
    // "Tutor IA": the notebook studied last, else the most recent one.
    const remembered = lastNotebookId();
    const target = notebooks.find((notebook) => notebook.id === remembered) ?? notebooks[0] ?? null;
    return target ? notebookPath(target.id) : libraryPath('cadernos');
  }

  const activeNotebookId = /^\/cadernos\/([^/]+)/.exec(pathname)?.[1] ?? null;

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-[60px] shrink-0 items-center gap-2',
          collapsed ? 'justify-center px-2' : 'justify-between pr-3 pl-4',
        )}
      >
        <Brand compact={collapsed} />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="inline-flex size-[30px] items-center justify-center rounded-lg text-icon hover:bg-[#222] hover:text-fg"
          >
            <X className="size-4" />
          </button>
        )}
        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Recolher menu"
            title="Recolher menu"
            className="inline-flex size-[30px] items-center justify-center rounded-lg text-icon hover:bg-[#222] hover:text-fg"
          >
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>
      {onToggleCollapse && collapsed && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Expandir menu"
          title="Expandir menu"
          className="mx-auto mb-1.5 inline-flex h-[30px] w-[34px] items-center justify-center rounded-lg text-icon hover:bg-[#222] hover:text-fg"
        >
          <PanelLeftOpen className="size-4" />
        </button>
      )}

      <nav
        aria-label="Navegação principal"
        className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-x-hidden overflow-y-auto px-2.5 pt-1 pb-3"
      >
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="flex flex-col gap-0.5">
            {collapsed ? (
              <div className="mx-2.5 mb-2 h-px bg-[#262626]" aria-hidden />
            ) : (
              <p className="mb-1.5 px-2.5 font-mono text-[10px] font-medium tracking-[0.1em] text-[#777] uppercase">
                {section.label}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = item.isActive(pathname, search);
                const Icon = item.icon;
                const count = item.counter ? counters[item.counter] : 0;
                const showTree = !collapsed && item.tree && notebooks.length > 0;
                return (
                  <li key={item.id}>
                    <div className="relative flex items-center">
                      <Link
                        to={destination(item)}
                        onClick={(event) => {
                          if (item.to) {
                            onNavigate?.();
                            return;
                          }
                          // Resolve at click time: the remembered notebook may have changed.
                          event.preventDefault();
                          navigate(destination(item));
                          onNavigate?.();
                        }}
                        aria-current={active ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          'relative flex h-[34px] w-full items-center gap-2.5 rounded-[9px] px-2.5 text-[13.5px] transition-[background-color,color,box-shadow] duration-150 hover:text-fg hover:shadow-[inset_0_0_0_100px_rgba(255,255,255,.035)]',
                          collapsed && 'justify-center',
                          active ? 'bg-primary/11 font-medium text-fg' : 'text-[#a1a1a1]',
                          showTree && 'pr-8',
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'absolute top-[9px] bottom-[9px] -left-2.5 w-[3px] rounded-r-[3px] bg-primary transition-opacity',
                            active ? 'opacity-100' : 'opacity-0',
                          )}
                        />
                        <Icon
                          className={cn(
                            'size-[17px] shrink-0',
                            active ? 'text-primary' : 'text-icon',
                          )}
                          aria-hidden
                        />
                        {collapsed ? (
                          <span className="sr-only">{item.label}</span>
                        ) : (
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        )}
                        {!collapsed && count > 0 && (
                          <>
                            <CountPill value={count} hot={item.hot} />
                            <span className="sr-only">
                              {item.hot ? ` (${count} pendentes)` : ` (${count})`}
                            </span>
                          </>
                        )}
                      </Link>
                      {showTree && (
                        <button
                          type="button"
                          onClick={toggleTree}
                          aria-expanded={treeOpen}
                          aria-label={treeOpen ? 'Ocultar cadernos' : 'Mostrar cadernos'}
                          className="absolute right-1.5 inline-flex rounded-[5px] p-0.5 text-faint hover:bg-[#2a2a2a] hover:text-fg"
                        >
                          {treeOpen ? (
                            <ChevronDown className="size-3.5" />
                          ) : (
                            <ChevronRight className="size-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                    {showTree && treeOpen && (
                      <ul
                        aria-label="Cadernos"
                        className="relative mt-0.5 mb-1 ml-[19px] flex flex-col gap-px pl-3"
                      >
                        <span
                          aria-hidden
                          className="absolute top-0 bottom-[15px] left-0 w-px bg-[#2c2c2c]"
                        />
                        {notebooks.map((notebook) => {
                          const current = activeNotebookId === notebook.id;
                          return (
                            <li key={notebook.id} className="relative">
                              <span
                                aria-hidden
                                className="absolute top-[15px] -left-3 h-px w-[9px] bg-[#2c2c2c]"
                              />
                              <Link
                                to={notebookPath(notebook.id)}
                                onClick={onNavigate}
                                aria-current={current ? 'page' : undefined}
                                className={cn(
                                  'flex h-[30px] items-center gap-[9px] rounded-lg px-2 text-[12.5px] hover:text-fg hover:shadow-[inset_0_0_0_100px_rgba(255,255,255,.035)]',
                                  current ? 'bg-[#232323] text-fg' : 'text-muted',
                                )}
                              >
                                <NotebookDot id={notebook.id} />
                                <span className="min-w-0 flex-1 truncate">{notebook.title}</span>
                              </Link>
                            </li>
                          );
                        })}
                        <li className="relative">
                          <span
                            aria-hidden
                            className="absolute top-[15px] -left-3 h-px w-[9px] bg-[#2c2c2c]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onNavigate?.();
                              onCreateNotebook();
                            }}
                            className="flex h-[30px] w-full items-center gap-2 rounded-lg px-2 text-[12.5px] text-icon hover:text-fg"
                          >
                            <Plus className="size-[13px]" aria-hidden />
                            Novo caderno
                          </button>
                        </li>
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-2.5">
        <UserBox collapsed={collapsed} />
      </div>
    </div>
  );
}

function UserBox({ collapsed }: { collapsed: boolean }) {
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
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-[10px] p-1.5',
        collapsed && 'justify-center',
      )}
    >
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary-subtle text-[13px] font-semibold text-primary-light uppercase"
        aria-hidden
        title={collapsed ? `${user.displayName} · ${user.email}` : undefined}
      >
        {user.displayName.charAt(0)}
      </span>
      {!collapsed && (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{user.displayName}</p>
            <p className="truncate text-[11.5px] text-subtle">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sair"
            title="Sair"
            className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg text-icon hover:bg-[#222] hover:text-fg"
          >
            <LogOut className="size-[15px]" />
          </button>
        </>
      )}
    </div>
  );
}
