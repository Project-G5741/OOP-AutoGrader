import { describe, expect, it } from 'vitest';
import { parseBulkMainFolder } from '../bulkFolderParse.js';

function entry(relativePath, name = relativePath.split('/').pop()) {
  return { file: new File(['x'], name), relativePath };
}

describe('parseBulkMainFolder Lab', () => {
  it('accepts IRN_Name/challenge1 trees for enrolled 10-digit IRNs', () => {
    const result = parseBulkMainFolder(
      [
        entry('Main/2331200002_DoanThiLanAnh/challenge1/A.java'),
        entry('Main/2331200002_DoanThiLanAnh/challenge1/challenge1.mmd'),
      ],
      'LAB',
      { enrolledIrns: new Set(['2331200002']) },
    );
    expect(result.accepted).toHaveLength(1);
    expect(result.accepted[0].studentId).toBe('2331200002');
    expect(result.accepted[0].studentName).toBe('');
    expect(result.skipped).toEqual([]);
  });

  it('uses enrollment fullName for Student, not the folder suffix', () => {
    const result = parseBulkMainFolder(
      [
        entry('Main/2331200106_NGUYENNGOHOANGTHANG LAB4/challenge1/A.java'),
        entry('Main/2331200106_NGUYENNGOHOANGTHANG LAB4/challenge1/challenge1.mmd'),
      ],
      'LAB',
      {
        enrolledIrns: new Set(['2331200106']),
        enrolledNames: new Map([['2331200106', 'Nguyen Ngo Hoang Thang']]),
      },
    );
    expect(result.accepted[0].studentId).toBe('2331200106');
    expect(result.accepted[0].studentName).toBe('Nguyen Ngo Hoang Thang');
  });

  it('skips IRNs not in the enrolled set', () => {
    const result = parseBulkMainFolder(
      [entry('2331200002_DoanThiLanAnh/challenge1/A.java')],
      'LAB',
      { enrolledIrns: new Set(['9999999999']) },
    );
    expect(result.accepted).toEqual([]);
    expect(result.skipped[0].reason).toMatch(/not enrolled/i);
  });
});
