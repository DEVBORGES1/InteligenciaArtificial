/**
 * DEMONSTRATION DATA — fictitious content used only when "Modo demonstração"
 * is turned on in Settings. The UI marks every section fed by this file with a
 * "Demo" badge and a global banner. Never use it as a fallback for real data.
 */
import type { WorkspaceRecords } from './workspace';

function ago({ days = 0, hours = 0 }: { days?: number; hours?: number }): string {
  return new Date(Date.now() - (days * 24 + hours) * 60 * 60 * 1000).toISOString();
}

export function createDemoRecords(): WorkspaceRecords {
  return {
    notebooks: [
      {
        id: 'demo-nb-1',
        title: 'Estruturas de Dados',
        description: 'Listas, pilhas, filas, árvores e grafos — material da disciplina.',
        sourceCount: 4,
        sourceTypes: ['pdf', 'pptx', 'md'],
        updatedAt: ago({ hours: 3 }),
      },
      {
        id: 'demo-nb-2',
        title: 'Direito Constitucional',
        description:
          'Preparação para concurso: princípios fundamentais e controle de constitucionalidade.',
        sourceCount: 3,
        sourceTypes: ['pdf', 'url'],
        updatedAt: ago({ days: 1 }),
      },
      {
        id: 'demo-nb-3',
        title: 'Biologia Celular',
        description: 'Organelas, membrana plasmática e divisão celular.',
        sourceCount: 2,
        sourceTypes: ['docx', 'txt'],
        updatedAt: ago({ days: 4 }),
      },
      {
        id: 'demo-nb-4',
        title: 'Introdução à Economia',
        description: null,
        sourceCount: 1,
        sourceTypes: ['url'],
        updatedAt: ago({ days: 9 }),
      },
    ],
    activities: [
      {
        id: 'demo-act-1',
        kind: 'quiz_completed',
        title: 'Simulado: Árvores binárias',
        notebookTitle: 'Estruturas de Dados',
        occurredAt: ago({ hours: 3 }),
      },
      {
        id: 'demo-act-2',
        kind: 'chat',
        title: 'Conversa com o tutor sobre balanceamento AVL',
        notebookTitle: 'Estruturas de Dados',
        occurredAt: ago({ hours: 5 }),
      },
      {
        id: 'demo-act-3',
        kind: 'flashcards_generated',
        title: '20 flashcards gerados',
        notebookTitle: 'Direito Constitucional',
        occurredAt: ago({ days: 1 }),
      },
      {
        id: 'demo-act-4',
        kind: 'summary_generated',
        title: 'Resumo geral criado',
        notebookTitle: 'Biologia Celular',
        occurredAt: ago({ days: 4 }),
      },
      {
        id: 'demo-act-5',
        kind: 'source_added',
        title: 'PDF adicionado: Constituição Federal (Títulos I e II)',
        notebookTitle: 'Direito Constitucional',
        occurredAt: ago({ days: 6 }),
      },
      {
        id: 'demo-act-6',
        kind: 'notebook_created',
        title: 'Caderno criado',
        notebookTitle: 'Introdução à Economia',
        occurredAt: ago({ days: 9 }),
      },
    ],
    flashcardDecks: [
      {
        notebookId: 'demo-nb-2',
        notebookTitle: 'Direito Constitucional',
        cardCount: 20,
        reviewedCount: 12,
        lastReviewedAt: ago({ days: 1 }),
      },
      {
        notebookId: 'demo-nb-1',
        notebookTitle: 'Estruturas de Dados',
        cardCount: 15,
        reviewedCount: 15,
        lastReviewedAt: ago({ hours: 6 }),
      },
      {
        notebookId: 'demo-nb-3',
        notebookTitle: 'Biologia Celular',
        cardCount: 10,
        reviewedCount: 0,
        lastReviewedAt: null,
      },
    ],
    quizzes: [
      {
        id: 'demo-qz-1',
        title: 'Árvores binárias',
        notebookTitle: 'Estruturas de Dados',
        questionCount: 10,
        difficulty: 'medium',
        attemptCount: 2,
        bestScore: 0.8,
        createdAt: ago({ hours: 4 }),
      },
      {
        id: 'demo-qz-2',
        title: 'Princípios fundamentais',
        notebookTitle: 'Direito Constitucional',
        questionCount: 15,
        difficulty: 'hard',
        attemptCount: 1,
        bestScore: 0.6,
        createdAt: ago({ days: 2 }),
      },
      {
        id: 'demo-qz-3',
        title: 'Organelas celulares',
        notebookTitle: 'Biologia Celular',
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
        quizTitle: 'Simulado demonstrativo 1',
        percentage: 55,
        submittedAt: '2026-11-20T10:00:00.000Z',
      },
      {
        attemptId: 'demo-a2',
        quizTitle: 'Simulado demonstrativo 1',
        percentage: 65,
        submittedAt: '2026-11-24T10:00:00.000Z',
      },
      {
        attemptId: 'demo-a3',
        quizTitle: 'Simulado demonstrativo 2',
        percentage: 60,
        submittedAt: '2026-11-28T10:00:00.000Z',
      },
      {
        attemptId: 'demo-a4',
        quizTitle: 'Simulado demonstrativo 2',
        percentage: 80,
        submittedAt: '2026-12-01T10:00:00.000Z',
      },
    ],
    topics: [
      { topic: 'Árvores AVL', notebookTitle: 'Estruturas de Dados', answered: 8, correct: 4 },
      { topic: 'Grafos', notebookTitle: 'Estruturas de Dados', answered: 6, correct: 5 },
      { topic: 'Pilhas e filas', notebookTitle: 'Estruturas de Dados', answered: 6, correct: 6 },
      {
        topic: 'Controle de constitucionalidade',
        notebookTitle: 'Direito Constitucional',
        answered: 9,
        correct: 4,
      },
      {
        topic: 'Direitos fundamentais',
        notebookTitle: 'Direito Constitucional',
        answered: 6,
        correct: 5,
      },
    ],
  };
}
