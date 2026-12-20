import { describe, expect, it } from 'vitest';
import { buildBulkGradingExportRows } from '../BulkGradingPanel';

const challenges = [
  { id: 'c1', challengeNumber: 1, name: 'Challenge 1', weight: 1 },
  { id: 'c2', challengeNumber: 2, name: 'Challenge 2', weight: 1 },
];

describe('buildBulkGradingExportRows', () => {
  it('places per-challenge totals after Operational Testcase', () => {
    const rows = buildBulkGradingExportRows(
      [
        {
          studentName: 'Le Thi Tien',
          studentId: '2431200157',
          score: 98,
          plagiarismLabel: '—',
          error: null,
          payload: {
            labResult: {
              challenge_1: {
                scores: { total: 97, mmd: 97, class: 96, testcase: 100 },
                scoreApplicability: { mmd: true, class: true, testcase: true },
              },
              challenge_2: {
                scores: { total: 99, mmd: 97, class: 96, testcase: 100 },
                scoreApplicability: { mmd: true, class: true, testcase: true },
              },
            },
          },
        },
      ],
      challenges,
    );

    expect(Object.keys(rows[0])).toEqual([
      'Student',
      'ID',
      'Score',
      'MMD',
      'Declaration test',
      'Operational Testcase',
      'Challenge 1',
      'Challenge 2',
      'Plagiarism',
      'Error',
    ]);
    expect(rows[0]['Challenge 1']).toBe('97');
    expect(rows[0]['Challenge 2']).toBe('99');
    expect(rows[0].Score).toBe('98');
  });
});
