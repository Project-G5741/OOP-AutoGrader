import { isInstanceRef } from './testcaseAuthoringTypes';

export function readObjectCheck(expectedValue) {
  try {
    const node = JSON.parse(expectedValue || '');
    if (node && typeof node === 'object' && typeof node.$objectCheck === 'string') {
      if (node.$objectCheck === 'EQUALS') {
        return {
          kind: 'EQUALS',
          fields: {},
          instance: typeof node.$instance === 'string' ? node.$instance : '',
        };
      }
      return null;
    }
  } catch {
    // scalar expected values are not object checks
  }
  return null;
}

export function writeObjectCheck(kind, { instance = '' } = {}) {
  return JSON.stringify({ $objectCheck: 'EQUALS', $instance: instance });
}

export function readInstanceExpected(expectedValue) {
  try {
    const node = JSON.parse(expectedValue || '');
    if (isInstanceRef(node)) return node.$instance;
  } catch {
    // scalar
  }
  return null;
}
