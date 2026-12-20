/**
 * Flatten a Lab-mode Bulk zip (Moodle assignment dump or zipped Main) into
 * parseBulkMainFolder entries. Nested .zip and .rar unpack; .7z is skipped.
 */

import { unzipSync } from 'fflate';
import { createExtractorFromData } from 'node-unrar-js/esm/index.esm.js';
import unrarWasmUrl from 'node-unrar-js/esm/js/unrar.wasm?url';
import { CHALLENGE_FOLDER_PATTERN, SUBMISSION_ROOT_PATTERN } from './bulkFolderParse.js';

export const ASSIGN_SUBMISSION_PATTERN = /_assignsubmission_file$/i;
export const MAX_ZIP_NEST = 8;
export const MAX_UNCOMPRESSED_BYTES = 80 * 1024 * 1024;
export const MAX_ZIP_ENTRIES = 20000;

const SKIP_ARCHIVE_EXT = /\.7z$/i;
const ZIP_EXT = /\.zip$/i;
const RAR_EXT = /\.rar$/i;
const GRADE_FILE = /\.(java|mmd)$/i;

let unrarWasmBinary;

/**
 * @param {ArrayBuffer|Uint8Array} buffer
 * @param {{ fileName?: string }} [options]
 * @returns {Promise<{ kind: 'moodle'|'main'|'invalid', entries: Array<{ file: File, relativePath: string }>, skipped: Array<{ path: string, reason: string }> }>}
 */
export async function ingestLabZip(buffer, options = {}) {
  const skipped = [];
  const label = options.fileName || '(zip)';
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let files;
  try {
    files = unzipToObject(bytes);
  } catch {
    return {
      kind: 'invalid',
      entries: [],
      skipped: [{ path: label, reason: 'Could not open zip' }],
    };
  }

  const top = topSegments(Object.keys(files));
  const moodleTops = top.filter((s) => ASSIGN_SUBMISSION_PATTERN.test(s));
  if (moodleTops.length > 0) {
    return flattenMoodle(files, moodleTops, skipped);
  }
  const expanded = await expandNestedArchives(files, skipped, label);
  return { kind: 'main', entries: objectToEntries(expanded), skipped };
}

function unzipToObject(bytes) {
  const acc = { n: 0, bytes: 0 };
  const out = unzipSync(bytes, {
    filter(file) {
      if (file.name.endsWith('/')) return false;
      acc.n += 1;
      acc.bytes += file.originalSize || 0;
      if (acc.n > MAX_ZIP_ENTRIES || acc.bytes > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('zip cap');
      }
      return true;
    },
  });
  return sanitizePaths(out);
}

async function loadUnrarWasm() {
  if (unrarWasmBinary) return unrarWasmBinary;
  try {
    const res = await fetch(unrarWasmUrl);
    if (res.ok) {
      unrarWasmBinary = await res.arrayBuffer();
      return unrarWasmBinary;
    }
  } catch {
    // browser fetch of the wasm URL; Vitest falls through
  }
  if (import.meta.env.VITEST) {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    unrarWasmBinary = readFileSync(join(process.cwd(), 'node_modules/node-unrar-js/esm/js/unrar.wasm')).buffer;
    return unrarWasmBinary;
  }
  throw new Error('unrar wasm');
}

async function unrarToObject(bytes) {
  const wasmBinary = await loadUnrarWasm();
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const extractor = await createExtractorFromData({ data, wasmBinary });
  const extracted = extractor.extract();
  const files = {};
  let n = 0;
  let total = 0;
  for (const file of extracted.files) {
    if (file.fileHeader?.flags?.directory) continue;
    const path = normalizePath(file.fileHeader?.name || '');
    if (!path || !file.extraction) continue;
    n += 1;
    total += file.extraction.byteLength || 0;
    if (n > MAX_ZIP_ENTRIES || total > MAX_UNCOMPRESSED_BYTES) {
      throw new Error('rar cap');
    }
    files[path] = file.extraction;
  }
  return sanitizePaths(files);
}

async function archiveToObject(bytes, kind) {
  if (kind === 'zip') return unzipToObject(bytes);
  if (kind === 'rar') return unrarToObject(bytes);
  throw new Error('unsupported archive');
}

function archiveKind(name) {
  const leaf = String(name || '').split('/').pop() || '';
  if (ZIP_EXT.test(leaf)) return 'zip';
  if (RAR_EXT.test(leaf)) return 'rar';
  return null;
}

function archiveStem(path) {
  const leaf = String(path || '').split('/').pop() || '';
  return leaf.replace(/\.(zip|rar)$/i, '');
}

function mergeExtracted(dest, archivePath, inner) {
  const stem = archiveStem(archivePath);
  const parent = parentDir(archivePath);
  const innerHasIrn = Object.keys(inner).some((p) => SUBMISSION_ROOT_PATTERN.test(p.split('/')[0] || ''));
  const wrap = Boolean(stem && SUBMISSION_ROOT_PATTERN.test(stem) && !innerHasIrn);
  for (const [ip, idata] of Object.entries(inner)) {
    const rel = [parent, wrap ? stem : null, ip].filter(Boolean).join('/');
    dest[rel] = idata;
  }
}

function sanitizePaths(files) {
  const clean = {};
  for (const [raw, data] of Object.entries(files)) {
    const path = normalizePath(raw);
    if (!path) continue;
    clean[path] = data;
  }
  return clean;
}

function normalizePath(raw) {
  const parts = String(raw || '')
    .replace(/\\/g, '/')
    .split('/')
    .filter((p) => p && p !== '.');
  if (parts.some((p) => p === '..')) return '';
  return parts.join('/');
}

function topSegments(paths) {
  const set = new Set();
  for (const p of paths) {
    const top = p.split('/').filter(Boolean)[0];
    if (top) set.add(top);
  }
  return [...set];
}

async function flattenMoodle(files, moodleTops, skipped) {
  const entries = [];
  const byStudent = new Map();
  for (const [path, data] of Object.entries(files)) {
    const parts = path.split('/').filter(Boolean);
    const idx = parts.findIndex((p) => ASSIGN_SUBMISSION_PATTERN.test(p));
    if (idx < 0) continue;
    const studentKey = parts[idx];
    if (!byStudent.has(studentKey)) byStudent.set(studentKey, {});
    const rest = parts.slice(idx + 1).join('/');
    if (rest) byStudent.get(studentKey)[rest] = data;
  }

  for (const top of moodleTops) {
    if (!byStudent.has(top)) byStudent.set(top, {});
  }

  for (const [folder, tree] of byStudent.entries()) {
    const innerNames = Object.keys(tree);
    if (innerNames.length === 0) {
      skipped.push({ path: folder, reason: 'No archive in Moodle submission folder' });
      continue;
    }

    const archiveKeys = innerNames.filter((n) => archiveKind(n.split('/').pop() || ''));
    const sevenKeys = innerNames.filter((n) => SKIP_ARCHIVE_EXT.test(n.split('/').pop() || ''));

    if (archiveKeys.length === 0) {
      if (hasChallengeFiles(tree)) {
        emitStudentFromTree(folder, tree, entries, skipped);
        continue;
      }
      if (sevenKeys.length > 0) {
        skipped.push({ path: folder, reason: 'Only .zip and .rar inner archives are opened' });
        continue;
      }
      skipped.push({ path: folder, reason: 'No archive in Moodle submission folder' });
      continue;
    }

    let merged = { ...tree };
    for (const ak of archiveKeys) {
      delete merged[ak];
    }
    for (const ak of archiveKeys) {
      try {
        const inner = await archiveToObject(tree[ak], archiveKind(ak.split('/').pop()));
        mergeExtracted(merged, ak, inner);
      } catch {
        skipped.push({ path: `${folder}/${ak}`, reason: 'Could not open archive' });
      }
    }

    merged = await expandNestedArchives(merged, skipped, folder);
    emitStudentFromTree(folder, merged, entries, skipped);
  }

  return { kind: 'moodle', entries, skipped };
}

async function expandNestedArchives(files, skipped, context, depth = 0) {
  if (depth >= MAX_ZIP_NEST) {
    skipped.push({ path: context, reason: 'Nested archive depth exceeded' });
    return files;
  }
  if (hasChallengeFiles(files)) return files;

  const archiveKeys = Object.keys(files).filter((n) => archiveKind(n.split('/').pop() || ''));
  if (archiveKeys.length === 0) return files;

  const next = { ...files };
  for (const ak of archiveKeys) {
    delete next[ak];
  }
  for (const ak of archiveKeys) {
    try {
      const inner = await archiveToObject(files[ak], archiveKind(ak.split('/').pop()));
      mergeExtracted(next, ak, inner);
    } catch {
      skipped.push({ path: context ? `${context}/${ak}` : ak, reason: 'Could not open archive' });
    }
  }
  return expandNestedArchives(next, skipped, context, depth + 1);
}

function hasChallengeFiles(files) {
  return Object.keys(files).some((path) => {
    const parts = path.split('/').filter(Boolean);
    return parts.some((p) => CHALLENGE_FOLDER_PATTERN.test(p)) && GRADE_FILE.test(path);
  });
}

function parentDir(path) {
  const i = path.lastIndexOf('/');
  return i <= 0 ? '' : path.slice(0, i);
}

function emitStudentFromTree(moodleFolder, tree, entries, skipped) {
  const irnFolder = findIrnChallengeRoot(tree);
  if (!irnFolder) {
    skipped.push({
      path: moodleFolder,
      reason: 'No IRN_Name folder containing challenge folders',
    });
    return;
  }
  const before = entries.length;
  for (const [path, data] of Object.entries(tree)) {
    const parts = path.split('/').filter(Boolean);
    const idx = parts.indexOf(irnFolder);
    if (idx < 0) continue;
    const rel = parts.slice(idx).join('/');
    const leaf = parts[parts.length - 1] || '';
    if (!GRADE_FILE.test(leaf)) continue;
    entries.push({
      file: new File([data], leaf),
      relativePath: rel,
    });
  }
  if (entries.length === before) {
    skipped.push({ path: moodleFolder, reason: 'No .java or .mmd under IRN_Name challenge folders' });
  }
}

function findIrnChallengeRoot(tree) {
  const candidates = new Set();
  for (const path of Object.keys(tree)) {
    const parts = path.split('/').filter(Boolean);
    for (let i = 0; i < parts.length - 1; i += 1) {
      if (CHALLENGE_FOLDER_PATTERN.test(parts[i + 1]) && SUBMISSION_ROOT_PATTERN.test(parts[i])) {
        candidates.add(parts[i]);
      }
    }
  }
  if (candidates.size === 0) return null;
  return [...candidates].sort((a, b) => b.length - a.length)[0];
}

function objectToEntries(files) {
  const entries = [];
  for (const [path, data] of Object.entries(files)) {
    const leaf = path.split('/').pop() || '';
    if (!GRADE_FILE.test(leaf)) continue;
    entries.push({
      file: new File([data], leaf),
      relativePath: path,
    });
  }
  return entries;
}

export function isZipFileName(name) {
  return ZIP_EXT.test(String(name || '')) || RAR_EXT.test(String(name || ''));
}
