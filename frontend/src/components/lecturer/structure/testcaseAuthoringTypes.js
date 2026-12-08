export const MAX_STEPS = 44;
/** Java `Integer.MAX_VALUE` — matches backend repeat_count cap. */
export const MAX_REPEAT_COUNT = 2147483647;

export function clampRepeatCount(raw) {
  const parsed = Number.parseInt(String(raw ?? '').trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return Math.min(MAX_REPEAT_COUNT, parsed);
}
export const TEXT_COMPARISON_MODES = ['EXACT', 'TRIMMED', 'NORMALIZED_WHITESPACE'];
export const NUMERIC_COMPARISON_MODES = ['EXACT', 'VALUE_ONLY'];

const NUMERIC_TYPE_NAMES = new Set([
  'byte', 'Byte', 'short', 'Short', 'int', 'Integer', 'long', 'Long',
  'float', 'Float', 'double', 'Double',
]);

export function isPrimitiveNumericType(typeName) {
  const core = coreTypeName(typeName);
  return core != null && NUMERIC_TYPE_NAMES.has(core);
}

/** @param {string} mode */
export function normalizeComparisonMode(mode) {
  if (mode === 'NUMERIC_VALUE') return 'VALUE_ONLY';
  return mode;
}

export function comparisonModeLabel(mode) {
  return normalizeComparisonMode(mode) ?? mode;
}

export const FIELD_CLASS =
  'mt-1 w-full rounded border border-border bg-surface-secondary px-2 py-1.5 text-sm dark:text-white';
export const FIELD_CLASS_COMPACT =
  'w-full rounded border border-border bg-surface-secondary px-2 py-1 text-sm dark:text-white';

export function coreTypeName(typeName) {
  if (!typeName || !String(typeName).trim()) return null;
  let trimmed = String(typeName).trim();
  if (trimmed.endsWith('[]')) return coreTypeName(trimmed.slice(0, -2));
  const genericStart = trimmed.indexOf('<');
  const genericEnd = trimmed.lastIndexOf('>');
  if (genericStart > 0 && genericEnd > genericStart) {
    return coreTypeName(trimmed.slice(genericStart + 1, genericEnd));
  }
  const dot = trimmed.lastIndexOf('.');
  return dot < 0 ? trimmed : trimmed.slice(dot + 1);
}

const ISO_LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isLocalDateType(typeName) {
  return coreTypeName(typeName) === 'LocalDate';
}

export function isIsoLocalDate(value) {
  if (typeof value !== 'string' || !ISO_LOCAL_DATE.test(value)) return false;
  const [, yearText, monthText, dayText] = value.match(ISO_LOCAL_DATE);
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

export function isArrayOrListType(typeName) {
  if (!typeName || !String(typeName).trim()) return false;
  const trimmed = String(typeName).trim();
  if (trimmed.endsWith('[]')) return true;
  const raw = trimmed.includes('<') ? trimmed.slice(0, trimmed.indexOf('<')).trim() : trimmed;
  const simple = coreTypeName(raw);
  return ['List', 'ArrayList', 'LinkedList', 'Collection', 'Set', 'HashSet'].includes(simple);
}

export function isVoidReturn(returnType) {
  return returnType == null || String(returnType).trim() === '' || String(returnType).trim().toLowerCase() === 'void';
}

export function isInstanceRef(value) {
  return Boolean(value && typeof value === 'object' && typeof value.$instance === 'string');
}

export function parseParamsArray(paramsJson, count) {
  let parsed;
  try {
    parsed = JSON.parse(paramsJson || '[]');
  } catch {
    parsed = [];
  }
  if (!Array.isArray(parsed)) parsed = [];
  const values = [];
  for (let i = 0; i < count; i += 1) {
    values.push(parsed[i] === undefined ? null : parsed[i]);
  }
  return values;
}

export function serializeParamsArray(values) {
  return JSON.stringify(values.map((value) => (value === undefined ? null : value)));
}

export function parseScalarInput(text) {
  const trimmed = String(text ?? '').trim();
  if (trimmed === '' || trimmed === 'null') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
    || (trimmed.startsWith('{') && trimmed.endsWith('}'))
  ) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

export function displayScalar(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function paramSignature(parameters) {
  return (parameters || []).map((param) => param.dataType || '?').join(', ');
}
