import { describe, expect, it } from 'vitest';
import { createDemoRecords } from './demo-data';
import { formatPercent, plural } from './format';
import { groupOf } from './activity';
import { isNew } from './format';
import { usageLabel } from './source-usage';
import {
  buildWorkspace,
  computeStats,
  EMPTY_RECORDS,
  filterNotebooks,
  recordsFromNotebooks,
  topicsNeedingReview,
  weakTopics,
} from './workspace';

describe('computeStats', () => {
  it('reports zeros and no accuracy for an empty workspace', () => {
    expect(computeStats(EMPTY_RECORDS)).toEqual({
      notebooks: 0,
      sources: 0,
      flashcards: 0,
      dueFlashcards: 0,
      quizzesTaken: 0,
      questionsAnswered: 0,
      accuracy: null,
    });
  });

  it('derives every indicator from the records themselves', () => {
    const records = createDemoRecords();
    const stats = computeStats(records);

    expect(stats.notebooks).toBe(records.notebooks.length);
    expect(stats.sources).toBe(records.notebooks.reduce((sum, n) => sum + n.sourceCount, 0));
    expect(stats.flashcards).toBe(45);
    expect(stats.quizzesTaken).toBe(3);
    expect(stats.questionsAnswered).toBe(35);
    expect(stats.accuracy).toBeCloseTo(24 / 35);
  });

  it('flags demo workspaces', () => {
    expect(buildWorkspace(createDemoRecords(), true).isDemo).toBe(true);
    expect(buildWorkspace(EMPTY_RECORDS, false).isDemo).toBe(false);
  });
});

describe('topicsNeedingReview', () => {
  it('orders topics by lowest accuracy and skips unanswered ones', () => {
    const topics = topicsNeedingReview([
      { topic: 'A', notebookId: 'n', notebookTitle: 'N', answered: 10, correct: 9 },
      { topic: 'B', notebookId: 'n', notebookTitle: 'N', answered: 4, correct: 1 },
      { topic: 'C', notebookId: 'n', notebookTitle: 'N', answered: 0, correct: 0 },
      { topic: 'D', notebookId: 'n', notebookTitle: 'N', answered: 2, correct: 1 },
    ]);
    expect(topics.map((t) => t.topic)).toEqual(['B', 'D', 'A']);
  });

  it('keeps only topics below the 70% target as weak', () => {
    const weak = weakTopics([
      { topic: 'A', notebookId: 'n', notebookTitle: 'N', answered: 10, correct: 7 },
      { topic: 'B', notebookId: 'n', notebookTitle: 'N', answered: 10, correct: 6 },
    ]);
    expect(weak.map((t) => t.topic)).toEqual(['B']);
  });
});

describe('history and badges', () => {
  const now = new Date(2026, 11, 4, 15, 0);

  it('groups activities by calendar day', () => {
    expect(groupOf(new Date(2026, 11, 4, 0, 5).toISOString(), now)).toBe('Hoje');
    expect(groupOf(new Date(2026, 11, 3, 23, 0).toISOString(), now)).toBe('Ontem');
    expect(groupOf(new Date(2026, 10, 30, 10).toISOString(), now)).toBe('Esta semana');
    expect(groupOf(new Date(2026, 10, 1).toISOString(), now)).toBe('Anteriores');
  });

  it('marks items created in the last 24 hours as new', () => {
    const at = now.getTime();
    expect(isNew(new Date(at - 60_000).toISOString(), at)).toBe(true);
    expect(isNew(new Date(at - 25 * 3_600_000).toISOString(), at)).toBe(false);
  });

  it('describes which sources the tutor uses', () => {
    expect(usageLabel(0, 0)).toBe('Nenhuma fonte pronta ainda');
    expect(usageLabel(1, 1)).toBe('Usando a única fonte pronta');
    expect(usageLabel(3, 3)).toBe('Usando todas as 3 fontes prontas');
    expect(usageLabel(3, 2)).toBe('Usando 2 de 3 fontes');
  });
});

describe('filterNotebooks', () => {
  const notebooks = createDemoRecords().notebooks;

  it('matches title and description ignoring case and accents', () => {
    expect(filterNotebooks(notebooks, 'ECONOMIA').map((n) => n.title)).toEqual([
      'Introdução à Economia',
    ]);
    expect(filterNotebooks(notebooks, 'arvores').map((n) => n.title)).toEqual([
      'Estruturas de Dados',
    ]);
  });

  it('returns everything for a blank query', () => {
    expect(filterNotebooks(notebooks, '   ')).toHaveLength(notebooks.length);
  });
});

describe('format helpers', () => {
  it('formats percentages and missing values', () => {
    expect(formatPercent(0.5)).toBe('50%');
    expect(formatPercent(null)).toBe('—');
  });

  it('pluralizes in Portuguese', () => {
    expect(plural(1, 'fonte', 'fontes')).toBe('1 fonte');
    expect(plural(3, 'fonte', 'fontes')).toBe('3 fontes');
  });
});

describe('recordsFromNotebooks', () => {
  const dto = (id: string, createdAt: string, sourceTypes: string[] = []) => ({
    id,
    title: `Caderno ${id}`,
    description: null,
    sourceCount: sourceTypes.length,
    sourceTypes,
    cover: null,
    lastActivityAt: createdAt,
    createdAt,
    updatedAt: createdAt,
  });

  it('maps API notebooks and derives creation activities, newest first', () => {
    const records = recordsFromNotebooks([
      dto('a', '2026-12-01T10:00:00.000Z', ['pdf', 'unknown']),
      dto('b', '2026-12-02T10:00:00.000Z'),
    ]);

    expect(records.notebooks[0]).toMatchObject({ id: 'a', sourceTypes: ['pdf'], sourceCount: 2 });
    expect(records.activities.map((activity) => activity.notebookTitle)).toEqual([
      'Caderno b',
      'Caderno a',
    ]);
    expect(computeStats(records)).toMatchObject({ notebooks: 2, sources: 2, accuracy: null });
  });
});
