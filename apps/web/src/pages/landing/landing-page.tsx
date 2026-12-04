import {
  ArrowRight,
  ArrowUp,
  ChartColumn,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Copy,
  FileText,
  GraduationCap,
  Layers,
  Loader,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  SquarePen,
  CircleCheck,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/components/layout/nav-items';
import { DashboardMock } from './landing-mock';
import { container, MONO, primaryButton, sectionHeading, sectionPad } from './landing-styles';
import { Bar, Eyebrow, Logo, TypeChip } from './landing-ui';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './landing.css';

const NAV_LINKS = [
  { href: '#tutor', label: 'Tutor IA' },
  { href: '#recursos', label: 'Recursos' },
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#para-quem', label: 'Para quem' },
];

const GITHUB_URL = 'https://github.com/DEVBORGES1/InteligenciaArtificial';

function Brand({ logo, text }: { logo: number; text: number }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <Logo size={logo} />
      <span
        style={{ fontSize: text, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}
      >
        DOCSENSE <span style={{ color: '#e53925' }}>AI</span>
      </span>
    </span>
  );
}

function Nav() {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        background: 'rgba(11,11,11,.82)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #1f1f1f',
      }}
    >
      <div
        style={{
          ...container,
          height: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 28,
        }}
      >
        <a href="#topo" style={{ color: '#f5f5f5', flexShrink: 0 }} aria-label="DOCSENSE AI — topo">
          <Brand logo={28} text={14} />
        </a>
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
          }}
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="lp-nav-link"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                height: 32,
                padding: '0 12px',
                borderRadius: 9,
                fontSize: 13.5,
                color: '#a1a1a1',
                whiteSpace: 'nowrap',
              }}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <Link
            to={ROUTES.login}
            className="lp-ghost"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: 36,
              padding: '0 14px',
              borderRadius: 10,
              border: '1px solid transparent',
              fontSize: 13.5,
              fontWeight: 500,
              color: '#d4d4d4',
              whiteSpace: 'nowrap',
            }}
          >
            Entrar
          </Link>
          <Link
            to={ROUTES.signup}
            className="lp-primary"
            style={{
              ...primaryButton,
              height: 36,
              padding: '0 14px',
              borderRadius: 10,
              fontSize: 13.5,
            }}
          >
            Criar conta
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section id="topo" style={{ position: 'relative', overflow: 'hidden' }}>
      <div
        aria-hidden
        className="lp-grid"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: 760,
          opacity: 0.7,
          maskImage: 'linear-gradient(180deg,#000 0%,rgba(0,0,0,.6) 45%,transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg,#000 0%,rgba(0,0,0,.6) 45%,transparent 100%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'relative',
          ...container,
          padding: 'clamp(40px,6vw,72px) 24px 0',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,440px),1fr))',
            alignItems: 'center',
            gap: '16px 24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              textAlign: 'left',
              paddingBottom: 'calc(clamp(56px,8vw,110px) + 24px)',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                height: 28,
                padding: '0 12px',
                borderRadius: 999,
                border: '1px solid rgba(229,57,37,.25)',
                background: 'rgba(229,57,37,.1)',
                fontFamily: MONO,
                fontSize: 11,
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
                color: '#ff7a66',
              }}
            >
              <span>Estude</span>
              <Dot />
              <span>Aprenda</span>
              <Dot />
              <span>Evolua</span>
            </span>
            <h1
              style={{
                margin: '26px 0 0',
                maxWidth: 620,
                fontSize: 'clamp(40px,5.6vw,70px)',
                lineHeight: 1.02,
                fontWeight: 600,
                letterSpacing: '-0.045em',
                textWrap: 'balance',
              }}
            >
              Transforme seus materiais em <span style={{ color: '#e53925' }}>conhecimento.</span>
            </h1>
            <p
              style={{
                margin: '24px 0 0',
                maxWidth: 540,
                fontSize: 'clamp(15px,1.6vw,17.5px)',
                lineHeight: 1.55,
                color: '#929292',
                textWrap: 'pretty',
              }}
            >
              Adicione PDFs, slides, documentos e links a um caderno. Converse com eles por meio de
              um tutor que cita a página exata e gere resumos, flashcards e simulados — tudo a
              partir das suas próprias fontes.
            </p>
            <div style={{ marginTop: 32, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link
                to={ROUTES.signup}
                className="lp-primary"
                style={{ ...primaryButton, height: 46, padding: '0 20px' }}
              >
                Começar agora
                <ArrowRight size={16} />
              </Link>
              <a
                href="#tutor"
                className="lp-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  height: 46,
                  padding: '0 20px',
                  borderRadius: 12,
                  border: '1px solid #303030',
                  background: '#1c1c1c',
                  fontSize: 14.5,
                  fontWeight: 500,
                  color: '#f5f5f5',
                  whiteSpace: 'nowrap',
                }}
              >
                Ver o tutor em ação
              </a>
            </div>
            <div
              style={{
                marginTop: 28,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ marginRight: 6, fontSize: 12.5, color: '#8a8a8a' }}>Funciona com</span>
              {['PDF', 'DOCX', 'PPTX', 'TXT', 'MD', 'URL'].map((type) => (
                <TypeChip key={type}>{type}</TypeChip>
              ))}
            </div>
          </div>

          <div style={{ position: 'relative', width: '100%', maxWidth: 580, margin: '0 auto' }}>
            <div
              aria-hidden
              style={{
                position: 'absolute',
                left: '10%',
                right: '10%',
                top: '8%',
                bottom: '4%',
                borderRadius: '50%',
                background:
                  'radial-gradient(circle at 50% 45%,rgba(229,57,37,.42),rgba(229,57,37,.12) 45%,rgba(229,57,37,0) 70%)',
                filter: 'blur(30px)',
                pointerEvents: 'none',
              }}
            />
            <img
              src="/assets/mascote.webp"
              width={1000}
              height={943}
              alt="Mascote do DOCSENSE AI: um robô de moletom preto com detalhes vermelhos, estendendo a mão e segurando um livro"
              style={{
                position: 'relative',
                display: 'block',
                width: '100%',
                height: 'auto',
                aspectRatio: '1000 / 943',
                filter: 'drop-shadow(0 30px 60px rgba(0,0,0,.55))',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '1%',
                left: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 14px 9px 9px',
                borderRadius: '14px 14px 14px 4px',
                border: '1px solid #2e2e2e',
                background: 'rgba(24,24,24,.92)',
                backdropFilter: 'blur(8px)',
                boxShadow: '0 12px 32px rgba(0,0,0,.45)',
              }}
            >
              <span
                style={{
                  display: 'flex',
                  width: 26,
                  height: 26,
                  flexShrink: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 8,
                  background: '#2a1512',
                  color: '#ff7a66',
                }}
              >
                <ShieldCheck size={14} />
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap' }}>
                  Pergunte. Eu cito a página.
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: 10.5,
                    whiteSpace: 'nowrap',
                    color: '#8a8a8a',
                  }}
                >
                  Árvores AVL.pdf · p. 14
                </span>
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            width: '100%',
            marginTop: 'calc(-1 * clamp(56px,8vw,110px))',
          }}
        >
          <DashboardMock />
        </div>
      </div>
    </section>
  );
}

function Dot() {
  return (
    <span style={{ width: 3, height: 3, borderRadius: '50%', background: '#e53925' }} aria-hidden />
  );
}

function IconTile({ icon: Icon, size = 17 }: { icon: LucideIcon; size?: number }) {
  return (
    <span
      style={{
        display: 'flex',
        width: 34,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 10,
        border: '1px solid #2e2e2e',
        background: '#222',
        color: '#e5e5e5',
      }}
    >
      <Icon size={size} />
    </span>
  );
}

const citeBadge: CSSProperties = {
  margin: '0 2px',
  display: 'inline-flex',
  height: 16,
  minWidth: 16,
  alignItems: 'center',
  justifyContent: 'center',
  border: 0,
  borderRadius: 4,
  background: '#2a1512',
  padding: '0 4px',
  verticalAlign: 'super',
  fontFamily: 'inherit',
  fontSize: 10,
  lineHeight: 1,
  fontWeight: 600,
  color: '#ff7a66',
  cursor: 'pointer',
};

const monoSmall: CSSProperties = {
  fontFamily: MONO,
  fontSize: 10.5,
  whiteSpace: 'nowrap',
  color: '#6f6f6f',
};

interface Citation {
  n: 1 | 2;
  file: string;
  place: string;
  quote: string;
}

const CITATIONS: Citation[] = [
  {
    n: 1,
    file: 'Árvores balanceadas (AVL e rubro-negra).pdf',
    place: 'p. 14',
    quote:
      '“Quando o fator de balanceamento do filho tem sinal oposto ao do nó desbalanceado, uma rotação simples não resolve: é preciso aplicar uma rotação dupla.”',
  },
  {
    n: 2,
    file: 'Aula 06 — Árvores.pptx',
    place: 'slide 9',
    quote: '“Caso LR: rotação à esquerda em B, depois rotação à direita em A.”',
  },
];

function Tutor() {
  const [open, setOpen] = useState<1 | 2 | null>(1);
  const toggle = (n: 1 | 2) => setOpen((current) => (current === n ? null : n));

  return (
    <section id="tutor" style={{ padding: sectionPad }}>
      <div
        style={{
          ...container,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,440px),1fr))',
          gap: 'clamp(40px,6vw,72px)',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Eyebrow>Tutor IA</Eyebrow>
          <h2 style={sectionHeading}>Respostas com base nas suas fontes. Não na internet.</h2>
          <p
            style={{
              margin: 0,
              maxWidth: 520,
              fontSize: 16,
              lineHeight: 1.6,
              color: '#929292',
              textWrap: 'pretty',
            }}
          >
            IAs genéricas respondem sem olhar seus materiais e inventam referências. Aqui, cada
            resposta aponta a página, o slide ou a URL de onde veio — e, se o assunto não estiver
            nas fontes, o tutor avisa.
          </p>
          <div
            style={{
              marginTop: 8,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))',
              gap: 10,
              maxWidth: 540,
            }}
          >
            {[
              {
                icon: MessageSquare,
                title: 'Chat',
                text: 'Respostas diretas, sempre com as fontes citadas.',
              },
              {
                icon: GraduationCap,
                title: 'Modo professor',
                text: 'Explica passo a passo e termina com uma pergunta para você praticar.',
              },
            ].map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  padding: 16,
                  borderRadius: 14,
                  border: '1px solid #2c2c2c',
                  background: '#151515',
                }}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  <Icon size={16} color="#e53925" />
                  {title}
                </span>
                <span style={{ fontSize: 13, lineHeight: 1.45, color: '#8a8a8a' }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRadius: 18,
            border: '1px solid #232323',
            background: '#111111',
            boxShadow: '0 30px 80px rgba(0,0,0,.5)',
          }}
        >
          <div
            style={{
              height: 50,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '0 16px',
              borderBottom: '1px solid #1c1c1c',
            }}
          >
            <span
              style={{
                display: 'flex',
                minWidth: 0,
                alignItems: 'center',
                gap: 8,
                fontSize: 13.5,
                fontWeight: 500,
              }}
            >
              <MessageSquare size={15} color="#e53925" style={{ flexShrink: 0 }} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Balanceamento AVL
              </span>
              <ChevronDown size={14} color="#8a8a8a" style={{ flexShrink: 0 }} />
            </span>
            <span
              style={{
                borderRadius: 6,
                border: '1px solid rgba(229,57,37,.25)',
                background: 'rgba(229,57,37,.1)',
                padding: '3px 7px',
                fontFamily: MONO,
                fontSize: 10,
                letterSpacing: '0.06em',
                color: '#ff7a66',
                textTransform: 'uppercase',
              }}
            >
              Chat
            </span>
            <span style={{ flex: 1 }} />
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                height: 28,
                padding: '0 10px',
                borderRadius: 8,
                border: '1px solid #303030',
                background: '#1c1c1c',
                fontSize: 12,
                fontWeight: 500,
                color: '#f5f5f5',
                whiteSpace: 'nowrap',
              }}
            >
              <SquarePen size={14} />
              Nova conversa
            </span>
          </div>

          <div
            style={{ padding: '24px 20px 12px', display: 'flex', flexDirection: 'column', gap: 22 }}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <p
                style={{
                  margin: 0,
                  maxWidth: '80%',
                  borderRadius: '14px 14px 4px 14px',
                  border: '1px solid #2c2c2c',
                  background: '#202020',
                  padding: '10px 14px',
                  fontSize: 14,
                  lineHeight: 1.5,
                }}
              >
                Quando uma árvore AVL precisa de rotação dupla?
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <span
                aria-label="Tutor"
                style={{
                  display: 'flex',
                  width: 30,
                  height: 30,
                  flexShrink: 0,
                  marginTop: -2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  border: '1px solid rgba(229,57,37,.4)',
                  background: '#151515',
                }}
              >
                <Logo size={16} />
              </span>
              <div
                style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    fontSize: 14,
                    lineHeight: 1.625,
                    color: '#e5e5e5',
                  }}
                >
                  <p style={{ margin: 0 }}>
                    A rotação dupla é necessária quando o desbalanceamento acontece na{' '}
                    <strong style={{ color: '#f5f5f5' }}>subárvore interna</strong> do filho
                    <CiteButton n={1} onClick={toggle} />.
                  </p>
                  <p style={{ margin: 0 }}>
                    No caso <strong style={{ color: '#f5f5f5' }}>esquerda-direita</strong>,
                    aplica-se primeiro uma rotação à esquerda no filho e, em seguida, uma rotação à
                    direita no nó desbalanceado
                    <CiteButton n={2} onClick={toggle} />.
                  </p>
                </div>
                <div style={{ overflow: 'hidden', borderRadius: 12, border: '1px solid #242424' }}>
                  {CITATIONS.map((cite, index) => {
                    const isOpen = open === cite.n;
                    return (
                      <div
                        key={cite.n}
                        style={{
                          borderBottom: index === 0 ? '1px solid #1f1f1f' : undefined,
                          background: isOpen ? '#161616' : 'transparent',
                        }}
                      >
                        <button
                          type="button"
                          className="lp-cite-row"
                          aria-expanded={isOpen}
                          onClick={() => toggle(cite.n)}
                          style={{
                            display: 'flex',
                            width: '100%',
                            alignItems: 'center',
                            gap: 9,
                            padding: '8px 11px',
                            border: 0,
                            background: 'transparent',
                            textAlign: 'left',
                            fontFamily: 'inherit',
                            color: '#f5f5f5',
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              minWidth: 18,
                              fontFamily: MONO,
                              fontSize: 10.5,
                              fontWeight: 600,
                              color: '#ff7a66',
                            }}
                          >
                            [{cite.n}]
                          </span>
                          <FileText size={13} color="#8a8a8a" style={{ flexShrink: 0 }} />
                          <span
                            style={{
                              minWidth: 0,
                              flex: 1,
                              fontSize: 12.5,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {cite.file}
                          </span>
                          <span style={monoSmall}>{cite.place}</span>
                        </button>
                        {isOpen && (
                          <blockquote
                            style={{
                              margin: '0 12px 11px 39px',
                              borderLeft: '2px solid rgba(229,57,37,.5)',
                              padding: '2px 0 2px 12px',
                              fontSize: 12.5,
                              lineHeight: 1.55,
                              color: '#a1a1a1',
                            }}
                          >
                            {cite.quote}
                          </blockquote>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ marginRight: 4, fontSize: 11.5, color: '#777' }}>
                    2 fontes citadas
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      width: 28,
                      height: 28,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 7,
                      color: '#7c7c7c',
                    }}
                  >
                    <Copy size={13} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ padding: '8px 16px 16px' }}>
            <div
              style={{
                borderRadius: 16,
                border: '1px solid #2e2e2e',
                background: '#181818',
                padding: '10px 10px 8px 14px',
                boxShadow: '0 8px 28px rgba(0,0,0,.25)',
              }}
            >
              <p
                style={{
                  margin: 0,
                  minHeight: 42,
                  padding: '2px 0',
                  fontSize: 14,
                  lineHeight: 1.5,
                  color: '#6f6f6f',
                }}
              >
                Faça uma pergunta sobre seus materiais…
              </p>
              <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    height: 26,
                    alignItems: 'center',
                    gap: 5,
                    padding: '0 9px',
                    borderRadius: 999,
                    border: '1px solid #2c2c2c',
                    background: '#1e1e1e',
                    fontSize: 11.5,
                    whiteSpace: 'nowrap',
                    color: '#a1a1a1',
                  }}
                >
                  <FileText size={12} />3 de 4 fontes
                </span>
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    textAlign: 'right',
                    fontFamily: MONO,
                    fontSize: 10.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    color: '#666',
                  }}
                >
                  Enter envia · Shift+Enter quebra linha
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    width: 32,
                    height: 32,
                    flexShrink: 0,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 10,
                    background: '#242424',
                    color: '#555',
                  }}
                >
                  <ArrowUp size={17} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CiteButton({ n, onClick }: { n: 1 | 2; onClick: (n: 1 | 2) => void }) {
  return (
    <button
      type="button"
      className="lp-cite-badge"
      aria-label={`Ver fonte ${n}`}
      onClick={() => onClick(n)}
      style={citeBadge}
    >
      {n}
    </button>
  );
}

function FeatureCard({
  icon,
  title,
  text,
  children,
  panel = true,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children: ReactNode;
  panel?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        borderRadius: 16,
        border: '1px solid #282828',
        background: '#171717',
        padding: 20,
      }}
    >
      <IconTile icon={icon} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, letterSpacing: '-0.015em' }}>
          {title}
        </h3>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: '#929292' }}>{text}</p>
      </div>
      <div
        style={{
          marginTop: 'auto',
          overflow: 'hidden',
          borderRadius: 12,
          border: '1px solid #262626',
          background: '#151515',
          ...(panel
            ? null
            : { padding: '6px 12px', display: 'flex', flexDirection: 'column', gap: 2 }),
        }}
      >
        {children}
      </div>
    </div>
  );
}

const rowBase: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 12px',
};
const rowDivider = '1px solid #232323';

function Resources() {
  const guides = [
    ['Conceitos-chave — Árvores AVL', '3 seções'],
    ['Guia de estudos — Direito Constitucional', '5 seções'],
    ['Resumo geral — Biologia Celular', '4 seções'],
  ];
  const decks = [
    { name: 'Direito Constitucional', due: '8', progress: 60 },
    { name: 'Estruturas de Dados', due: null, progress: 100 },
    { name: 'Biologia Celular', due: '10', progress: 0 },
  ];
  const quizzes = [
    { name: 'Árvores binárias', meta: '10 questões · Médio', score: '80%', color: '#bdbdbd' },
    {
      name: 'Princípios fundamentais',
      meta: '15 questões · Difícil',
      score: '60%',
      color: '#ff7a66',
    },
    { name: 'Organelas celulares', meta: '5 questões · Fácil', score: '—', color: '#6f6f6f' },
  ];
  const topics = [
    { name: 'Controle de constitucionalidade', value: 44, hot: true },
    { name: 'Árvores AVL', value: 50, hot: true },
    { name: 'Grafos', value: 83, hot: false },
  ];

  return (
    <section id="recursos" style={{ padding: sectionPad }}>
      <div style={{ ...container, display: 'flex', flexDirection: 'column', gap: 40 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '20px 48px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 620 }}>
            <Eyebrow>Ferramentas de aprendizagem</Eyebrow>
            <h2 style={sectionHeading}>Do material bruto à revisão final.</h2>
          </div>
          <p
            style={{
              margin: 0,
              maxWidth: 400,
              fontSize: 15,
              lineHeight: 1.6,
              color: '#929292',
              textWrap: 'pretty',
            }}
          >
            Tudo é gerado a partir das fontes do caderno e validado antes de chegar até você.
          </p>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,260px),1fr))',
            gap: 12,
          }}
        >
          <FeatureCard
            icon={Sparkles}
            title="Resumos e guias"
            text="Resumo geral ou por tópico, guia de estudos, termos-chave e revisão final."
          >
            {guides.map(([name, sections], index) => (
              <div
                key={name}
                style={{
                  ...rowBase,
                  justifyContent: 'space-between',
                  borderTop: index ? rowDivider : undefined,
                }}
              >
                <span
                  style={{
                    minWidth: 0,
                    fontSize: 12.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {name}
                </span>
                <span style={monoSmall}>{sections}</span>
              </div>
            ))}
          </FeatureCard>

          <FeatureCard
            icon={Layers}
            title="Flashcards"
            text="Frente e verso com dificuldade. Revise primeiro o que está pendente."
          >
            {decks.map((deck, index) => (
              <div
                key={deck.name}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: '10px 12px',
                  borderTop: index ? rowDivider : undefined,
                }}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: 12.5 }}>{deck.name}</span>
                  {deck.due ? (
                    <span
                      style={{
                        borderRadius: 6,
                        padding: '2px 6px',
                        fontFamily: MONO,
                        fontSize: 10.5,
                        lineHeight: 1,
                        background: 'rgba(229,57,37,.14)',
                        color: '#ff7a66',
                      }}
                    >
                      {deck.due}
                    </span>
                  ) : (
                    <span style={{ fontFamily: MONO, fontSize: 10.5, color: '#4ade80' }}>
                      em dia
                    </span>
                  )}
                </span>
                <Bar value={deck.progress} color="#bdbdbd" />
              </div>
            ))}
          </FeatureCard>

          <FeatureCard
            icon={ClipboardCheck}
            title="Simulados"
            text="Múltipla escolha com correção no servidor e gabarito só depois do envio."
          >
            {quizzes.map((quiz, index) => (
              <div
                key={quiz.name}
                style={{ ...rowBase, borderTop: index ? rowDivider : undefined }}
              >
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 12.5 }}>{quiz.name}</span>
                  <span style={{ display: 'block', fontSize: 11, color: '#8a8a8a' }}>
                    {quiz.meta}
                  </span>
                </span>
                <span style={{ fontFamily: MONO, fontSize: 11, color: quiz.color }}>
                  {quiz.score}
                </span>
              </div>
            ))}
          </FeatureCard>

          <FeatureCard
            icon={ChartColumn}
            title="Desempenho"
            text="Taxa de acerto e assuntos com mais erros, calculados das suas tentativas."
            panel={false}
          >
            {topics.map((topic) => (
              <div
                key={topic.name}
                style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '7px 0' }}
              >
                <span
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 12.5,
                  }}
                >
                  <span>{topic.name}</span>
                  <span
                    style={{
                      fontFamily: MONO,
                      fontSize: 11,
                      color: topic.hot ? '#ff7a66' : '#bdbdbd',
                    }}
                  >
                    {topic.value}%
                  </span>
                </span>
                <Bar value={topic.value} color={topic.hot ? '#e53925' : '#bdbdbd'} />
              </div>
            ))}
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}

function StatusPill({
  icon: Icon,
  label,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  tone: 'idle' | 'busy' | 'done';
}) {
  const tones = {
    idle: { border: '#303030', background: '#202020', color: '#bdbdbd' },
    busy: { border: 'rgba(251,191,36,.22)', background: 'rgba(251,191,36,.08)', color: '#fbbf24' },
    done: { border: 'rgba(74,222,128,.22)', background: 'rgba(74,222,128,.08)', color: '#4ade80' },
  }[tone];
  return (
    <span
      style={{
        display: 'inline-flex',
        height: 24,
        alignItems: 'center',
        gap: 6,
        padding: '0 9px',
        borderRadius: 999,
        border: `1px solid ${tones.border}`,
        background: tones.background,
        fontSize: 12,
        whiteSpace: 'nowrap',
        color: tones.color,
      }}
    >
      <Icon size={12} />
      {label}
    </span>
  );
}

function Step({
  number,
  title,
  text,
  children,
  gap = 6,
}: {
  number: string;
  title: string;
  text: string;
  children: ReactNode;
  gap?: number;
}) {
  return (
    <li
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        borderRadius: 16,
        border: '1px solid #262626',
        background: '#151515',
        padding: 24,
      }}
    >
      <span style={{ fontFamily: MONO, fontSize: 12, color: '#ff7a66' }}>{number}</span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, letterSpacing: '-0.015em' }}>
          {title}
        </h3>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: '#929292' }}>{text}</p>
      </div>
      <div
        style={{
          marginTop: 'auto',
          paddingTop: 10,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap,
        }}
      >
        {children}
      </div>
    </li>
  );
}

const COVER_TILES = [
  { code: 'ED', border: '#40271F', background: '#2B1A16', color: '#F08A6E' },
  { code: 'DC', border: '#213247', background: '#162130', color: '#7FAEEA' },
  { code: 'BC', border: '#1F3829', background: '#15261C', color: '#6FCF97' },
  { code: 'IE', border: '#3D311C', background: '#2A2214', color: '#E9B55F' },
];

function HowItWorks() {
  const tools: [LucideIcon, string][] = [
    [MessageSquare, 'Tutor'],
    [Sparkles, 'Resumos'],
    [Layers, 'Flashcards'],
    [ClipboardCheck, 'Simulados'],
  ];
  return (
    <section id="como-funciona" style={{ padding: sectionPad }}>
      <div style={{ ...container, display: 'flex', flexDirection: 'column', gap: 40 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 620 }}>
          <Eyebrow>Comece por aqui</Eyebrow>
          <h2 style={sectionHeading}>Três passos até estudar com a IA.</h2>
        </div>
        <ol
          style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,300px),1fr))',
            gap: 12,
          }}
        >
          <Step
            number="01"
            title="Crie um caderno"
            text="Um por disciplina ou assunto — cada um com sua própria capa e fontes."
            gap={8}
          >
            {COVER_TILES.map((tile) => (
              <span
                key={tile.code}
                style={{
                  display: 'inline-flex',
                  width: 40,
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 11,
                  border: `1px solid ${tile.border}`,
                  background: tile.background,
                  fontFamily: MONO,
                  fontSize: 12.5,
                  fontWeight: 500,
                  letterSpacing: '0.02em',
                  color: tile.color,
                }}
              >
                {tile.code}
              </span>
            ))}
          </Step>
          <Step
            number="02"
            title="Adicione fontes"
            text="Arquivos ou páginas da web. O texto é extraído com página e slide de origem."
          >
            <StatusPill icon={Clock} label="Na fila" tone="idle" />
            <Connector />
            <StatusPill icon={Loader} label="Processando" tone="busy" />
            <Connector />
            <StatusPill icon={CircleCheck} label="Pronta" tone="done" />
          </Step>
          <Step
            number="03"
            title="Estude com a IA"
            text="Pergunte ao tutor, gere resumos, revise flashcards e faça simulados."
          >
            {tools.map(([Icon, label]) => (
              <span
                key={label}
                style={{
                  display: 'inline-flex',
                  height: 30,
                  alignItems: 'center',
                  gap: 6,
                  padding: '0 11px',
                  borderRadius: 999,
                  border: '1px solid #2a2a2a',
                  background: '#1a1a1a',
                  fontSize: 12.5,
                  whiteSpace: 'nowrap',
                  color: '#bdbdbd',
                }}
              >
                <Icon size={13} color="#e53925" />
                {label}
              </span>
            ))}
          </Step>
        </ol>
      </div>
    </section>
  );
}

function Connector() {
  return <span style={{ width: 10, height: 1, background: '#3a3a3a' }} aria-hidden />;
}

function Audience() {
  const people = [
    ['Universitários', 'Um caderno por disciplina, com as aulas e apostilas do semestre.'],
    ['Concurseiros', 'Leis e editais viram simulados com gabarito liberado após o envio.'],
    ['Autodidatas', 'Reúna artigos e páginas da web e aprenda no seu ritmo.'],
    ['Professores', 'Prepare guias e questões a partir do seu próprio material.'],
  ];
  const promises: { icon: LucideIcon; title: string; text: string }[] = [
    {
      icon: ShieldCheck,
      title: 'Nenhuma citação inventada',
      text: 'As respostas do modelo são validadas e cada citação aponta para um trecho real das suas fontes.',
    },
    {
      icon: Lock,
      title: 'Seus materiais, só seus',
      text: 'Isolamento total entre usuários e arquivos em armazenamento privado.',
    },
    {
      icon: ChartColumn,
      title: 'Métricas reais',
      text: 'Taxa de acerto e pontos fracos vêm das suas tentativas — nunca de estimativas.',
    },
  ];
  return (
    <section id="para-quem" style={{ padding: sectionPad }}>
      <div
        style={{
          ...container,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))',
          gap: 'clamp(40px,6vw,72px)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Eyebrow>Para quem</Eyebrow>
          <h2 style={sectionHeading}>Para quem acumula PDFs, slides e links.</h2>
          <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column' }}>
            {people.map(([who, what], index) => (
              <div
                key={who}
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 16,
                  padding: '16px 0',
                  borderTop: '1px solid #232323',
                  borderBottom: index === people.length - 1 ? '1px solid #232323' : undefined,
                }}
              >
                <span style={{ width: 150, flexShrink: 0, fontSize: 15, fontWeight: 500 }}>
                  {who}
                </span>
                <span style={{ fontSize: 14, lineHeight: 1.5, color: '#929292' }}>{what}</span>
              </div>
            ))}
          </div>
        </div>
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'flex-end' }}
        >
          {promises.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              style={{
                display: 'flex',
                gap: 14,
                padding: 20,
                borderRadius: 16,
                border: '1px solid #282828',
                background: '#171717',
              }}
            >
              <span
                style={{
                  display: 'flex',
                  width: 34,
                  height: 34,
                  flexShrink: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 10,
                  border: '1px solid rgba(229,57,37,.25)',
                  background: '#2a1512',
                  color: '#ff7a66',
                }}
              >
                <Icon size={16} />
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: '#929292' }}>
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section style={{ padding: sectionPad }}>
      <div style={container}>
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 22,
            border: '1px solid #282828',
            background: '#111111',
          }}
        >
          <div
            aria-hidden
            className="lp-ember"
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
          />
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(90deg,rgba(11,11,11,.88) 0%,rgba(11,11,11,.55) 55%,rgba(11,11,11,.2) 100%)',
            }}
          />
          <div
            style={{
              position: 'relative',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '24px 40px',
              padding: 'clamp(36px,6vw,72px) clamp(36px,6vw,72px) 0',
            }}
          >
            <div
              style={{
                flex: '1 1 360px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 20,
                paddingBottom: 'clamp(36px,6vw,72px)',
              }}
            >
              <Logo size={44} />
              <h2
                style={{
                  margin: 0,
                  maxWidth: 620,
                  fontSize: 'clamp(30px,4.6vw,52px)',
                  lineHeight: 1.04,
                  fontWeight: 600,
                  letterSpacing: '-0.04em',
                  textWrap: 'balance',
                }}
              >
                Seus materiais já têm as respostas.
              </h2>
              <p
                style={{
                  margin: 0,
                  maxWidth: 480,
                  fontSize: 16,
                  lineHeight: 1.55,
                  color: '#d4d4d4',
                }}
              >
                Crie um caderno, adicione a primeira fonte e faça sua primeira pergunta ao tutor.
              </p>
              <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link
                  to={ROUTES.signup}
                  className="lp-primary"
                  style={{ ...primaryButton, height: 46, padding: '0 20px' }}
                >
                  Criar conta grátis
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to={ROUTES.login}
                  className="lp-secondary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    height: 46,
                    padding: '0 20px',
                    borderRadius: 12,
                    border: '1px solid #303030',
                    background: 'rgba(28,28,28,.8)',
                    fontSize: 14.5,
                    fontWeight: 500,
                    color: '#f5f5f5',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Entrar
                </Link>
              </div>
            </div>
            <div
              style={{
                position: 'relative',
                flex: '0 0 auto',
                width: 'clamp(260px,36vw,440px)',
                margin: '0 auto -4%',
              }}
            >
              <div
                aria-hidden
                style={{
                  position: 'absolute',
                  left: '12%',
                  right: '12%',
                  top: '14%',
                  bottom: 0,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle,rgba(229,57,37,.38),rgba(229,57,37,0) 68%)',
                  filter: 'blur(26px)',
                  pointerEvents: 'none',
                }}
              />
              <img
                src="/assets/mascote.webp"
                width={1000}
                height={943}
                alt=""
                loading="lazy"
                style={{
                  position: 'relative',
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  aspectRatio: '1000 / 943',
                  filter: 'drop-shadow(0 20px 40px rgba(0,0,0,.5))',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer
      style={{
        marginTop: 'clamp(72px,10vw,120px)',
        borderTop: '1px solid #1f1f1f',
      }}
    >
      <div
        style={{
          ...container,
          padding: '32px 24px 40px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Brand logo={24} text={13.5} />
          <span style={{ fontSize: 13, color: '#8a8a8a' }}>
            Transforme seus materiais em conhecimento.
          </span>
        </div>
        <div
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, fontSize: 13 }}
        >
          <a href={GITHUB_URL} className="lp-footer-link" rel="noopener noreferrer">
            GitHub
          </a>
          <Link to={ROUTES.login} className="lp-footer-link">
            Entrar
          </Link>
          <Link to={ROUTES.signup} className="lp-footer-link">
            Criar conta
          </Link>
          <span
            style={{ fontFamily: MONO, fontSize: 11, letterSpacing: '0.04em', color: '#6f6f6f' }}
          >
            © {new Date().getFullYear()} DOCSENSE AI
          </span>
        </div>
      </div>
    </footer>
  );
}

export function LandingPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'DOCSENSE AI — Transforme seus materiais em conhecimento';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="landing">
      <Nav />
      <main>
        <Hero />
        <Tutor />
        <Resources />
        <HowItWorks />
        <Audience />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
