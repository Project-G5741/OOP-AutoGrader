import {
  NUMERIC_COMPARISON_MODES,
  TEXT_COMPARISON_MODES,
  coreTypeName,
  isInstanceRef,
  isIsoLocalDate,
  isLocalDateType,
  isPrimitiveNumericType,
  isVoidReturn,
  normalizeComparisonMode,
  parseParamsArray,
  parseScalarInput,
  clampRepeatCount,
} from './testcaseAuthoringTypes';
import { readInstanceExpected } from './testcaseAuthoringObjectCheck';
import {
  constructorClassId,
  constructorClassName,
  isImplicitDefaultConstructor,
  isOrdinaryRubricClassType,
  isRubricEnumType,
  selectedUnitTarget,
  stepParameters,
} from './testcaseAuthoringCatalog';
import {
  collectAncestorClassIds,
  collectDescendantClassIds,
} from './testcaseAuthoringHeritage';

export {
  FIELD_CLASS,
  FIELD_CLASS_COMPACT,
  MAX_REPEAT_COUNT,
  MAX_STEPS,
  NUMERIC_COMPARISON_MODES,
  TEXT_COMPARISON_MODES,
  clampRepeatCount,
  comparisonModeLabel,
  coreTypeName,
  displayScalar,
  isArrayOrListType,
  isInstanceRef,
  isIsoLocalDate,
  isLocalDateType,
  isPrimitiveNumericType,
  isVoidReturn,
  normalizeComparisonMode,
  paramSignature,
  parseParamsArray,
  parseScalarInput,
  serializeParamsArray,
} from './testcaseAuthoringTypes';
export { readInstanceExpected, readObjectCheck, writeObjectCheck } from './testcaseAuthoringObjectCheck';

export function isNumericAssertion(assertion, step, catalog) {
  if (!assertion || !step || !catalog) return false;
  if (assertion.assertionKind === 'RETURN_VALUE') {
    if (isObjectReturnStep(step, catalog)) return false;
    if (step.invocationKind === 'CONSTRUCTOR') return false;
    const method = catalog.methodsById.get(step.methodId);
    return Boolean(method && isPrimitiveNumericType(method.returnType));
  }
  if (assertion.assertionKind === 'FIELD_STATE' && assertion.fieldId) {
    const field = catalog.fieldsById.get(assertion.fieldId);
    return Boolean(field && isPrimitiveNumericType(field.dataType));
  }
  return false;
}

export function comparisonModesForAssertion(assertion, step, catalog) {
  if (assertion?.assertionKind === 'STDOUT') return TEXT_COMPARISON_MODES;
  if (isNumericAssertion(assertion, step, catalog)) return NUMERIC_COMPARISON_MODES;
  return TEXT_COMPARISON_MODES;
}

export function emptyInvocation() {
  return {
    id: crypto.randomUUID(),
    invocationKind: 'CONSTRUCTOR',
    constructorId: null,
    methodId: null,
    params: '[]',
    receiverConstructorId: null,
    receiverParams: '[]',
    instanceName: '',
    dispatchClassId: null,
    repeatCount: 1,
  };
}

export function emptyAssertion(invocationId, assertionKind = 'FIELD_STATE') {
  return {
    id: crypto.randomUUID(),
    invocationId: invocationId || null,
    assertionKind,
    fieldId: null,
    expectedValue: defaultExpectedValue(assertionKind),
    comparisonMode: 'EXACT',
    orderIndex: 0,
  };
}

export function defaultExpectedValue(kind, objectEquals = false) {
  if (kind === 'EXCEPTION') return '"IllegalArgumentException"';
  if (kind === 'STDOUT') return '""';
  if (kind === 'RETURN_VALUE' && objectEquals) {
    return JSON.stringify({ $objectCheck: 'EQUALS', $instance: '' });
  }
  if (kind === 'RETURN_VALUE') return 'null';
  return '0';
}

export function defaultFieldStateExpected(field) {
  if (!field?.dataType) return '0';
  const type = coreTypeName(field.dataType);
  if (type === 'String' || type === 'char' || type === 'Character') return '""';
  if (type === 'boolean' || type === 'Boolean') return 'false';
  if (type === 'LocalDate') return '"2024-01-01"';
  return '0';
}

export function parseFieldStateExpected(expectedValue) {
  if (readInstanceExpected(expectedValue) != null) return null;
  try {
    return JSON.parse(expectedValue ?? '0');
  } catch {
    return parseScalarInput(expectedValue);
  }
}

export function writeFieldStateScalar(value) {
  return JSON.stringify(value === undefined ? null : value);
}

export function emptyTestcase(orderIndex = 0, testcaseType = 'UNIT') {
  const invocation = emptyInvocation();
  return {
    id: crypto.randomUUID(),
    name: 'New testcase',
    testcaseType: testcaseType === 'COMPOSITION' ? 'COMPOSITION' : 'UNIT',
    orderIndex,
    hidden: false,
    invocation,
    invocations: [invocation],
    instances: [],
    assertions: [emptyAssertion(invocation.id, 'FIELD_STATE')],
  };
}

export function hydrateInvocation(inv) {
  return {
    ...emptyInvocation(),
    ...inv,
    instanceName: inv?.instanceName ?? '',
    dispatchClassId: inv?.dispatchClassId ?? null,
    receiverConstructorId: inv?.receiverConstructorId ?? null,
    params: inv?.params || '[]',
    receiverParams: inv?.receiverParams || '[]',
    repeatCount: inv?.repeatCount != null && inv.repeatCount >= 1 ? inv.repeatCount : 1,
  };
}

export function resolvedInvocations(tc) {
  if (Array.isArray(tc?.invocations) && tc.invocations.length > 0) {
    return tc.invocations.map(hydrateInvocation);
  }
  if (tc?.invocation) return [hydrateInvocation(tc.invocation)];
  return [];
}

export function isComposition(tc) {
  return tc?.testcaseType === 'COMPOSITION';
}

export function hydrateTestcase(tc) {
  if (!tc) return tc;
  const testcaseType = tc.testcaseType === 'COMPOSITION' ? 'COMPOSITION' : 'UNIT';
  const invocations = resolvedInvocations(tc);
  const firstId = invocations[0]?.id ?? null;
  return {
    ...tc,
    testcaseType,
    comparisonMethod: null,
    instances: [],
    invocations,
    invocation: invocations[0] || null,
    assertions: (tc.assertions || []).map((a) => ({
      ...a,
      invocationId: a.invocationId || firstId,
      assertionKind: a.assertionKind === 'COMPARISON_RESULT' ? 'RETURN_VALUE' : a.assertionKind,
    })),
  };
}

/** Example (!hidden) → `Ex`; hidden (student “Other”) → `TS1`, `TS2`, … in list order. */
export function lecturerTestcaseShortLabels(testcases) {
  const labels = new Map();
  let hiddenIndex = 0;
  (testcases || []).forEach((tc) => {
    if (!tc?.id) return;
    if (!tc.hidden) {
      labels.set(tc.id, 'Ex');
    } else {
      hiddenIndex += 1;
      labels.set(tc.id, `TS${hiddenIndex}`);
    }
  });
  return labels;
}

export function switchTestcaseType(tc, nextType) {
  const type = nextType === 'COMPOSITION' ? 'COMPOSITION' : 'UNIT';
  if (tc.testcaseType === type) return tc;
  const fresh = emptyTestcase(tc.orderIndex ?? 0, type);
  return {
    ...tc,
    testcaseType: type,
    comparisonMethod: null,
    instances: [],
    invocation: fresh.invocation,
    invocations: fresh.invocations,
    assertions: fresh.assertions,
  };
}

export function invocationForKindChange(invocation, kind) {
  const next = {
    ...invocation,
    invocationKind: kind,
    instanceName: '',
    params: '[]',
    receiverConstructorId: null,
    receiverParams: '[]',
    dispatchClassId: null,
    repeatCount: 1,
  };
  if (kind === 'CONSTRUCTOR') {
    next.methodId = null;
  } else {
    next.constructorId = null;
  }
  return next;
}

function stripInstanceRefs(paramsJson) {
  let parsed;
  try {
    parsed = JSON.parse(paramsJson || '[]');
  } catch {
    return '[]';
  }
  if (!Array.isArray(parsed)) return '[]';
  return JSON.stringify(parsed.map((value) => (isInstanceRef(value) ? null : value)));
}

function normalizeInvocation(step, unit) {
  const hydrated = hydrateInvocation(step);
  if (unit) {
    const inheritedReceiver = hydrated.invocationKind === 'METHOD' && hydrated.receiverConstructorId;
    return {
      ...hydrated,
      instanceName: null,
      receiverConstructorId: inheritedReceiver || null,
      receiverParams: inheritedReceiver
        ? stripInstanceRefs(hydrated.receiverParams || '[]')
        : '[]',
      dispatchClassId: null,
      params: stripInstanceRefs(hydrated.params),
      repeatCount: hydrated.invocationKind === 'METHOD'
        ? clampRepeatCount(hydrated.repeatCount ?? 1)
        : 1,
    };
  }
  return {
    ...hydrated,
    instanceName: hydrated.instanceName?.trim() || null,
    receiverConstructorId: null,
    receiverParams: '[]',
    dispatchClassId: hydrated.dispatchClassId || null,
    repeatCount: hydrated.invocationKind === 'CONSTRUCTOR'
      ? 1
      : clampRepeatCount(hydrated.repeatCount ?? 1),
  };
}

/**
 * Client-side checks before dry-run. Returns an error message or null when runnable.
 */
export function validateTestcaseForDryRun(tc, catalog) {
  if (!catalog) {
    return 'Challenge structure is still loading. Try again in a moment.';
  }
  const hydrated = hydrateTestcase(tc);
  const composition = isComposition(hydrated);
  const steps = hydrated.invocations;

  if (!steps.length) {
    return 'Complete the testcase steps before running.';
  }

  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    const label = composition ? `Step ${i + 1}` : 'Testcase';
    if (step.invocationKind === 'CONSTRUCTOR') {
      if (!step.constructorId && !isImplicitDefaultConstructor(step)) {
        return `${label}: choose a constructor.`;
      }
    } else if (!step.methodId) {
      return `${label}: choose a method.`;
    }

    if (composition) {
      const role = compositionNameRole(step, catalog);
      if (role === 'product' && !(step.instanceName?.trim())) {
        return `${label}: enter an instance name.`;
      }
      if (role === 'receiver' && !(step.instanceName?.trim())) {
        return `${label}: choose a receiver instance.`;
      }
    }

    const parameters = stepParameters(step, catalog);
    const values = parseParamsArray(step.params, parameters.length);
    for (let p = 0; p < parameters.length; p += 1) {
      const param = parameters[p];
      const value = values[p];
      const argLabel = param.name ? `${param.name}` : `argument ${p + 1}`;
      const objectArg = isOrdinaryRubricClassType(param.dataType, catalog);
      const enumArg = isRubricEnumType(param.dataType, catalog);
      if (composition && objectArg) {
        if (!isInstanceRef(value) || !String(value.$instance || '').trim()) {
          return `${label}: choose a named instance for ${argLabel}.`;
        }
      } else if (enumArg) {
        if (value === null || value === undefined || value === '') {
          return `${label}: enter an enum constant name for ${argLabel}.`;
        }
      } else if (isLocalDateType(param.dataType)) {
        if (!isIsoLocalDate(value)) {
          return `${label}: enter ${argLabel} as yyyy-MM-dd.`;
        }
      } else if (value === null || value === undefined || value === '') {
        return `${label}: enter a value for ${argLabel}.`;
      }
    }
  }

  const assertions = hydrated.assertions || [];
  if (!assertions.length) {
    return 'Add at least one assertion before running.';
  }

  for (const assertion of assertions) {
    if (assertion.assertionKind === 'FIELD_STATE' && !assertion.fieldId) {
      return 'Each field assertion must select a field.';
    }
    if (composition && assertion.assertionKind === 'FIELD_STATE' && assertion.fieldId) {
      const field = catalog.fieldsById.get(assertion.fieldId);
      if (field && isOrdinaryRubricClassType(field.dataType, catalog)) {
        const instance = readInstanceExpected(assertion.expectedValue);
        if (!instance?.trim()) {
          return 'Each object field assertion must choose a named instance.';
        }
      }
      if (field && isRubricEnumType(field.dataType, catalog)) {
        const raw = assertion.expectedValue;
        let blank = raw == null || String(raw).trim() === '';
        if (!blank) {
          try {
            const parsed = JSON.parse(raw);
            blank = parsed === null || parsed === ''
              || (typeof parsed === 'string' && !parsed.trim());
          } catch {
            blank = !String(raw).trim();
          }
        }
        if (blank) {
          return 'Each enum field assertion must enter a constant name.';
        }
      }
    }
    if (assertion.assertionKind === 'FIELD_STATE' && assertion.fieldId) {
      const field = catalog.fieldsById.get(assertion.fieldId);
      if (field && isLocalDateType(field.dataType)) {
        let dateValue = assertion.expectedValue;
        try {
          dateValue = JSON.parse(assertion.expectedValue);
        } catch {
          // keep the raw text
        }
        if (!isIsoLocalDate(dateValue)) {
          return 'Each date field assertion must be yyyy-MM-dd.';
        }
      }
    }
  }

  return null;
}

export function normalizeTestcaseForApi(tc) {
  const hydrated = hydrateTestcase(tc);
  const unit = hydrated.testcaseType !== 'COMPOSITION';
  const invocations = resolvedInvocations(hydrated).map((step) => normalizeInvocation(step, unit));
  return {
    id: hydrated.id,
    name: hydrated.name,
    testcaseType: unit ? 'UNIT' : 'COMPOSITION',
    orderIndex: hydrated.orderIndex ?? 0,
    hidden: !!hydrated.hidden,
    invocations,
    invocation: invocations[0] || null,
    instances: [],
    assertions: (hydrated.assertions || []).map((a, idx) => ({
      id: a.id,
      invocationId: a.invocationId || invocations[0]?.id || null,
      assertionKind: a.assertionKind,
      fieldId: a.assertionKind === 'FIELD_STATE' ? (a.fieldId || null) : null,
      expectedValue: a.expectedValue?.trim() ? a.expectedValue.trim() : 'null',
      comparisonMode: normalizeComparisonMode(a.comparisonMode || 'EXACT'),
      orderIndex: a.orderIndex ?? idx,
    })),
  };
}

export {
  collectAncestorClassIds,
  namedInstanceMatchesMethodReceiver,
  namedInstanceMatchesParamType,
  callAsOptionsForReceiver,
} from './testcaseAuthoringHeritage';
export {
  IMPLICIT_DEFAULT_PREFIX,
  applyUnitTarget,
  buildMemberCatalog,
  constructorClassId,
  constructorClassName,
  hasRubricClassArgument,
  implicitDefaultConstructorKey,
  implicitDefaultConstructorOptions,
  isConcreteRubricClass,
  isImplicitDefaultConstructor,
  isOrdinaryRubricClassType,
  isRubricClassType,
  isRubricEnumType,
  methodsForContextClass,
  preferredConstructorForClass,
  selectedUnitTarget,
  stepParameters,
  unitMemberBlockedReason,
  unitSelectableGroups,
} from './testcaseAuthoringCatalog';
export {
  displayStepParameters,
  isSyntheticParameterName,
  parameterFieldLabel,
  parameterNamesFromReference,
  parametersForDisplay,
} from './testcaseAuthoringParams';

export function isObjectReturnStep(step, catalog) {
  if (!step) return false;
  if (step.invocationKind === 'CONSTRUCTOR') return Boolean(step.constructorId);
  const method = catalog.methodsById.get(step.methodId);
  if (!method || isVoidReturn(method.returnType)) return false;
  return isOrdinaryRubricClassType(method.returnType, catalog);
}

export function classIdForClassName(className, catalog) {
  if (!className) return null;
  const fromClass = catalog.classIdByName?.get(className);
  if (fromClass) return fromClass;
  const ctor = catalog.constructors.find((item) => item.className === className);
  if (ctor) return ctor.classId;
  const method = catalog.methods.find((item) => item.className === className);
  return method?.classId ?? null;
}

function withExtendsAncestors(rootIds, catalog) {
  const ids = new Set(rootIds.filter(Boolean));
  const extendsMap = catalog.extendsChildrenByParentId || new Map();
  rootIds.filter(Boolean).forEach((rootId) => {
    collectAncestorClassIds(rootId, extendsMap).forEach((id) => ids.add(id));
  });
  return [...ids];
}

function fieldOwnerClassIdsForStep(step, catalog) {
  if (!step) return [];
  if (step.invocationKind === 'CONSTRUCTOR') {
    const classId = constructorClassId(step, catalog);
    return withExtendsAncestors(classId ? [classId] : [], catalog);
  }
  const method = catalog.methodsById.get(step.methodId);
  if (!method) return [];
  if (isOrdinaryRubricClassType(method.returnType, catalog) && !isVoidReturn(method.returnType)) {
    const returnName = coreTypeName(method.returnType);
    const rootId = classIdForClassName(returnName, catalog);
    if (!rootId) return [];
    const ids = new Set([rootId]);
    collectDescendantClassIds(rootId, catalog.childrenByParentId || new Map())
      .forEach((id) => ids.add(id));
    collectAncestorClassIds(rootId, catalog.extendsChildrenByParentId || new Map())
      .forEach((id) => ids.add(id));
    return [...ids];
  }
  if (step.receiverConstructorId) {
    const receiverCtor = catalog.constructorsById.get(step.receiverConstructorId);
    if (receiverCtor?.classId) {
      return withExtendsAncestors([receiverCtor.classId], catalog);
    }
  }
  return withExtendsAncestors(method.classId ? [method.classId] : [], catalog);
}

/** Rubric fields eligible for FIELD_STATE on this step (constructed type, return type, or receiver). */
export function fieldsForStepAssertion(step, catalog) {
  const ownerIds = new Set(fieldOwnerClassIdsForStep(step, catalog));
  if (ownerIds.size === 0) return [];
  return catalog.fields.filter((field) => ownerIds.has(field.classId));
}

export function allowedAssertionKinds(step, catalog, testcaseType = 'UNIT') {
  if (!step) return ['FIELD_STATE', 'EXCEPTION'];
  if (step.invocationKind === 'CONSTRUCTOR') {
    return ['FIELD_STATE', 'EXCEPTION'];
  }
  const method = catalog.methodsById.get(step.methodId);
  if (method && isVoidReturn(method.returnType)) {
    return ['STDOUT', 'FIELD_STATE', 'EXCEPTION'];
  }
  if (isObjectReturnStep(step, catalog)) {
    return ['RETURN_VALUE', 'FIELD_STATE', 'EXCEPTION'];
  }
  return ['RETURN_VALUE', 'STDOUT', 'FIELD_STATE', 'EXCEPTION'];
}

export function namedInstancesBefore(steps, catalog, index) {
  const named = [];
  const used = new Set();
  (steps || []).slice(0, index).forEach((step) => {
    const name = step.instanceName?.trim();
    if (!name || used.has(name)) return;
    if (step.invocationKind === 'CONSTRUCTOR') {
      used.add(name);
      named.push({ name, className: constructorClassName(step, catalog) || '' });
      return;
    }
    const method = catalog.methodsById.get(step.methodId);
    if (method?.isStatic && isOrdinaryRubricClassType(method.returnType, catalog)) {
      used.add(name);
      named.push({ name, className: coreTypeName(method.returnType) });
    }
  });
  return named;
}

export function compositionNameRole(step, catalog) {
  if (!step) return null;
  if (step.invocationKind === 'CONSTRUCTOR') return 'product';
  const method = catalog.methodsById.get(step.methodId);
  if (!method) return null;
  if (method.isStatic) {
    return isOrdinaryRubricClassType(method.returnType, catalog) ? 'product' : null;
  }
  return 'receiver';
}

export function unitTargetKey(step, catalog = null) {
  if (!step) return '';
  if (step.invocationKind === 'CONSTRUCTOR') {
    return step.constructorId ? `CONSTRUCTOR:${step.constructorId}` : '';
  }
  if (!step.methodId) return '';
  if (catalog) {
    const selected = selectedUnitTarget(step, catalog);
    if (selected?.unitKey) return selected.unitKey;
  }
  const method = catalog?.methodsById?.get(step.methodId);
  const contextClassId = step.receiverConstructorId
    ? catalog?.constructorsById?.get(step.receiverConstructorId)?.classId
    : method?.classId;
  if (contextClassId) return `METHOD:${step.methodId}@${contextClassId}`;
  return `METHOD:${step.methodId}`;
}
