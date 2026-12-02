import { describe, expect, it } from 'vitest';
import { createDemoRecords } from './demo-data';
import { formatPercent, plural } from './format';
import {
  buildWorkspace,
  computeStats,
  EMPTY_RECORDS,
  filterNotebooks,
  recordsFromNotebooks,
  topicsNeedingReview,
} from './workspace';

describe('computeStats', () => {
  it('reports zeros and no accuracy for an empty workspace', () => {
    expect(computeStats(EMPTY_RECORDS)).toEqual({
      notebooks: 0,
      sources: 0,
      flashcards: 0,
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
      { topic: 'A', notebookTitle: 'N', answered: 10, correct: 9 },
      { topic: 'B', notebookTitle: 'N', answered: 4, correct: 1 },
      { topic: 'C', notebookTitle: 'N', answered: 0, correct: 0 },
      { topic: 'D', notebookTitle: 'N', answered: 2, correct: 1 },
    ]);
    expect(topics.map((t) => t.topic)).toEqual(['B', 'D', 'A']);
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
