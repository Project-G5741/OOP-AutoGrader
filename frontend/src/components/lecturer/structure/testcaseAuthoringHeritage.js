import { coreTypeName } from './testcaseAuthoringTypes';

/** 'extends' | 'implements' | null — Call-as uses both; FIELD_STATE ancestors use Extends only. */
function heritageRelationKind(relationTypeOption) {
  const name = (relationTypeOption?.name || '').toLowerCase();
  if (name.includes('realiz') || name.includes('implement')) return 'implements';
  if (name.includes('inherit') || name.includes('extend') || name.includes('general')) return 'extends';
  return null;
}

export function buildChildrenByParentId(relations, relationTypeOptions, kinds = null) {
  const allowed = kinds == null ? null : new Set(kinds);
  const childrenByParentId = new Map();
  (relations || []).forEach((relation) => {
    const option = (relationTypeOptions || []).find((item) => item.id === relation.relationTypeId);
    const kind = heritageRelationKind(option);
    if (!kind) return;
    if (allowed && !allowed.has(kind)) return;
    const parentId = relation.targetClassId;
    const childId = relation.sourceClassId;
    if (!parentId || !childId) return;
    if (!childrenByParentId.has(parentId)) childrenByParentId.set(parentId, new Set());
    childrenByParentId.get(parentId).add(childId);
  });
  return childrenByParentId;
}

export function collectDescendantClassIds(rootClassId, childrenByParentId) {
  const descendants = new Set();
  const stack = [...(childrenByParentId.get(rootClassId) || [])];
  while (stack.length > 0) {
    const id = stack.pop();
    if (descendants.has(id)) continue;
    descendants.add(id);
    (childrenByParentId.get(id) || []).forEach((childId) => stack.push(childId));
  }
  return descendants;
}

export function buildParentsByChildId(childrenByParentId) {
  const parentsByChildId = new Map();
  (childrenByParentId || new Map()).forEach((children, parentId) => {
    (children || []).forEach((childId) => {
      if (!parentsByChildId.has(childId)) parentsByChildId.set(childId, new Set());
      parentsByChildId.get(childId).add(parentId);
    });
  });
  return parentsByChildId;
}

/** Extends/Implements ancestors of a class (not including itself). */
export function collectAncestorClassIds(rootClassId, childrenByParentId) {
  const parentsByChildId = buildParentsByChildId(childrenByParentId);
  const ancestors = new Set();
  const stack = [...(parentsByChildId.get(rootClassId) || [])];
  while (stack.length > 0) {
    const id = stack.pop();
    if (ancestors.has(id)) continue;
    ancestors.add(id);
    (parentsByChildId.get(id) || []).forEach((parentId) => stack.push(parentId));
  }
  return ancestors;
}

/** Call-as picker options for a named receiver’s concrete class. */
export function callAsOptionsForReceiver(receiverClassName, catalog) {
  const receiverId = catalog?.classIdByName?.get(receiverClassName);
  if (!receiverId) return [];
  const ancestorIds = collectAncestorClassIds(receiverId, catalog.childrenByParentId || new Map());
  const nameById = new Map();
  (catalog.classIdByName || new Map()).forEach((id, name) => {
    nameById.set(id, name);
  });
  return [...ancestorIds]
    .map((id) => ({ id, name: nameById.get(id) }))
    .filter((option) => option.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** True when an instance’s class is the method’s declaring class or a subclass/implementor. */
export function namedInstanceMatchesMethodReceiver(instanceClassName, methodClassName, catalog) {
  if (!instanceClassName || !methodClassName) return false;
  if (coreTypeName(instanceClassName) === coreTypeName(methodClassName)) return true;
  const methodClassId = catalog?.classIdByName?.get(coreTypeName(methodClassName));
  const instanceClassId = catalog?.classIdByName?.get(coreTypeName(instanceClassName));
  if (!methodClassId || !instanceClassId) return false;
  const descendants = collectDescendantClassIds(
    methodClassId,
    catalog.childrenByParentId || new Map(),
  );
  return descendants.has(instanceClassId);
}

/** Whether a named instance's concrete class can be passed where the parameter type is expected. */
export function namedInstanceMatchesParamType(instanceClassName, paramDataType, catalog) {
  const paramCore = coreTypeName(paramDataType);
  const instanceCore = coreTypeName(instanceClassName);
  if (!paramCore || !instanceCore) return false;
  if (paramCore === instanceCore) return true;
  const paramClassId = catalog?.classIdByName?.get(paramCore);
  const instanceClassId = catalog?.classIdByName?.get(instanceCore);
  if (!paramClassId || !instanceClassId) return false;
  const descendants = collectDescendantClassIds(
    paramClassId,
    catalog.childrenByParentId || new Map(),
  );
  return descendants.has(instanceClassId);
}
