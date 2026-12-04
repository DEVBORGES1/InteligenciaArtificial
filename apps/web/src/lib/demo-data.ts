/**
 * DEMONSTRATION DATA — fictitious content used only when "Modo demonstração"
 * is turned on in Settings. The UI marks every section fed by this file with a
 * "Demo" badge and a global banner. Never use it as a fallback for real data.
 */
import type { SourceDto } from '@/services/sources';
import type { MaterialSummaryDto } from '@/services/study';
import type { ActivityItem } from '@/types/domain';
import type { WorkspaceRecords } from './workspace';

function ago({ days = 0, hours = 0 }: { days?: number; hours?: number }): string {
  return new Date(Date.now() - (days * 24 + hours) * 60 * 60 * 1000).toISOString();
}

const NB = {
  ed: { id: 'demo-nb-1', title: 'Estruturas de Dados' },
  dc: { id: 'demo-nb-2', title: 'Direito Constitucional' },
  bc: { id: 'demo-nb-3', title: 'Biologia Celular' },
  ie: { id: 'demo-nb-4', title: 'Introdução à Economia' },
};

function activity(
  id: string,
  kind: ActivityItem['kind'],
  title: string,
  notebook: { id: string; title: string },
  occurredAt: string,
  result: string | null = null,
): ActivityItem {
  // Demo items are not navigable: their targets do not exist in the database.
  return {
    id,
    kind,
    title,
    notebookId: notebook.id,
    notebookTitle: notebook.title,
    occurredAt,
    target: null,
    result,
  };
}

export function createDemoRecords(): WorkspaceRecords {
  return {
    aggregatesLoaded: true,
    notebooks: [
      {
        ...NB.ed,
        description: 'Listas, pilhas, filas, árvores e grafos — material da disciplina.',
        sourceCount: 4,
        sourceTypes: ['pdf', 'pptx', 'md', 'url'],
        cover: { type: 'preset', preset: 'malha', positionX: 50, positionY: 50 },
        createdAt: ago({ days: 20 }),
        updatedAt: ago({ hours: 3 }),
      },
      {
        ...NB.dc,
        description:
          'Preparação para concurso: princípios fundamentais e controle de constitucionalidade.',
        sourceCount: 3,
        sourceTypes: ['pdf', 'url'],
        cover: { type: 'preset', preset: 'brasa', positionX: 50, positionY: 70 },
        createdAt: ago({ days: 15 }),
        updatedAt: ago({ days: 1 }),
      },
      {
        ...NB.bc,
        description: 'Organelas, membrana plasmática e divisão celular.',
        sourceCount: 2,
        sourceTypes: ['docx', 'txt'],
        cover: { type: 'preset', preset: 'floresta', positionX: 50, positionY: 40 },
        createdAt: ago({ days: 12 }),
        updatedAt: ago({ days: 4 }),
      },
      {
        ...NB.ie,
        description: null,
        sourceCount: 1,
        sourceTypes: ['url'],
        cover: null,
        createdAt: ago({ days: 9 }),
        updatedAt: ago({ days: 9 }),
      },
    ],
    activities: [
      activity(
        'demo-act-1',
        'quiz_completed',
        'Simulado concluído: Árvores binárias',
        NB.ed,
        ago({ hours: 3 }),
        '8/10 · 80%',
      ),
      activity(
        'demo-act-2',
        'chat',
        'Conversa com o tutor: balanceamento AVL',
        NB.ed,
        ago({ hours: 5 }),
      ),
      activity(
        'demo-act-3',
        'flashcards_generated',
        '20 flashcards gerados',
        NB.dc,
        ago({ days: 1 }),
      ),
      activity(
        'demo-act-4',
        'summary_generated',
        'Material gerado: Resumo geral',
        NB.bc,
        ago({ days: 4 }),
      ),
      activity(
        'demo-act-5',
        'source_added',
        'PDF adicionado: Constituição Federal (Títulos I e II)',
        NB.dc,
        ago({ days: 6 }),
      ),
      activity(
        'demo-act-6',
        'notebook_created',
        'Caderno criado: Introdução à Economia',
        NB.ie,
        ago({ days: 9 }),
      ),
    ],
    flashcardDecks: [
      {
        notebookId: NB.dc.id,
        notebookTitle: NB.dc.title,
        cardCount: 20,
        reviewedCount: 12,
        dueCount: 8,
        lastReviewedAt: ago({ days: 1 }),
      },
      {
        notebookId: NB.ed.id,
        notebookTitle: NB.ed.title,
        cardCount: 15,
        reviewedCount: 15,
        dueCount: 0,
        lastReviewedAt: ago({ hours: 6 }),
      },
      {
        notebookId: NB.bc.id,
        notebookTitle: NB.bc.title,
        cardCount: 10,
        reviewedCount: 0,
        dueCount: 10,
        lastReviewedAt: null,
      },
    ],
    quizzes: [
      {
        id: 'demo-qz-1',
        title: 'Árvores binárias',
        notebookId: NB.ed.id,
        notebookTitle: NB.ed.title,
        questionCount: 10,
        difficulty: 'medium',
        attemptCount: 2,
        bestScore: 0.8,
        createdAt: ago({ hours: 4 }),
      },
      {
        id: 'demo-qz-2',
        title: 'Princípios fundamentais',
        notebookId: NB.dc.id,
        notebookTitle: NB.dc.title,
        questionCount: 15,
        difficulty: 'hard',
        attemptCount: 1,
        bestScore: 0.6,
        createdAt: ago({ days: 2 }),
      },
      {
        id: 'demo-qz-3',
        title: 'Organelas celulares',
        notebookId: NB.bc.id,
        notebookTitle: NB.bc.title,
        questionCount: 5,
        difficulty: 'easy',
        attemptCount: 0,
        bestScore: null,
        createdAt: ago({ days: 4 }),
      },
    ],
    evolution: [
      {
        attemptId: 'demo-a1',
        quizId: 'demo-qz-1',
        quizTitle: 'Árvores binárias',
        score: 11,
        totalQuestions: 20,
        percentage: 55,
        submittedAt: ago({ days: 14 }),
      },
      {
        attemptId: 'demo-a2',
        quizId: 'demo-qz-2',
        quizTitle: 'Princípios fundamentais',
        score: 13,
        totalQuestions: 20,
        percentage: 65,
        submittedAt: ago({ days: 10 }),
      },
      {
        attemptId: 'demo-a3',
        quizId: 'demo-qz-2',
        quizTitle: 'Princípios fundamentais',
        score: 9,
        totalQuestions: 15,
        percentage: 60,
        submittedAt: ago({ days: 6 }),
      },
      {
        attemptId: 'demo-a4',
        quizId: 'demo-qz-1',
        quizTitle: 'Árvores binárias',
        score: 8,
        totalQuestions: 10,
        percentage: 80,
        submittedAt: ago({ hours: 3 }),
      },
    ],
    topics: [
      {
        topic: 'Árvores AVL',
        notebookId: NB.ed.id,
        notebookTitle: NB.ed.title,
        answered: 8,
        correct: 4,
      },
      {
        topic: 'Grafos',
        notebookId: NB.ed.id,
        notebookTitle: NB.ed.title,
        answered: 6,
        correct: 5,
      },
      {
        topic: 'Pilhas e filas',
        notebookId: NB.ed.id,
        notebookTitle: NB.ed.title,
        answered: 6,
        correct: 6,
      },
      {
        topic: 'Controle de constitucionalidade',
        notebookId: NB.dc.id,
        notebookTitle: NB.dc.title,
        answered: 9,
        correct: 4,
      },
      {
        topic: 'Direitos fundamentais',
        notebookId: NB.dc.id,
        notebookTitle: NB.dc.title,
        answered: 6,
        correct: 5,
      },
    ],
    notebookPerformance: [
      { notebookId: NB.ed.id, notebookTitle: NB.ed.title, answered: 20, correct: 15, attempts: 2 },
      { notebookId: NB.dc.id, notebookTitle: NB.dc.title, answered: 15, correct: 9, attempts: 1 },
    ],
    recent: { conversation: null, material: null },
  };
}

/** Fictitious sources of the demo notebooks (library "Todas as fontes"). */
export function createDemoSources(): SourceDto[] {
  const source = (
    id: string,
    notebookId: string,
    title: string,
    type: SourceDto['type'],
    status: SourceDto['status'],
    createdAt: string,
    errorMessage: string | null = null,
  ): SourceDto => ({
    id,
    notebookId,
    title,
    type,
    status,
    originalUrl: type === 'url' ? 'https://exemplo.com' : null,
    mimeType: null,
    sizeBytes: null,
    pageCount: null,
    chunkCount: status === 'ready' ? 18 : 0,
    embeddedCount: status === 'ready' ? 18 : 0,
    errorMessage,
    processedAt: status === 'ready' ? createdAt : null,
    createdAt,
    updatedAt: createdAt,
  });
  return [
    source(
      'demo-src-1',
      NB.ed.id,
      'Árvores balanceadas (AVL e rubro-negra).pdf',
      'pdf',
      'ready',
      ago({ hours: 3 }),
    ),
    source(
      'demo-src-2',
      NB.ed.id,
      'Aula 07 — Grafos.pptx',
      'pptx',
      'processing',
      ago({ hours: 2 }),
    ),
    source(
      'demo-src-3',
      NB.ed.id,
      'Anotações de pilhas e filas.md',
      'md',
      'ready',
      ago({ days: 2 }),
    ),
    source(
      'demo-src-4',
      NB.ed.id,
      'Visualização de algoritmos',
      'url',
      'failed',
      ago({ days: 3 }),
      'A página não respondeu a tempo.',
    ),
    source(
      'demo-src-5',
      NB.dc.id,
      'Constituição Federal (Títulos I e II).pdf',
      'pdf',
      'ready',
      ago({ days: 6 }),
    ),
    source(
      'demo-src-6',
      NB.dc.id,
      'Controle de constitucionalidade — STF',
      'url',
      'ready',
      ago({ days: 5 }),
    ),
    source('demo-src-7', NB.dc.id, 'Resumo de princípios.pdf', 'pdf', 'pending', ago({ hours: 1 })),
    source('demo-src-8', NB.bc.id, 'Organelas celulares.docx', 'docx', 'ready', ago({ days: 4 })),
    source('demo-src-9', NB.bc.id, 'Ciclo celular.txt', 'txt', 'ready', ago({ days: 4 })),
    source('demo-src-10', NB.ie.id, 'Oferta e demanda', 'url', 'ready', ago({ days: 9 })),
  ];
}

/** Fictitious generated materials of the demo notebooks. */
export function createDemoMaterials(): MaterialSummaryDto[] {
  const material = (
    id: string,
    notebookId: string,
    type: MaterialSummaryDto['type'],
    title: string,
    createdAt: string,
    sectionCount: number,
  ): MaterialSummaryDto => ({
    id,
    notebookId,
    type,
    title,
    sourceIds: [],
    createdAt,
    sectionCount,
  });
  return [
    material(
      'demo-mat-1',
      NB.ed.id,
      'key_concepts',
      'Conceitos-chave — Árvores AVL',
      ago({ hours: 6 }),
      3,
    ),
    material(
      'demo-mat-2',
      NB.dc.id,
      'study_guide',
      'Guia de estudos — Direito Constitucional',
      ago({ days: 1 }),
      5,
    ),
    material(
      'demo-mat-3',
      NB.bc.id,
      'summary',
      'Resumo geral — Biologia Celular',
      ago({ days: 4 }),
      4,
    ),
    material(
      'demo-mat-4',
      NB.dc.id,
      'glossary',
      'Glossário — Controle de constitucionalidade',
      ago({ days: 5 }),
      2,
    ),
  ];
}
