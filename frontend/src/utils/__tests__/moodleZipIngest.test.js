import { describe, expect, it } from 'vitest';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { readFileSync, existsSync } from 'node:fs';
import { ingestLabZip } from '../moodleZipIngest.js';
import { parseBulkMainFolder } from '../bulkFolderParse.js';

function zipBytes(files) {
  const input = {};
  for (const [name, text] of Object.entries(files)) {
    input[name] = typeof text === 'string' ? strToU8(text) : text;
  }
  return zipSync(input);
}

function moodleOuter(innerFiles, innerZipName = '2331200002_DoanThiLanAnh.zip') {
  const inner = zipBytes(innerFiles);
  return zipBytes({
    [`Anh Doan_1157674_assignsubmission_file/${innerZipName}`]: inner,
  });
}

const SAMPLE_TREE = {
  '2331200002_DoanThiLanAnh/challenge1/A.java': 'class A {}',
  '2331200002_DoanThiLanAnh/challenge1/challenge1.mmd': 'classDiagram',
};

const CHALLENGES_AT_ROOT = {
  'challenge1/A.java': 'class A {}',
  'challenge1/challenge1.mmd': 'classDiagram',
};

describe('ingestLabZip', () => {
  it('unpacks Moodle assignsubmission zip to IRN_Name/challenge paths', async () => {
    const result = await ingestLabZip(moodleOuter(SAMPLE_TREE));
    expect(result.kind).toBe('moodle');
    expect(result.skipped).toEqual([]);
    expect(result.entries.map((e) => e.relativePath).sort()).toEqual([
      '2331200002_DoanThiLanAnh/challenge1/A.java',
      '2331200002_DoanThiLanAnh/challenge1/challenge1.mmd',
    ]);
    const parsed = parseBulkMainFolder(result.entries, 'LAB', {
      enrolledIrns: new Set(['2331200002']),
      enrolledNames: new Map([['2331200002', 'Doan Thi Lan Anh']]),
    });
    expect(parsed.accepted).toHaveLength(1);
    expect(parsed.accepted[0].studentId).toBe('2331200002');
    expect(parsed.accepted[0].studentName).toBe('Doan Thi Lan Anh');
  });

  it('binds IRN from inner folder when zip is named lab4.zip', async () => {
    const result = await ingestLabZip(moodleOuter(SAMPLE_TREE, 'lab4.zip'));
    expect(result.kind).toBe('moodle');
    expect(result.entries[0].relativePath.startsWith('2331200002_DoanThiLanAnh/')).toBe(true);
  });

  it('wraps challenge-at-root zip using IRN_Name from the archive file name', async () => {
    const result = await ingestLabZip(
      moodleOuter(CHALLENGES_AT_ROOT, '2431200187_TranThiYen.zip'),
    );
    expect(result.skipped).toEqual([]);
    expect(result.entries.map((e) => e.relativePath).sort()).toEqual([
      '2431200187_TranThiYen/challenge1/A.java',
      '2431200187_TranThiYen/challenge1/challenge1.mmd',
    ]);
    const parsed = parseBulkMainFolder(result.entries, 'LAB', {
      enrolledIrns: new Set(['2431200187']),
    });
    expect(parsed.accepted[0].studentId).toBe('2431200187');
  });

  it('skips 7z-only Moodle slots and still unpacks zip siblings', async () => {
    const inner = zipBytes(SAMPLE_TREE);
    const outer = zipBytes({
      'Anh Doan_1157674_assignsubmission_file/2331200002_DoanThiLanAnh.zip': inner,
      'Seven Student_1_assignsubmission_file/work.7z': strToU8('not-a-zip'),
    });
    const result = await ingestLabZip(outer);
    expect(result.kind).toBe('moodle');
    expect(result.entries.some((e) => e.relativePath.includes('2331200002'))).toBe(true);
    expect(result.skipped.some((s) => /Only \.zip and \.rar/.test(s.reason))).toBe(true);
  });

  it('skips challenge folders with no IRN_Name ancestor or archive name', async () => {
    const result = await ingestLabZip(moodleOuter(CHALLENGES_AT_ROOT, 'lab4.zip'));
    expect(result.entries).toEqual([]);
    expect(result.skipped.some((s) => /IRN_Name/.test(s.reason))).toBe(true);
  });

  it('walks an extra wrapper folder plus nested zip', async () => {
    const innerMost = zipBytes(SAMPLE_TREE);
    const wrapped = zipBytes({ 'wrapper/payload.zip': innerMost });
    const outer = zipBytes({
      'Anh Doan_1157674_assignsubmission_file/lab4.zip': wrapped,
    });
    const result = await ingestLabZip(outer);
    expect(result.entries.map((e) => e.relativePath)).toContain(
      '2331200002_DoanThiLanAnh/challenge1/A.java',
    );
  });

  it('drops zip-slip paths', async () => {
    const sneaky = zipBytes({
      '../evil/A.java': 'class Evil {}',
      '2331200002_DoanThiLanAnh/challenge1/A.java': 'class A {}',
      '2331200002_DoanThiLanAnh/challenge1/challenge1.mmd': 'classDiagram',
    });
    const result = await ingestLabZip(
      zipBytes({
        'Anh Doan_1157674_assignsubmission_file/ok.zip': sneaky,
      }),
    );
    expect(result.entries.every((e) => !e.relativePath.includes('..'))).toBe(true);
    expect(result.entries.some((e) => e.relativePath.includes('2331200002'))).toBe(true);
  });

  it('treats a zip of IRN_Name/challenge trees as Main, not failed Moodle', async () => {
    const result = await ingestLabZip(
      zipBytes({
        '2331200002_DoanThiLanAnh/challenge1/A.java': 'class A {}',
        '2331200002_DoanThiLanAnh/challenge1/challenge1.mmd': 'classDiagram',
      }),
    );
    expect(result.kind).toBe('main');
    expect(result.entries).toHaveLength(2);
  });

  it('unpacks an inner .rar named IRN_Name when the Moodle dump is available', async () => {
    const dump = 'D:/Download/CSE 203 (2026091)-Lab 4-169464.zip';
    if (!existsSync(dump)) return;
    const outerFiles = unzipSync(new Uint8Array(readFileSync(dump)));
    const rarKey = Object.keys(outerFiles).find((k) => k.toLowerCase().endsWith('.rar'));
    expect(rarKey).toBeTruthy();
    const wrapped = zipBytes({
      [`Phong Bui Thanh_1157673_assignsubmission_file/${rarKey.split('/').pop()}`]: outerFiles[rarKey],
    });
    const result = await ingestLabZip(wrapped);
    expect(result.kind).toBe('moodle');
    expect(result.entries.length).toBeGreaterThan(0);
    expect(result.entries[0].relativePath).toMatch(/^\d{10}_/);
  });
});
