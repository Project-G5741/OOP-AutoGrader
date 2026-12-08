import {
  coreTypeName,
  paramSignature,
  parseParamsArray,
  serializeParamsArray,
} from './testcaseAuthoringTypes';
import { buildChildrenByParentId, buildParentsByChildId } from './testcaseAuthoringHeritage';

function declaringTypeKey(declaringTypeId, declaringTypeOptions) {
  const opt = (declaringTypeOptions || []).find((item) => item.id === declaringTypeId);
  return (opt?.name || '').trim().toLowerCase();
}

/** Concrete classes only — excludes interface/enum/annotation shells and abstract classes. */
export function isConcreteRubricClass(cls, declaringTypeOptions = []) {
  if (!cls) return false;
  if (cls.isAbstract) return false;
  const typeKey = declaringTypeKey(cls.declaringTypeId, declaringTypeOptions);
  if (typeKey === 'interface' || typeKey === 'enum' || typeKey === 'annotation') {
    return false;
  }
  return true;
}

export function buildMemberCatalog(
  challenge,
  relationTypeOptions = [],
  declaringTypeOptions = [],
) {
  const classes = challenge?.classes || [];
  const classNames = new Set(classes.map((cls) => cls.name).filter(Boolean));
  const classIdByName = new Map();
  classes.forEach((cls) => {
    if (cls.name) classIdByName.set(cls.name, cls.id);
  });
  const childrenByParentId = buildChildrenByParentId(challenge?.relations, relationTypeOptions);
  const extendsChildrenByParentId = buildChildrenByParentId(
    challenge?.relations,
    relationTypeOptions,
    ['extends'],
  );
  const constructors = [];
  const methods = [];
  const fields = [];
  const noArgClassIds = new Set();

  classes.forEach((cls) => {
    const concreteClass = isConcreteRubricClass(cls, declaringTypeOptions);
    (cls.constructors || []).forEach((ctor) => {
      if (!concreteClass) return;
      const parameters = ctor.parameters || [];
      const isNoArg = parameters.length === 0;
      if (isNoArg) noArgClassIds.add(cls.id);
      constructors.push({
        id: ctor.id,
        classId: cls.id,
        className: cls.name,
        label: `${cls.name}(${paramSignature(parameters)})`,
        parameters,
        isNoArg,
      });
    });
    (cls.methods || []).forEach((method) => {
      if (!concreteClass || method.isAbstract) return;
      const parameters = method.parameters || [];
      methods.push({
        id: method.id,
        classId: cls.id,
        className: cls.name,
        name: method.name,
        label: `${cls.name}.${method.name}(${paramSignature(parameters)})`,
        parameters,
        returnType: method.returnType,
        isStatic: !!method.isStatic,
        isAbstract: false,
      });
    });
    (cls.fields || []).forEach((field) => {
      fields.push({
        id: field.id,
        classId: cls.id,
        className: cls.name,
        name: field.name,
        dataType: field.dataType,
        label: `${cls.name}.${field.name}`,
      });
    });
  });

  const enumClassNames = new Set();
  classes.forEach((cls) => {
    if (!cls.name) return;
    if (declaringTypeKey(cls.declaringTypeId, declaringTypeOptions) === 'enum') {
      enumClassNames.add(cls.name);
    }
  });

  const classNameById = new Map();
  const concreteClasses = [];
  classes.forEach((cls) => {
    if (!cls?.id || !cls.name) return;
    classNameById.set(cls.id, cls.name);
    if (isConcreteRubricClass(cls, declaringTypeOptions)) {
      concreteClasses.push({ id: cls.id, name: cls.name });
    }
  });

  return {
    classNames,
    enumClassNames,
    classIdByName,
    classNameById,
    concreteClasses,
    childrenByParentId,
    extendsChildrenByParentId,
    noArgClassIds,
    constructors,
    methods,
    fields,
    constructorsById: new Map(constructors.map((item) => [item.id, item])),
    methodsById: new Map(methods.map((item) => [item.id, item])),
    fieldsById: new Map(fields.map((item) => [item.id, item])),
  };
}

export function isRubricClassType(typeName, catalog) {
  const core = coreTypeName(typeName);
  return Boolean(core && catalog.classNames.has(core));
}

/** Rubric ENUM type names — constant-name literals, not named instances. */
export function isRubricEnumType(typeName, catalog) {
  const core = coreTypeName(typeName);
  return Boolean(core && catalog?.enumClassNames?.has(core));
}

/** Ordinary (non-enum) rubric class — requires Named instance / equals(). */
export function isOrdinaryRubricClassType(typeName, catalog) {
  return isRubricClassType(typeName, catalog) && !isRubricEnumType(typeName, catalog);
}

export function hasRubricClassArgument(parameters, catalog) {
  return (parameters || []).some((param) => isOrdinaryRubricClassType(param.dataType, catalog));
}

export function unitMemberBlockedReason(target, catalog) {
  if (!target) return null;
  if (hasRubricClassArgument(target.parameters, catalog)) {
    return 'Object arguments belong in Composition.';
  }
  return null;
}

function methodSignatureKey(method) {
  return `${method?.name || ''}|${paramSignature(method?.parameters)}`;
}

/** Ordered Extends chain: context class, then parents toward the root (Object never included). */
function orderedExtendsChain(contextClassId, catalog) {
  if (!contextClassId) return [];
  const parentsByChildId = buildParentsByChildId(catalog.extendsChildrenByParentId || new Map());
  const chain = [contextClassId];
  const seen = new Set([contextClassId]);
  let current = contextClassId;
  while (true) {
    const parents = [...(parentsByChildId.get(current) || [])];
    if (parents.length === 0) break;
    const parentId = parents[0];
    if (seen.has(parentId)) break;
    seen.add(parentId);
    chain.push(parentId);
    current = parentId;
  }
  return chain;
}

/**
 * Concrete non-abstract methods for a context class: own + Extends ancestors.
 * Closer declarations hide farther same-signature ancestors (R6).
 */
export function methodsForContextClass(contextClassId, catalog) {
  if (!contextClassId) return [];
  const seenSignatures = new Set();
  const result = [];
  orderedExtendsChain(contextClassId, catalog).forEach((ownerId) => {
    (catalog.methods || []).forEach((method) => {
      if (method.classId !== ownerId) return;
      const signature = methodSignatureKey(method);
      if (seenSignatures.has(signature)) return;
      seenSignatures.add(signature);
      result.push(method);
    });
  });
  return result;
}

export function preferredConstructorForClass(classId, catalog) {
  const ctors = (catalog.constructors || []).filter((ctor) => ctor.classId === classId);
  if (ctors.length === 0) return null;
  const noArg = ctors.find((ctor) => ctor.isNoArg);
  if (noArg) return noArg;
  return [...ctors].sort((a, b) => (a.parameters?.length || 0) - (b.parameters?.length || 0))[0];
}

/** Unit member options grouped by context class (optgroups). */
export function unitSelectableGroups(catalog) {
  const classes = [...(catalog.concreteClasses || [])].sort((a, b) => a.name.localeCompare(b.name));
  return classes
    .map((cls) => {
      const constructors = (catalog.constructors || [])
        .filter((ctor) => ctor.classId === cls.id)
        .map((ctor) => ({
          ...ctor,
          kind: 'CONSTRUCTOR',
          contextClassId: cls.id,
          contextClassName: cls.name,
          unitKey: `CONSTRUCTOR:${ctor.id}`,
        }))
        .filter((item) => !unitMemberBlockedReason(item, catalog));
      const preferredCtor = preferredConstructorForClass(cls.id, catalog);
      const methods = methodsForContextClass(cls.id, catalog)
        .map((method) => {
          const inherited = method.classId !== cls.id;
          if (inherited && !preferredCtor) return null;
          return {
            ...method,
            kind: 'METHOD',
            contextClassId: cls.id,
            contextClassName: cls.name,
            receiverConstructorId: inherited ? preferredCtor.id : null,
            unitKey: `METHOD:${method.id}@${cls.id}`,
          };
        })
        .filter(Boolean)
        .filter((item) => !unitMemberBlockedReason(item, catalog));
      const items = [...constructors, ...methods];
      if (items.length === 0) return null;
      return { classId: cls.id, className: cls.name, items };
    })
    .filter(Boolean);
}

export function selectedUnitTarget(step, catalog) {
  if (!step) return null;
  if (step.invocationKind === 'CONSTRUCTOR') {
    const ctor = catalog.constructorsById.get(step.constructorId);
    return ctor
      ? {
          ...ctor,
          kind: 'CONSTRUCTOR',
          contextClassId: ctor.classId,
          contextClassName: ctor.className,
          unitKey: `CONSTRUCTOR:${ctor.id}`,
        }
      : null;
  }
  const method = catalog.methodsById.get(step.methodId);
  if (!method) return null;
  let contextClassId = method.classId;
  if (step.receiverConstructorId) {
    const receiverCtor = catalog.constructorsById.get(step.receiverConstructorId);
    if (receiverCtor?.classId) contextClassId = receiverCtor.classId;
  }
  const contextClassName = catalog.classNameById?.get(contextClassId) || method.className;
  return {
    ...method,
    kind: 'METHOD',
    contextClassId,
    contextClassName,
    receiverConstructorId: step.receiverConstructorId || null,
    unitKey: `METHOD:${method.id}@${contextClassId}`,
  };
}

export function applyUnitTarget(step, key, catalog) {
  const raw = String(key || '');
  const colon = raw.indexOf(':');
  const kind = colon >= 0 ? raw.slice(0, colon) : '';
  const rest = colon >= 0 ? raw.slice(colon + 1) : '';
  if (kind === 'CONSTRUCTOR') {
    const id = rest;
    const ctor = catalog.constructorsById.get(id);
    return {
      ...step,
      invocationKind: 'CONSTRUCTOR',
      constructorId: id || null,
      methodId: null,
      instanceName: '',
      receiverConstructorId: null,
      receiverParams: '[]',
      dispatchClassId: null,
      params: serializeParamsArray(parseParamsArray('[]', ctor?.parameters?.length || 0)),
    };
  }
  const at = rest.indexOf('@');
  const id = at >= 0 ? rest.slice(0, at) : rest;
  const contextClassId = at >= 0 ? rest.slice(at + 1) : null;
  const method = catalog.methodsById.get(id);
  const inherited = Boolean(method && contextClassId && method.classId !== contextClassId);
  const preferredCtor = inherited ? preferredConstructorForClass(contextClassId, catalog) : null;
  return {
    ...step,
    invocationKind: 'METHOD',
    methodId: id || null,
    constructorId: null,
    instanceName: '',
    receiverConstructorId: preferredCtor?.id || null,
    receiverParams: preferredCtor
      ? serializeParamsArray(parseParamsArray('[]', preferredCtor.parameters?.length || 0))
      : '[]',
    dispatchClassId: null,
    params: serializeParamsArray(parseParamsArray('[]', method?.parameters?.length || 0)),
  };
}

export const IMPLICIT_DEFAULT_PREFIX = 'default:';

export function implicitDefaultConstructorKey(classId) {
  return `${IMPLICIT_DEFAULT_PREFIX}${classId}`;
}

export function isImplicitDefaultConstructor(step) {
  return step?.invocationKind === 'CONSTRUCTOR' && !step.constructorId && Boolean(step.dispatchClassId);
}

export function implicitDefaultConstructorOptions(catalog) {
  return (catalog?.concreteClasses || []).filter((cls) => !catalog.noArgClassIds?.has(cls.id));
}

export function constructorClassName(step, catalog) {
  if (!step || step.invocationKind !== 'CONSTRUCTOR') return null;
  if (step.constructorId) {
    return catalog.constructorsById.get(step.constructorId)?.className || null;
  }
  return catalog.classNameById?.get(step.dispatchClassId) || null;
}

export function constructorClassId(step, catalog) {
  if (!step || step.invocationKind !== 'CONSTRUCTOR') return null;
  if (step.constructorId) {
    return catalog.constructorsById.get(step.constructorId)?.classId ?? null;
  }
  return step.dispatchClassId || null;
}

export function stepParameters(step, catalog) {
  if (step?.invocationKind === 'CONSTRUCTOR') {
    if (isImplicitDefaultConstructor(step)) return [];
    return catalog.constructorsById.get(step.constructorId)?.parameters || [];
  }
  return catalog.methodsById.get(step.methodId)?.parameters || [];
}
