import { describe, expect, it } from 'vitest';
import {
  buildMemberCatalog,
  methodsForContextClass,
  unitSelectableGroups,
} from './testcaseAuthoringCatalog.js';

const EXTENDS_TYPE = { id: 'rel-extends', name: 'INHERITANCE' };
const CLASS_TYPE = { id: 'decl-class', name: 'class' };

function employeeLabChallenge() {
  return {
    id: 'ch-1',
    classes: [
      {
        id: 'cls-employee',
        name: 'Employee',
        declaringTypeId: CLASS_TYPE.id,
        constructors: [{ id: 'ctor-emp', parameters: [] }],
        methods: [{ id: 'm-getName', name: 'getName', returnType: 'String', parameters: [], isAbstract: false }],
        fields: [{ id: 'f-name', name: 'name', dataType: 'String' }],
      },
      {
        id: 'cls-worker',
        name: 'ProductionWorker',
        declaringTypeId: CLASS_TYPE.id,
        constructors: [{ id: 'ctor-worker', parameters: [] }],
        methods: [{ id: 'm-getRate', name: 'getRate', returnType: 'double', parameters: [], isAbstract: false }],
        fields: [],
      },
    ],
    relations: [
      {
        id: 'r1',
        sourceClassId: 'cls-worker',
        targetClassId: 'cls-employee',
        relationTypeId: EXTENDS_TYPE.id,
      },
    ],
  };
}

describe('unitSelectableGroups with Extends heritage', () => {
  it('builds member options without throwing when a subclass Extends a parent', () => {
    const catalog = buildMemberCatalog(
      employeeLabChallenge(),
      [EXTENDS_TYPE],
      [CLASS_TYPE],
    );

    expect(() => unitSelectableGroups(catalog)).not.toThrow();

    const groups = unitSelectableGroups(catalog);
    const worker = groups.find((g) => g.className === 'ProductionWorker');
    expect(worker).toBeTruthy();

    const inherited = methodsForContextClass('cls-worker', catalog);
    expect(inherited.some((m) => m.id === 'm-getName')).toBe(true);
    expect(inherited.some((m) => m.id === 'm-getRate')).toBe(true);
  });
});
