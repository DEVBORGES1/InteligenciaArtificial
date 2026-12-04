import {
  ArrowRight,
  BookOpen,
  ChartColumn,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  NotebookText,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MONO } from './landing-styles';
import { Bar, CountBadge, Logo, TopGlow, TypeChip } from './landing-ui';

/** Width the mock dashboard is authored at; it is scaled down to fit narrower screens. */
const MOCK_WIDTH = 1200;
const MOCK_HEIGHT = 720;

function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / MOCK_WIDTH));
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, scale };
}

const navLabel: CSSProperties = {
  margin: '0 0 6px',
  padding: '0 10px',
  fontFamily: MONO,
  fontSize: 10,
  fontWeight: 500,
  letterSpacing: '0.1em',
  color: '#777',
  textTransform: 'uppercase',
};

interface NavRow {
  label: string;
  icon: LucideIcon;
  badge?: string;
  hot?: boolean;
  chevron?: boolean;
}

const NAV_GROUPS: { title: string; rows: NavRow[] }[] = [
  {
    title: 'Biblioteca',
    rows: [
      { label: 'Meus cadernos', icon: NotebookText, badge: '4', chevron: true },
      { label: 'Todas as fontes', icon: FileText, badge: '10' },
      { label: 'Materiais recentes', icon: Clock },
    ],
  },
  {
    title: 'Aprendizado',
    rows: [
      { label: 'Tutor IA', icon: MessageSquare },
      { label: 'Resumos e guias', icon: Sparkles },
      { label: 'Flashcards', icon: Layers, badge: '18', hot: true },
      { label: 'Simulados', icon: ClipboardCheck },
    ],
  },
  {
    title: 'Acompanhamento',
    rows: [
      { label: 'Meu desempenho', icon: ChartColumn },
      { label: 'Histórico', icon: History },
    ],
  },
  { title: 'Sistema', rows: [{ label: 'Configurações', icon: Settings }] },
];

function NavItem({ row }: { row: NavRow }) {
  const Icon = row.icon;
  return (
    <div
      style={{
        display: 'flex',
        height: 34,
        alignItems: 'center',
        gap: 10,
        padding: '0 10px',
        borderRadius: 9,
        fontSize: 13.5,
        color: '#a1a1a1',
      }}
    >
      <Icon size={17} color="#7c7c7c" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{row.label}</span>
      {row.badge && <CountBadge hot={row.hot}>{row.badge}</CountBadge>}
      {row.chevron && <ChevronRight size={14} color="#6f6f6f" />}
    </div>
  );
}

function Sidebar() {
  return (
    <aside
      style={{
        width: 248,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: 16,
        border: '1px solid #232323',
        background: '#171717',
      }}
    >
      <div
        style={{
          height: 60,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          padding: '0 12px 0 16px',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Logo size={28} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap',
            }}
          >
            DOCSENSE <span style={{ color: '#e53925' }}>AI</span>
          </span>
        </span>
        <PanelLeftClose size={16} color="#7c7c7c" />
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          padding: '4px 10px 12px',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <p style={navLabel}>Visão geral</p>
          <div
            style={{
              position: 'relative',
              display: 'flex',
              height: 34,
              alignItems: 'center',
              gap: 10,
              padding: '0 10px',
              borderRadius: 9,
              background: 'rgba(229,57,37,.11)',
              fontSize: 13.5,
              fontWeight: 500,
              color: '#f5f5f5',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 9,
                bottom: 9,
                left: -10,
                width: 3,
                borderRadius: '0 3px 3px 0',
                background: '#e53925',
              }}
            />
            <LayoutDashboard size={17} color="#e53925" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1 }}>Dashboard</span>
          </div>
        </div>
        {NAV_GROUPS.map((group) => (
          <div key={group.title} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <p style={navLabel}>{group.title}</p>
            {group.rows.map((row) => (
              <NavItem key={row.label} row={row} />
            ))}
          </div>
        ))}
      </div>
      <div style={{ flexShrink: 0, borderTop: '1px solid #232323', padding: 10 }}>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 6, borderRadius: 10 }}
        >
          <span
            style={{
              display: 'flex',
              width: 32,
              height: 32,
              flexShrink: 0,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              border: '1px solid rgba(229,57,37,.35)',
              background: '#2a1512',
              fontSize: 13,
              fontWeight: 600,
              color: '#ff7a66',
            }}
          >
            A
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Ana Lima
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 11.5,
                color: '#8a8a8a',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              ana.lima@email.com
            </p>
          </div>
          <LogOut size={15} color="#7c7c7c" style={{ marginRight: 7 }} />
        </div>
      </div>
    </aside>
  );
}

const monoCaption: CSSProperties = {
  fontFamily: MONO,
  fontSize: 10.5,
  fontWeight: 500,
  letterSpacing: '0.09em',
  color: '#8a8a8a',
  textTransform: 'uppercase',
};

const cardShell: CSSProperties = {
  borderRadius: 16,
  border: '1px solid #282828',
  background: '#181818',
};

function Cover({ size, radius, tone = 0 }: { size: number; radius: number; tone?: number }) {
  return (
    <span
      className="lp-cover"
      style={{
        display: 'inline-flex',
        width: size,
        height: size,
        flexShrink: 0,
        overflow: 'hidden',
        borderRadius: radius,
        border: '1px solid rgba(255,255,255,.1)',
        filter: tone ? `hue-rotate(${tone}deg)` : undefined,
      }}
    />
  );
}

function ActionRow({
  icon: Icon,
  title,
  meta,
  action,
  top,
}: {
  icon: LucideIcon;
  title: string;
  meta: string;
  action: string;
  top?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '11px 14px',
        background: '#151515',
        borderTop: top ? '1px solid #232323' : undefined,
      }}
    >
      <span
        style={{
          display: 'flex',
          width: 30,
          height: 30,
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 8,
          border: '1px solid #2a2a2a',
          background: '#1f1f1f',
          color: '#bdbdbd',
        }}
      >
        <Icon size={15} />
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: 'block', fontSize: 13.5, fontWeight: 500 }}>{title}</span>
        <span style={{ display: 'block', fontSize: 12, color: '#8a8a8a' }}>{meta}</span>
      </span>
      <span
        style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#d4d4d4' }}
      >
        {action}
        <ArrowRight size={14} />
      </span>
    </div>
  );
}

const solidButton: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  height: 36,
  padding: '0 14px',
  borderRadius: 10,
  border: '1px solid #e53925',
  background: '#e53925',
  fontSize: 13.5,
  fontWeight: 500,
  color: '#fff',
};

const quietButton: CSSProperties = {
  ...solidButton,
  border: '1px solid #303030',
  background: '#1c1c1c',
  color: '#f5f5f5',
};

const STATS: { icon: LucideIcon; label: string; value: string; hint: string }[] = [
  { icon: NotebookText, label: 'Cadernos', value: '4', hint: '1 atualizado hoje' },
  { icon: FileText, label: 'Fontes', value: '10', hint: '2 em processamento' },
  { icon: Layers, label: 'Flashcards', value: '45', hint: '18 para revisar' },
  { icon: ChartColumn, label: 'Taxa de acerto', value: '69%', hint: 'em 35 questões respondidas' },
];

const WEAK_TOPICS = [
  { name: 'Controle de constitucionalidade', value: 44 },
  { name: 'Árvores AVL', value: 50 },
];

function Dashboard() {
  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: 16,
        border: '1px solid #222',
        background: '#111111',
      }}
    >
      <div
        style={{
          height: 58,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '0 16px 0 24px',
          borderBottom: '1px solid #1f1f1f',
        }}
      >
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <span style={{ color: '#8a8a8a' }}>Visão geral</span>
          <ChevronRight size={14} color="#4a4a4a" />
          <span style={{ fontWeight: 500, color: '#f5f5f5' }}>Dashboard</span>
        </div>
        <div
          style={{
            width: 300,
            height: 36,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 6px 0 11px',
            boxSizing: 'border-box',
            borderRadius: 10,
            border: '1px solid #2a2a2a',
            background: '#181818',
          }}
        >
          <Search size={15} color="#6f6f6f" />
          <span style={{ flex: 1, fontSize: 13.5, color: '#6f6f6f' }}>Pesquisar cadernos…</span>
          <span
            style={{
              borderRadius: 6,
              border: '1px solid #303030',
              padding: '2px 6px',
              fontFamily: MONO,
              fontSize: 10.5,
              color: '#8a8a8a',
            }}
          >
            ⌘K
          </span>
        </div>
        <span style={{ ...solidButton, whiteSpace: 'nowrap' }}>
          <Plus size={16} />
          Adicionar material
        </span>
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          padding: '28px 32px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p
            style={{
              margin: 0,
              fontFamily: MONO,
              fontSize: 11,
              letterSpacing: '0.08em',
              color: '#8a8a8a',
              textTransform: 'uppercase',
            }}
          >
            Sexta-feira, 4 de dezembro
          </p>
          <h1
            style={{
              margin: 0,
              fontSize: 28,
              lineHeight: 1.2,
              fontWeight: 600,
              letterSpacing: '-0.03em',
            }}
          >
            Boa tarde, Ana.
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: '#929292' }}>
            Você tem <span style={{ color: '#f5f5f5' }}>18 flashcards</span> para revisar e{' '}
            <span style={{ color: '#f5f5f5' }}>2 assuntos</span> abaixo de 70% de acerto.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.65fr 1fr', gap: 16 }}>
          <section
            style={{
              ...cardShell,
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              overflow: 'hidden',
              padding: 20,
            }}
          >
            <TopGlow />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span style={monoCaption}>Continuar estudando</span>
              <span style={{ fontFamily: MONO, fontSize: 11, color: '#8a8a8a' }}>
                Atualizado há 3 h
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <Cover size={44} radius={12} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600, letterSpacing: '-0.02em' }}>
                  Estruturas de Dados
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#929292' }}>
                  Listas, pilhas, filas, árvores e grafos — material da disciplina.
                </p>
                <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {['PDF', 'PPTX', 'MD', 'URL'].map((type) => (
                    <TypeChip key={type} small>
                      {type}
                    </TypeChip>
                  ))}
                  <span style={{ marginLeft: 6, fontSize: 12, color: '#8a8a8a' }}>4 fontes</span>
                </div>
              </div>
            </div>
            <div style={{ overflow: 'hidden', borderRadius: 12, border: '1px solid #262626' }}>
              <ActionRow
                icon={MessageSquare}
                title="Balanceamento AVL"
                meta="Conversa no modo Chat · há 5 h"
                action="Retomar"
              />
              <ActionRow
                top
                icon={ClipboardCheck}
                title="Simulado: Árvores binárias"
                meta="Última tentativa: 8/10 (80%) · há 3 h"
                action="Refazer"
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={solidButton}>
                <BookOpen size={16} />
                Abrir caderno
              </span>
              <span style={quietButton}>
                <Layers size={16} />
                Revisar flashcards
              </span>
            </div>
          </section>

          <section
            style={{
              ...cardShell,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              padding: 20,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={monoCaption}>Seu progresso</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12.5,
                  color: '#a1a1a1',
                }}
              >
                Desempenho
                <ArrowRight size={13} />
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1,
                overflow: 'hidden',
                borderRadius: 12,
                border: '1px solid #262626',
                background: '#262626',
              }}
            >
              {STATS.map(({ icon: Icon, label, value, hint }) => (
                <div
                  key={label}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    background: '#151515',
                    padding: '13px 14px',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12,
                      color: '#929292',
                    }}
                  >
                    <Icon size={13} />
                    {label}
                  </p>
                  <p style={{ margin: 0, fontSize: 24, fontWeight: 600, letterSpacing: '-0.03em' }}>
                    {value}
                  </p>
                  <p style={{ margin: 0, fontSize: 11.5, color: '#8a8a8a' }}>{hint}</p>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <p style={{ margin: '0 0 6px', fontSize: 12.5, color: '#929292' }}>
                Assuntos com menor acerto
              </p>
              {WEAK_TOPICS.map((topic) => (
                <div
                  key={topic.name}
                  style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '7px 0' }}
                >
                  <span
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      fontSize: 13,
                    }}
                  >
                    <span>{topic.name}</span>
                    <span style={{ fontFamily: MONO, fontSize: 12, color: '#ff7a66' }}>
                      {topic.value}%
                    </span>
                  </span>
                  <Bar value={topic.value} color="#e53925" />
                </div>
              ))}
            </div>
          </section>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.65fr 1fr', gap: 16 }}>
          <section style={{ ...cardShell, padding: '16px 8px 8px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '0 10px 12px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 600, letterSpacing: '-0.01em' }}>
                Cadernos recentes
              </h2>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12.5,
                  color: '#a1a1a1',
                }}
              >
                Ver todos
                <ArrowRight size={13} />
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 10,
                borderRadius: 10,
              }}
            >
              <Cover size={40} radius={11} tone={-12} />
              <span style={{ minWidth: 0, flex: 1 }}>
                <span style={{ display: 'block', fontSize: 13.5, fontWeight: 500 }}>
                  Direito Constitucional
                </span>
                <span
                  style={{
                    display: 'block',
                    fontSize: 12,
                    color: '#8a8a8a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  Preparação para concurso: princípios fundamentais e controle de
                  constitucionalidade.
                </span>
              </span>
              <span style={{ minWidth: 74, textAlign: 'right', fontSize: 12, color: '#8a8a8a' }}>
                há 1 dia
              </span>
            </div>
          </section>
          <section style={{ ...cardShell, padding: '16px 18px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingBottom: 12,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 600, letterSpacing: '-0.01em' }}>
                Atividades recentes
              </h2>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12.5,
                  color: '#a1a1a1',
                }}
              >
                Histórico
                <ArrowRight size={13} />
              </span>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <span
                style={{
                  display: 'flex',
                  width: 27,
                  height: 27,
                  flexShrink: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 8,
                  border: '1px solid #2a2a2a',
                  background: '#1f1f1f',
                  color: '#bdbdbd',
                }}
              >
                <ClipboardCheck size={14} />
              </span>
              <span style={{ minWidth: 0, flex: 1, paddingTop: 2 }}>
                <span style={{ display: 'block', fontSize: 13, lineHeight: 1.375 }}>
                  Simulado concluído: Árvores binárias
                </span>
                <span
                  style={{
                    marginTop: 3,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11.5,
                    color: '#8a8a8a',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span style={{ width: 6, height: 6, borderRadius: 2, background: '#F08A6E' }} />
                  Estruturas de Dados
                  <span>·</span>
                  <span style={{ fontFamily: MONO, fontSize: 11 }}>há 3 h</span>
                </span>
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/** The product dashboard, drawn at a fixed size and scaled to fit its frame. */
export function DashboardMock() {
  const { ref, scale } = useFitScale();
  return (
    <div
      aria-hidden
      style={{
        position: 'relative',
        borderRadius: 22,
        border: '1px solid #282828',
        background: '#111111',
        padding: 8,
        boxShadow: '0 40px 120px rgba(0,0,0,.6)',
      }}
    >
      <TopGlow />
      <div
        ref={ref}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: `${MOCK_WIDTH} / ${MOCK_HEIGHT}`,
          overflow: 'hidden',
          borderRadius: 15,
          background: '#0b0b0b',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: MOCK_WIDTH,
            height: MOCK_HEIGHT,
            transformOrigin: '0 0',
            transform: `scale(${scale})`,
            textAlign: 'left',
            fontSize: 14,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              height: '100%',
              gap: 10,
              padding: 10,
              boxSizing: 'border-box',
              background: '#0b0b0b',
            }}
          >
            <Sidebar />
            <Dashboard />
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: -2,
            right: -2,
            bottom: -2,
            height: '38%',
            background: 'linear-gradient(180deg,rgba(11,11,11,0),#0b0b0b 92%)',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
}
