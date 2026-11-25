import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Loader2 } from 'lucide-react';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import ClassDetailPanel from '../components/lecturer/structure/ClassDetailPanel';
import ChallengeDetailPanel from '../components/lecturer/structure/ChallengeDetailPanel';
import SolutionLabSidebar from '../components/lecturer/structure/SolutionLabSidebar';
import StructureTree from '../components/lecturer/structure/StructureTree';
import LabSchedulingPanel from '../components/lecturer/structure/LabSchedulingPanel';
import DatePicker from '../components/ui/DatePicker';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '../components/ui/sidebar';
import { Separator } from '../components/ui/separator';
import { Badge } from '../components/ui/badge';
import { normalizeLabPrefix } from '../components/ui/LabPrefixBadge';
import Combobox from '../components/ui/Combobox';
import { formatLabDeadlineMeta } from '../theme/statusClasses';
import { authHeaders } from '../utils/authHeaders';
import { apiFetch } from '../utils/apiFetch';
import { readFriendlyApiError, toFriendlyError } from '../utils/apiError';
import { formatQualifiedClassName } from '../utils/classNaming';
import { validateLabName } from '../utils/validation';
import { buildSolutionImportFormData, layoutForImportKind, parseSolutionFolder, prefixForImportKind } from '../utils/solutionFolderParse';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8002';

const emptyDraft = (lab) => ({
  id: lab.id,
  name: lab.name,
  termId: lab.termId || null,
  deadlineDate: lab.deadlineDate ?? null,
  studentVisible: lab.studentVisible !== false,
  releaseDate: lab.releaseDate ?? null,
  prefix: normalizeLabPrefix(lab.prefix),
  challenges: [],
});

function cloneDraft(data) {
  return JSON.parse(JSON.stringify(data));
}

function aliasList(values, primary) {
  return Array.isArray(values) && values.length > 0 ? values : [primary ?? ''];
}

function nullableAliasList(values, primary) {
  return Array.isArray(values) && values.length > 0 ? values : [primary ?? null];
}

function normalizeParameterAliases(parameter) {
  const names = aliasList(parameter.names, parameter.name);
  const dataTypes = aliasList(parameter.dataTypes, parameter.dataType);
  return {
    ...parameter,
    names,
    name: names[0],
    dataTypes,
    dataType: dataTypes[0],
  };
}

function normalizeStructureAliases(structure) {
  return {
    ...structure,
    challenges: (structure.challenges || []).map((challenge) => ({
      ...challenge,
      classes: (challenge.classes || []).map((cls) => ({
        ...cls,
        fields: (cls.fields || []).map((field) => {
          const names = aliasList(field.names, field.name);
          const dataTypes = nullableAliasList(field.dataTypes, field.dataType);
          return {
            ...field,
            names,
            name: names[0],
            dataTypes,
            dataType: dataTypes[0],
          };
        }),
        methods: (cls.methods || []).map((method) => {
          const names = aliasList(method.names, method.name);
          const returnTypes = aliasList(method.returnTypes, method.returnType);
          return {
            ...method,
            names,
            name: names[0],
            returnTypes,
            returnType: returnTypes[0],
            parameters: (method.parameters || []).map(normalizeParameterAliases),
          };
        }),
        constructors: (cls.constructors || []).map((constructor) => ({
          ...constructor,
          parameters: (constructor.parameters || []).map(normalizeParameterAliases),
        })),
      })),
    })),
  };
}

function toDateInputValue(value) {
  if (value == null || value === '') return '';
  if (typeof value === 'string') return value.slice(0, 10);
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day] = value;
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  return '';
}

function isValidCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day;
}

function collectNestedDependents(classes, outerClassId, acc = new Set()) {
  (classes || []).forEach((cls) => {
    if (cls.outerClassId === outerClassId && !acc.has(cls.id)) {
      acc.add(cls.id);
      collectNestedDependents(classes, cls.id, acc);
    }
  });
  return acc;
}

export default function SolutionManagement() {
  const showToast = useToast();
  const [labs, setLabs] = useState([]);
  const [scopeOptions, setScopeOptions] = useState([]);
  const [declaringTypeOptions, setDeclaringTypeOptions] = useState([]);
  const [relationTypeOptions, setRelationTypeOptions] = useState([]);
  const [terms, setTerms] = useState([]);
  const [selectedLabId, setSelectedLabId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [expandedChallenges, setExpandedChallenges] = useState({});
  const [selectedClassRef, setSelectedClassRef] = useState(null);
  const [selectedChallengeId, setSelectedChallengeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [structureLoading, setStructureLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showCreateLab, setShowCreateLab] = useState(false);
  const [showCopyLab, setShowCopyLab] = useState(false);
  const [copySourceLabs, setCopySourceLabs] = useState([]);
  const [copySourceLabel, setCopySourceLabel] = useState('');
  const [copySelectedIds, setCopySelectedIds] = useState([]);
  const [copyTargetTermId, setCopyTargetTermId] = useState('');
  const [copyLoading, setCopyLoading] = useState(false);
  const [copySaving, setCopySaving] = useState(false);
  const [newLabName, setNewLabName] = useState('');
  const [newLabTermId, setNewLabTermId] = useState('');
  const [newLabDeadline, setNewLabDeadline] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [pendingLabSwitch, setPendingLabSwitch] = useState(null);
  const [challengeTabById, setChallengeTabById] = useState({});
  const [deadlineInput, setDeadlineInput] = useState('');
  const [deadlineSaving, setDeadlineSaving] = useState(false);
  const [studentVisibleInput, setStudentVisibleInput] = useState(true);
  const [aiEnabledInput, setAiEnabledInput] = useState(false);
  const [prefixSaving, setPrefixSaving] = useState(false);
  const [studentAccessSaving, setStudentAccessSaving] = useState(false);
  const [aiEnabledSaving, setAiEnabledSaving] = useState(false);
  /** Challenge ids replaced by solution import — sent as replacedChallengeIds on Save Lab Structure. */
  const [importReplacedChallengeIds, setImportReplacedChallengeIds] = useState([]);

  const isDirty = useMemo(() => {
    if (!draft || !savedSnapshot) return false;
    return JSON.stringify(draft) !== JSON.stringify(savedSnapshot);
  }, [draft, savedSnapshot]);

  const isDirtyRef = useRef(isDirty);
  const selectedLabIdRef = useRef(null);
  const savingRef = useRef(false);
  const structureCacheRef = useRef({});
  const structureCacheTouchedRef = useRef({});
  const STRUCTURE_CACHE_MAX_LABS = 2;

  const rememberStructureCache = useCallback((labId, entry) => {
    structureCacheRef.current[labId] = entry;
    structureCacheTouchedRef.current[labId] = Date.now();
    const keys = Object.keys(structureCacheRef.current);
    if (keys.length <= STRUCTURE_CACHE_MAX_LABS) {
      return;
    }
    const ordered = keys.sort(
      (a, b) => (structureCacheTouchedRef.current[a] || 0) - (structureCacheTouchedRef.current[b] || 0),
    );
    while (ordered.length > STRUCTURE_CACHE_MAX_LABS) {
      const victim = ordered.shift();
      delete structureCacheRef.current[victim];
      delete structureCacheTouchedRef.current[victim];
    }
  }, []);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    setDeadlineInput(toDateInputValue(savedSnapshot?.deadlineDate));
    setStudentVisibleInput(savedSnapshot?.studentVisible !== false);
    setAiEnabledInput(savedSnapshot?.aiEnabled === true);
  }, [selectedLabId, savedSnapshot?.deadlineDate, savedSnapshot?.studentVisible, savedSnapshot?.aiEnabled]);

  const loadLookups = useCallback(async () => {
    const [scopeRes, declaringRes, relationRes, termsRes] = await Promise.all([
      apiFetch(`${API_BASE}/api/master-data/by-category?category=SCOPE`, { headers: authHeaders() }),
      apiFetch(`${API_BASE}/api/master-data/by-category?category=DECLARING_TYPE`, { headers: authHeaders() }),
      apiFetch(`${API_BASE}/api/master-data/by-category?category=RELATION_TYPE`, { headers: authHeaders() }),
      apiFetch(`${API_BASE}/api/terms/list`, { headers: authHeaders() }),
    ]);
    if (scopeRes.ok) setScopeOptions(await scopeRes.json());
    if (declaringRes.ok) setDeclaringTypeOptions(await declaringRes.json());
    if (relationRes.ok) setRelationTypeOptions(await relationRes.json());
    if (termsRes.ok) setTerms(await termsRes.json());
  }, []);

  const loadLabs = useCallback(async () => {
    const res = await apiFetch(`${API_BASE}/api/labs/list`, { headers: authHeaders() });
    if (!res.ok) throw new Error(await readFriendlyApiError(res, 'read'));
    return res.json();
  }, []);

  const loadStructure = useCallback(async (labId) => {
    const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${labId}/structure`, { headers: authHeaders() });
    if (!res.ok) throw new Error(await readFriendlyApiError(res, 'read'));
    return res.json();
  }, []);

  const applyStructure = useCallback((labId, structure) => {
    const nextDraft = normalizeStructureAliases(cloneDraft(structure));
    nextDraft.challenges = (nextDraft.challenges || []).map((challenge) => ({
      ...challenge,
      relations: challenge.relations || [],
      hasMmd: challenge.hasMmd !== false,
      hasClass: challenge.hasClass !== false,
      hasTestcase: challenge.hasTestcase !== false,
      weight: challenge.weight > 0 ? challenge.weight : 1,
      classWeight: challenge.classWeight > 0 ? challenge.classWeight : 1,
      mmdWeight: challenge.mmdWeight > 0 ? challenge.mmdWeight : 1,
      testcaseWeight: challenge.testcaseWeight > 0 ? challenge.testcaseWeight : 1,
      classes: (challenge.classes || []).map((cls) => ({
        ...cls,
        weight: cls.weight > 0 ? cls.weight : 1,
      })),
    }));
    const snapshot = normalizeStructureAliases(cloneDraft(structure));
    rememberStructureCache(labId, { draft: cloneDraft(nextDraft), snapshot });
    selectedLabIdRef.current = labId;
    setSelectedLabId(labId);
    setDraft(nextDraft);
    setSavedSnapshot(snapshot);
  }, [rememberStructureCache]);

  const discardUnsavedLab = useCallback((labId) => {
    const cached = structureCacheRef.current[labId];
    if (!cached?.snapshot) return;
    const saved = cloneDraft(cached.snapshot);
    cached.draft = cloneDraft(saved);
    setLabs((prev) => prev.map((lab) => (
      String(lab.id) === String(labId)
        ? { ...lab, name: saved.name ?? lab.name }
        : lab
    )));
  }, []);

  const selectLab = useCallback(async (labId, force = false) => {
    if (selectedLabIdRef.current != null && String(labId) === String(selectedLabIdRef.current)) return;
    if (!force && isDirtyRef.current) {
      setPendingLabSwitch(labId);
      return;
    }
    const leavingId = selectedLabIdRef.current;
    const shouldDiscard = Boolean(
      force
      && isDirtyRef.current
      && leavingId != null
      && String(leavingId) !== String(labId),
    );
    setError('');
    setImportReplacedChallengeIds([]);
    setStructureLoading(true);
    const cached = structureCacheRef.current[labId];
    if (cached?.snapshot) {
      structureCacheTouchedRef.current[labId] = Date.now();
      if (shouldDiscard) discardUnsavedLab(leavingId);
      discardUnsavedLab(labId);
      const saved = cloneDraft(cached.snapshot);
      selectedLabIdRef.current = labId;
      setSelectedLabId(labId);
      setDraft(saved);
      setSavedSnapshot(cloneDraft(cached.snapshot));
      setSelectedClassRef(null);
      const challenges = saved.challenges || [];
      setExpandedChallenges(Object.fromEntries(challenges.map((c) => [c.id, true])));
      setSelectedChallengeId(challenges[0]?.id ?? null);
      queueMicrotask(() => {
        setStructureLoading(false);
      });
      return;
    }
    try {
      const structure = await loadStructure(labId);
      if (shouldDiscard) discardUnsavedLab(leavingId);
      applyStructure(labId, structure);
      setSelectedClassRef(null);
      const challenges = structure.challenges || [];
      setExpandedChallenges(Object.fromEntries(challenges.map((c) => [c.id, true])));
      setSelectedChallengeId(challenges[0]?.id ?? null);
    } catch (e) {
      setError(toFriendlyError(e, 'read'));
    } finally {
      setStructureLoading(false);
    }
  }, [loadStructure, applyStructure, discardUnsavedLab]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const { getOrFetchLecturerBootstrap } = await import('../utils/lecturerBootstrapStore');
        const bootstrapJson = async (path) => {
          const response = await apiFetch(`${API_BASE}${path}`, { headers: authHeaders() });
          if (!response.ok) throw new Error(await readFriendlyApiError(response, 'read'));
          return response.json();
        };
        const data = await getOrFetchLecturerBootstrap('projects', bootstrapJson, { fresh: true });
        if (!active) return;
        if (data.scopeOptions) setScopeOptions(data.scopeOptions);
        if (data.declaringTypeOptions) setDeclaringTypeOptions(data.declaringTypeOptions);
        if (data.relationTypeOptions) setRelationTypeOptions(data.relationTypeOptions);
        if (data.terms) setTerms(data.terms);
        const labList = Array.isArray(data.labs) ? data.labs : [];
        setLabs(labList);
        if (data.selectedLabId && data.structure) {
          applyStructure(data.selectedLabId, data.structure);
          setSelectedClassRef(null);
          const challenges = data.structure.challenges || [];
          setExpandedChallenges(Object.fromEntries(challenges.map((c) => [c.id, true])));
          setSelectedChallengeId(challenges[0]?.id ?? null);
        } else if (labList.length > 0) {
          await selectLab(labList[0].id, true);
        }
      } catch (e) {
        if (active) setError(toFriendlyError(e, 'read'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyStructure, selectLab]);

  const selectedClass = useMemo(() => {
    if (!draft || !selectedClassRef) return null;
    const challenge = draft.challenges.find((c) => c.id === selectedClassRef.challengeId);
    return challenge?.classes?.find((cls) => cls.id === selectedClassRef.classId) || null;
  }, [draft, selectedClassRef]);

  const selectedChallengeClasses = useMemo(() => {
    if (!draft || !selectedClassRef) return [];
    const challenge = draft.challenges.find((c) => c.id === selectedClassRef.challengeId);
    return challenge?.classes || [];
  }, [draft, selectedClassRef]);

  const selectedClassChallenge = useMemo(() => {
    if (!draft || !selectedClassRef) return null;
    return draft.challenges.find((c) => c.id === selectedClassRef.challengeId) || null;
  }, [draft, selectedClassRef]);

  const selectedChallenge = useMemo(() => {
    if (!draft || !selectedChallengeId || selectedClassRef) return null;
    return draft.challenges.find((c) => c.id === selectedChallengeId) || null;
  }, [draft, selectedChallengeId, selectedClassRef]);

  const selectedLab = useMemo(
    () => labs.find((lab) => String(lab.id) === String(selectedLabId)) ?? null,
    [labs, selectedLabId],
  );

  const updateSelectedClass = (updatedClass) => {
    if (!draft || !selectedClassRef) return;
    const challenges = draft.challenges.map((challenge) => {
      if (challenge.id !== selectedClassRef.challengeId) return challenge;
      return {
        ...challenge,
        classes: challenge.classes.map((cls) => (cls.id === updatedClass.id ? updatedClass : cls)),
      };
    });
    setDraft({ ...draft, challenges });
  };

  const updateSelectedClassRelations = (relations) => {
    if (!draft || !selectedClassRef) return;
    const challenges = draft.challenges.map((challenge) => {
      if (challenge.id !== selectedClassRef.challengeId) return challenge;
      return { ...challenge, relations };
    });
    setDraft({ ...draft, challenges });
  };

  const updateSelectedChallenge = (updatedChallenge) => {
    if (!draft || !selectedChallengeId) return;
    const challenges = draft.challenges.map((challenge) => (
      challenge.id === updatedChallenge.id ? updatedChallenge : challenge
    ));
    setDraft({ ...draft, challenges });
  };

  const handleSave = async () => {
    if (!draft || !selectedLabId || savingRef.current) return;
    const nameError = validateLabName(draft.name);
    if (nameError) {
      showToast({ message: nameError, type: 'error' });
      return;
    }
    savingRef.current = true;
    setSaving(true);
    showToast(null);
    try {
      const payload = normalizeStructureAliases({
        ...draft,
        name: String(draft.name).trim(),
        replacedChallengeIds: importReplacedChallengeIds,
      });
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/structure`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(await readFriendlyApiError(res, 'save'));
      }
      const saved = await res.json();
      applyStructure(selectedLabId, saved);
      setImportReplacedChallengeIds([]);
      const savedChallenges = saved.challenges || [];
      if (selectedClassRef) {
        const challenge = savedChallenges.find((c) => c.id === selectedClassRef.challengeId);
        const cls = challenge?.classes?.find((c) => c.id === selectedClassRef.classId);
        if (!cls) setSelectedClassRef(null);
      }
      if (selectedChallengeId) {
        const challenge = savedChallenges.find((c) => c.id === selectedChallengeId);
        if (!challenge) setSelectedChallengeId(null);
      }
      setLabs((prev) => prev.map((lab) => (
        lab.id === saved.id ? { ...lab, name: saved.name ?? lab.name } : lab
      )));
      showToast({ message: 'Lab structure saved.', type: 'success' });
    } catch (e) {
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleSolutionImport = async (selection) => {
    if (!selectedLabId || !draft) {
      throw new Error('Select a lab before importing a solution.');
    }
    const importKind = selection.importKind;
    const parsed = parseSolutionFolder(selection.entries || [], {
      layout: layoutForImportKind(importKind),
    });
    if (!parsed.ok) {
      throw new Error(parsed.error || 'Invalid solution folder.');
    }
    const form = buildSolutionImportFormData(parsed.challenges);
    const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/solution-import`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });
    if (!res.ok) {
      throw new Error(await readFriendlyApiError(res, 'solution-import'));
    }
    const data = await res.json();
    const rows = Array.isArray(data.challenges) ? data.challenges : [];
    const existingByNumber = new Map(
      (draft.challenges || []).map((c) => [Number(c.challengeNumber), c]),
    );
    let nextChallenges = [...(draft.challenges || [])];
    const replacedIds = [];
    let added = 0;
    let replaced = 0;
    const skipMessages = [...(parsed.skipped || []).map((s) => s.reason)];

    for (const row of rows) {
      if (row.status !== 'applied' || !row.challenge) {
        if (row.message) {
          skipMessages.push(`challenge_${row.challengeNumber}: ${row.message}`);
        }
        continue;
      }
      const fragment = row.challenge;
      const number = Number(fragment.challengeNumber ?? row.challengeNumber);
      const existing = existingByNumber.get(number);
      if (existing) {
        replacedIds.push(existing.id);
        nextChallenges = nextChallenges.map((c) => (
          c.id === existing.id
            ? {
              ...c,
              classes: fragment.classes || [],
              relations: fragment.relations || [],
              hasMmd: fragment.hasMmd === true,
              hasClass: fragment.hasClass !== false,
              hasTestcase: fragment.hasTestcase !== false,
            }
            : c
        ));
        replaced += 1;
      } else {
        const created = {
          id: fragment.id || crypto.randomUUID(),
          name: fragment.name || `Problem ${number}`,
          challengeNumber: number,
          classes: fragment.classes || [],
          relations: fragment.relations || [],
          hasMmd: fragment.hasMmd === true,
          hasClass: fragment.hasClass !== false,
          hasTestcase: fragment.hasTestcase !== false,
          weight: fragment.weight > 0 ? fragment.weight : 1,
          classWeight: fragment.classWeight > 0 ? fragment.classWeight : 1,
          mmdWeight: fragment.mmdWeight > 0 ? fragment.mmdWeight : 1,
          testcaseWeight: fragment.testcaseWeight > 0 ? fragment.testcaseWeight : 1,
        };
        nextChallenges = [...nextChallenges, created];
        existingByNumber.set(number, created);
        added += 1;
      }
    }

    nextChallenges = nextChallenges.sort(
      (a, b) => (a.challengeNumber ?? 0) - (b.challengeNumber ?? 0),
    );
    const nextDraft = { ...draft, challenges: nextChallenges };
    setDraft(nextDraft);
    if (replacedIds.length > 0) {
      setImportReplacedChallengeIds((prev) => Array.from(new Set([...prev, ...replacedIds])));
    }

    const parts = [];
    if (added) parts.push(`added ${added}`);
    if (replaced) parts.push(`replaced ${replaced}`);
    if (skipMessages.length) parts.push(`skipped ${skipMessages.length}`);
    const summary = parts.length
      ? `Import complete: ${parts.join(', ')}.`
      : 'Import complete: no challenges applied.';
    showToast({
      message: summary,
      type: skipMessages.length && !(added || replaced) ? 'warning' : 'success',
    });
    if (skipMessages.length > 0) {
      const detail = skipMessages.slice(0, 3).join(' · ');
      const more = skipMessages.length > 3 ? ` (+${skipMessages.length - 3} more)` : '';
      showToast({ message: detail + more, type: 'warning' });
    }
  };

  const handleCreateLab = async () => {
    if (!newLabName.trim() || !newLabTermId) return;
    const nameError = validateLabName(newLabName);
    if (nameError) {
      showToast({ message: nameError, type: 'error' });
      return;
    }
    const body = { name: newLabName.trim(), termId: newLabTermId };
    if (newLabDeadline) body.deadlineDate = newLabDeadline;
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/create`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'save'));
      const created = await res.json();
      setLabs((prev) => [...prev, { id: created.id, name: created.name }]);
      setShowCreateLab(false);
      setNewLabName('');
      setNewLabTermId('');
      setNewLabDeadline('');
      await selectLab(created.id, true);
      showToast({ message: 'Saved successfully.', type: 'success' });
    } catch (e) {
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
    }
  };

  const openCreateLab = () => {
    const currentTerm = terms.find((term) => term.current);
    setNewLabName('');
    setNewLabTermId(currentTerm?.id ? String(currentTerm.id) : '');
    setNewLabDeadline(currentTerm?.endDate ?? '');
    setShowCreateLab(true);
  };

  const openCopyLab = async () => {
    setShowCopyLab(true);
    setCopySelectedIds([]);
    setCopyLoading(true);
    const currentTerm = terms.find((term) => term.current);
    setCopyTargetTermId(currentTerm?.id ? String(currentTerm.id) : '');
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/clone-sources`, { headers: authHeaders() });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'read'));
      const data = await res.json();
      setCopySourceLabel(data?.sourceTerm?.label || '');
      setCopySourceLabs(Array.isArray(data?.labs) ? data.labs : []);
    } catch (e) {
      setCopySourceLabs([]);
      setCopySourceLabel('');
      showToast({ message: toFriendlyError(e, 'read'), type: 'error' });
    } finally {
      setCopyLoading(false);
    }
  };

  const toggleCopySelected = (labId) => {
    const key = String(labId);
    setCopySelectedIds((prev) => (
      prev.includes(key) ? prev.filter((id) => id !== key) : [...prev, key]
    ));
  };

  const handleCopyLabs = async () => {
    if (!copyTargetTermId || copySelectedIds.length === 0) return;
    setCopySaving(true);
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/clone`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          sourceLabIds: copySelectedIds,
          targetTermId: copyTargetTermId,
        }),
      });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'save'));
      const data = await res.json();
      const created = Array.isArray(data?.created) ? data.created : [];
      const errors = Array.isArray(data?.errors) ? data.errors : [];
      const currentTerm = terms.find((term) => term.current);
      const targetIsCurrent = currentTerm && String(currentTerm.id) === String(copyTargetTermId);
      if (targetIsCurrent && created.length > 0) {
        setLabs((prev) => {
          const existing = new Set(prev.map((lab) => String(lab.id)));
          const additions = created
            .filter((lab) => lab?.id && !existing.has(String(lab.id)))
            .map((lab) => ({ id: lab.id, name: lab.name }));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
        if (created[0]?.id) {
          await selectLab(created[0].id, true);
        }
      }
      setShowCopyLab(false);
      if (errors.length > 0) {
        showToast({
          message: `Copied ${created.length} lab(s). ${errors.length} failed.`,
          type: 'error',
        });
      } else {
        showToast({
          message: created.length === 1 ? 'Lab copied.' : `${created.length} labs copied.`,
          type: 'success',
        });
      }
    } catch (e) {
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
    } finally {
      setCopySaving(false);
    }
  };

  const applyDeadlineToSelectedLab = (labId, deadlineDate) => {
    const normalized = toDateInputValue(deadlineDate) || null;
    setDraft((prev) => (prev ? { ...prev, deadlineDate: normalized } : prev));
    setSavedSnapshot((prev) => (prev ? { ...prev, deadlineDate: normalized } : prev));
    setLabs((prev) => prev.map((lab) => (
      lab.id === labId ? { ...lab, deadlineDate: normalized } : lab
    )));
    const cached = structureCacheRef.current[labId];
    if (cached) {
      cached.draft = { ...cached.draft, deadlineDate: normalized };
      cached.snapshot = { ...cached.snapshot, deadlineDate: normalized };
    }
  };

  const applyStudentAccessToSelectedLab = (labId, studentVisible) => {
    const patch = { studentVisible };
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setSavedSnapshot((prev) => (prev ? { ...prev, ...patch } : prev));
    setLabs((prev) => prev.map((lab) => (
      lab.id === labId ? { ...lab, ...patch } : lab
    )));
    const cached = structureCacheRef.current[labId];
    if (cached) {
      cached.draft = { ...cached.draft, ...patch };
      cached.snapshot = { ...cached.snapshot, ...patch };
    }
  };

  const handleStudentAccessSave = async () => {
    if (!selectedLabId || studentAccessSaving) return;
    const nextVisible = studentVisibleInput;
    const previousVisible = savedSnapshot?.studentVisible !== false;
    setStudentAccessSaving(true);
    applyStudentAccessToSelectedLab(selectedLabId, nextVisible);
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/student-access`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ studentVisible: nextVisible }),
      });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'save'));
      const updated = await res.json();
      applyStudentAccessToSelectedLab(selectedLabId, updated.studentVisible !== false);
      setStudentVisibleInput(updated.studentVisible !== false);
      showToast({
        message: nextVisible
          ? `${draft?.name || 'Lab'} is visible to students.`
          : `${draft?.name || 'Lab'} is hidden from students.`,
        type: 'success',
      });
    } catch (e) {
      applyStudentAccessToSelectedLab(selectedLabId, previousVisible);
      setStudentVisibleInput(previousVisible);
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
    } finally {
      setStudentAccessSaving(false);
    }
  };

  const applyPrefixToSelectedLab = (labId, prefix) => {
    const patch = { prefix: normalizeLabPrefix(prefix) };
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setSavedSnapshot((prev) => (prev ? { ...prev, ...patch } : prev));
    setLabs((prev) => prev.map((lab) => (
      lab.id === labId ? { ...lab, ...patch } : lab
    )));
    const cached = structureCacheRef.current[labId];
    if (cached) {
      cached.draft = { ...cached.draft, ...patch };
      cached.snapshot = { ...cached.snapshot, ...patch };
    }
  };

  const handlePrefixChange = async (nextRaw) => {
    if (!selectedLabId || prefixSaving) return false;
    const nextPrefix = normalizeLabPrefix(nextRaw);
    const previousPrefix = normalizeLabPrefix(savedSnapshot?.prefix);
    if (nextPrefix === previousPrefix) return true;
    setPrefixSaving(true);
    applyPrefixToSelectedLab(selectedLabId, nextPrefix);
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/prefix`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefix: nextPrefix }),
      });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'save'));
      const updated = await res.json();
      const savedPrefix = normalizeLabPrefix(updated.prefix);
      applyPrefixToSelectedLab(selectedLabId, savedPrefix);
      const labLabel = draft?.name || 'Lab';
      let message = `${labLabel} is Official and counts in Score Total.`;
      if (savedPrefix === 'Practice') {
        message = `${labLabel} is Practice. It stays on Score but is left out of Total.`;
      } else if (savedPrefix === 'Midterm') {
        message = `${labLabel} is Midterm (flat uploads). It stays on Score but is left out of Total.`;
      } else if (savedPrefix === 'Final') {
        message = `${labLabel} is Final (flat uploads). It stays on Score but is left out of Total.`;
      }
      showToast({ message, type: 'success' });
      return true;
    } catch (e) {
      applyPrefixToSelectedLab(selectedLabId, previousPrefix);
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
      return false;
    } finally {
      setPrefixSaving(false);
    }
  };

  const handleImportKindChange = async (importKind) => handlePrefixChange(prefixForImportKind(importKind));

  const applyAiEnabledToSelectedLab = (labId, aiEnabled) => {
    const patch = { aiEnabled: aiEnabled === true };
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setSavedSnapshot((prev) => (prev ? { ...prev, ...patch } : prev));
    setLabs((prev) => prev.map((lab) => (
      lab.id === labId ? { ...lab, ...patch } : lab
    )));
    const cached = structureCacheRef.current[labId];
    if (cached) {
      cached.draft = { ...cached.draft, ...patch };
      cached.snapshot = { ...cached.snapshot, ...patch };
    }
  };

  const handleAiEnabledChange = async (nextEnabled) => {
    if (!selectedLabId || aiEnabledSaving) return;
    const previous = savedSnapshot?.aiEnabled === true;
    setAiEnabledInput(nextEnabled);
    setAiEnabledSaving(true);
    applyAiEnabledToSelectedLab(selectedLabId, nextEnabled);
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/ai-enabled`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ aiEnabled: nextEnabled }),
      });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'save'));
      const updated = await res.json();
      const saved = updated.aiEnabled === true;
      applyAiEnabledToSelectedLab(selectedLabId, saved);
      setAiEnabledInput(saved);
      showToast({
        message: saved
          ? `${draft?.name || 'Lab'} AI Learning Assistant is on.`
          : `${draft?.name || 'Lab'} AI Learning Assistant is off.`,
        type: 'success',
      });
    } catch (e) {
      applyAiEnabledToSelectedLab(selectedLabId, previous);
      setAiEnabledInput(previous);
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
    } finally {
      setAiEnabledSaving(false);
    }
  };

  const handleSaveScheduling = async () => {
    const accessDirty = studentVisibleInput !== (savedSnapshot?.studentVisible !== false);
    const deadlineDirty = (deadlineInput || '') !== (
      savedSnapshot?.deadlineDate ? String(savedSnapshot.deadlineDate).slice(0, 10) : ''
    );
    if (accessDirty) await handleStudentAccessSave();
    if (deadlineDirty) await handleDeadlineChange(deadlineInput || null);
  };

  const handleDeadlineChange = async (deadlineDate) => {
    if (!selectedLabId || deadlineSaving) return;
    const nextDeadline = toDateInputValue(deadlineDate) || null;
    if (nextDeadline && !isValidCalendarDate(nextDeadline)) {
      showToast({
        message: 'That day does not exist. Pick a valid date from the calendar, then save.',
        type: 'error',
      });
      return;
    }
    if (deadlineDate !== null && !nextDeadline) {
      showToast({
        message: 'Pick a valid date from the calendar, then click Save deadline.',
        type: 'error',
      });
      return;
    }
    const previousDeadline = toDateInputValue(savedSnapshot?.deadlineDate) || null;
    setDeadlineSaving(true);
    applyDeadlineToSelectedLab(selectedLabId, nextDeadline);
    setDeadlineInput(nextDeadline ?? '');
    try {
      const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/deadline`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ deadlineDate: nextDeadline }),
      });
      if (!res.ok) throw new Error(await readFriendlyApiError(res, 'save'));
      const updated = await res.json();
      const savedDeadline = updated.deadlineDate ?? null;
      applyDeadlineToSelectedLab(selectedLabId, savedDeadline);
      setDeadlineInput(savedDeadline ?? '');
      showToast({
        message: savedDeadline
          ? `${draft?.name || 'Lab'} deadline saved.`
          : `${draft?.name || 'Lab'} deadline cleared.`,
        type: 'success',
      });
    } catch (e) {
      applyDeadlineToSelectedLab(selectedLabId, previousDeadline);
      setDeadlineInput(previousDeadline ?? '');
      showToast({ message: toFriendlyError(e, 'save'), type: 'error' });
    } finally {
      setDeadlineSaving(false);
    }
  };

  const handleDownloadLabPracticePack = async () => {
    if (!selectedLabId) return;
    try {
      const response = await apiFetch(`${API_BASE}/api/lecturer/labs/${selectedLabId}/desktop-pack`, {
        headers: authHeaders(),
      });
      if (!response.ok) {
        throw new Error(await readFriendlyApiError(response, 'download'));
      }
      const disposition = response.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const labName = labs.find((l) => l.id === selectedLabId)?.name || draft?.name || 'lab';
      const fallback = `Rubric_${labName}.agpack`;
      const filename = match?.[1] || fallback;
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      showToast({ message: 'Lab practice pack downloaded.', type: 'success' });
    } catch (e) {
      showToast({ message: toFriendlyError(e, 'download'), type: 'error' });
    }
  };

  const runDelete = async () => {
    if (!confirmDelete) return;
    const { type, labId, challengeId, classId } = confirmDelete;
    try {
      if (type === 'lab') {
        const res = await apiFetch(`${API_BASE}/api/lecturer/labs/${labId}`, { method: 'DELETE', headers: authHeaders() });
        if (!res.ok) throw new Error(await readFriendlyApiError(res, 'delete'));
        const remaining = labs.filter((l) => l.id !== labId);
        setLabs(remaining);
        if (selectedLabId === labId) {
          setDraft(null);
          setSavedSnapshot(null);
          setSelectedLabId(null);
          if (remaining[0]) await selectLab(remaining[0].id, true);
        }
        showToast({ message: 'Deleted successfully.', type: 'success' });
      } else if (type === 'challenge') {
        setDraft({
          ...draft,
          challenges: draft.challenges.filter((c) => c.id !== challengeId),
        });
        if (selectedClassRef?.challengeId === challengeId) setSelectedClassRef(null);
        if (selectedChallengeId === challengeId) setSelectedChallengeId(null);
        showToast({ message: 'Removed. Save lab structure to keep this change.', type: 'success' });
      } else if (type === 'class') {
        const challenge = draft.challenges.find((c) => c.id === challengeId);
        const nestedIds = collectNestedDependents(challenge?.classes || [], classId);
        nestedIds.add(classId);
        setDraft({
          ...draft,
          challenges: draft.challenges.map((c) => (
            c.id === challengeId
              ? {
                  ...c,
                  classes: c.classes.filter((cls) => !nestedIds.has(cls.id)),
                  relations: (c.relations || []).filter(
                    (rel) => !nestedIds.has(rel.sourceClassId) && !nestedIds.has(rel.targetClassId),
                  ),
                }
              : c
          )),
        });
        if (selectedClassRef?.classId && nestedIds.has(selectedClassRef.classId)) setSelectedClassRef(null);
        showToast({ message: 'Removed. Save lab structure to keep this change.', type: 'success' });
      }
      setConfirmDelete(null);
    } catch (e) {
      showToast({ message: toFriendlyError(e, 'delete'), type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-foreground-secondary">Loading data...</p>
        </div>
      </div>
    );
  }

  const accessBadge = savedSnapshot?.studentVisible === false
    ? { variant: 'destructive', label: 'Hidden' }
    : { variant: 'default', label: 'Live' };

  return (
    <SidebarProvider>
      <SolutionLabSidebar
        labs={labs}
        selectedLabId={selectedLabId}
        onSelectLab={(labId) => selectLab(labId)}
        onAddLab={openCreateLab}
        onCopyLab={openCopyLab}
        onDeleteLab={(labId) => setConfirmDelete({ type: 'lab', labId })}
      />
      <SidebarInset className="relative flex min-h-0 flex-1 flex-col">
        {structureLoading && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-surface/40 backdrop-blur-[2px]"
            aria-busy="true"
            aria-label="Loading lab"
          >
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
        <header className="flex min-h-16 shrink-0 items-center gap-2 border-b border-border bg-surface px-4 py-2">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="min-w-0 flex-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {selectedLab?.name ?? 'Select a lab'}
              </p>
            </div>
            {selectedLab && (
              <p className="truncate text-xs text-foreground-muted">
                {formatLabDeadlineMeta(selectedLab, { withUrgencyHint: false })}
              </p>
            )}
          </div>
          {selectedLab && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleDownloadLabPracticePack}
                disabled={structureLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-50"
                title="Single-lab offline practice pack for students"
              >
                <Download className="h-3.5 w-3.5" />
                Practice pack
              </button>
              <Badge variant={accessBadge.variant}>{accessBadge.label}</Badge>
              {savedSnapshot && (
                <Badge variant="outline">{normalizeLabPrefix(savedSnapshot.prefix)}</Badge>
              )}
              {savedSnapshot?.deadlineDate && (
                <Badge variant="outline">Deadline set</Badge>
              )}
            </div>
          )}
        </header>

        <div
          key={selectedLabId ?? 'none'}
          className={`flex flex-1 flex-col gap-4 p-4 sm:p-6 ${!structureLoading ? 'animate-panel-in' : ''}`}
        >
          {error && (
            <div className="rounded-lg border border-error bg-error-bg px-4 py-3 text-sm text-error-text">
              {error}
            </div>
          )}

          {draft && (
            <LabSchedulingPanel
              compact
              labName={draft.name}
              savedStudentVisible={savedSnapshot?.studentVisible !== false}
              savedDeadlineDate={savedSnapshot?.deadlineDate}
              savedLabPrefix={savedSnapshot?.prefix}
              savedAiEnabled={savedSnapshot?.aiEnabled === true}
              studentVisible={studentVisibleInput}
              deadlineDate={deadlineInput}
              aiEnabled={aiEnabledInput}
              studentAccessSaving={studentAccessSaving}
              deadlineSaving={deadlineSaving}
              prefixSaving={prefixSaving}
              aiEnabledSaving={aiEnabledSaving}
              structureLoading={structureLoading}
              onStudentVisibleChange={setStudentVisibleInput}
              onDeadlineChange={setDeadlineInput}
              onAiEnabledChange={handleAiEnabledChange}
              onSaveScheduling={handleSaveScheduling}
              onImportKindChange={handleImportKindChange}
              onSolutionImport={handleSolutionImport}
            />
          )}

          <div className="relative flex flex-col gap-4 lg:flex-row">
            {structureLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-surface/80 backdrop-blur-[2px]">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            )}
            <StructureTree
              draft={draft}
              expandedChallenges={expandedChallenges}
              selectedChallengeId={selectedChallengeId}
              selectedClassId={selectedClassRef?.classId}
              onToggleChallenge={(challengeId) => setExpandedChallenges((prev) => ({ ...prev, [challengeId]: !prev[challengeId] }))}
              onSelectChallenge={(challengeId) => {
                setSelectedChallengeId(challengeId);
                setSelectedClassRef(null);
                setExpandedChallenges((prev) => ({ ...prev, [challengeId]: true }));
              }}
              onSelectClass={(challengeId, classId) => {
                setSelectedClassRef({ challengeId, classId });
                setSelectedChallengeId(challengeId);
              }}
              onRenameLab={(name) => {
                if (!draft || !selectedLabId) return;
                setDraft({ ...draft, name });
                setLabs((prev) => prev.map((lab) => (
                  lab.id === selectedLabId ? { ...lab, name } : lab
                )));
              }}
              onRenameChallenge={(challengeId, name) => {
                if (!draft) return;
                setDraft({
                  ...draft,
                  challenges: draft.challenges.map((c) => (
                    c.id === challengeId ? { ...c, name } : c
                  )),
                });
              }}
              onAddChallenge={() => {
                if (!draft) return;
                const nextNumber = (draft.challenges || []).reduce(
                  (max, c) => Math.max(max, c.challengeNumber ?? 0),
                  0,
                ) + 1;
                const challenge = {
                  id: crypto.randomUUID(),
                  name: `Problem ${nextNumber}`,
                  challengeNumber: nextNumber,
                  classes: [],
                  relations: [],
                  hasMmd: true,
                  hasClass: true,
                  hasTestcase: true,
                  weight: 1,
                  classWeight: 1,
                  mmdWeight: 1,
                  testcaseWeight: 1,
                };
                setDraft({ ...draft, challenges: [...(draft.challenges || []), challenge] });
                setExpandedChallenges((prev) => ({ ...prev, [challenge.id]: true }));
              }}
              onAddClass={(challengeId) => {
                const cls = {
                  id: crypto.randomUUID(),
                  name: 'NewClass',
                  scopeId: scopeOptions[0]?.id,
                  declaringTypeId: declaringTypeOptions[0]?.id,
                  isAbstract: false,
                  isStatic: false,
                  fields: [],
                  methods: [],
                  constructors: [],
                  weight: 1,
                };
                setDraft({
                  ...draft,
                  challenges: draft.challenges.map((c) => (
                    c.id === challengeId ? { ...c, classes: [...(c.classes || []), cls] } : c
                  )),
                });
                setSelectedClassRef({ challengeId, classId: cls.id });
                setExpandedChallenges((prev) => ({ ...prev, [challengeId]: true }));
              }}
              onDeleteChallenge={(challengeId) => setConfirmDelete({ type: 'challenge', challengeId })}
              formatClassLabel={formatQualifiedClassName}
              onDeleteClass={(challengeId, classId) => {
                const challenge = draft?.challenges?.find((c) => c.id === challengeId);
                const nestedIds = collectNestedDependents(challenge?.classes || [], classId);
                const nestedNames = (challenge?.classes || [])
                  .filter((cls) => nestedIds.has(cls.id))
                  .map((cls) => formatQualifiedClassName(cls, challenge?.classes));
                setConfirmDelete({ type: 'class', challengeId, classId, nestedNames });
              }}
            />

            <div className="min-w-0 flex-1">
              {selectedClass ? (
                <ClassDetailPanel
                  classData={selectedClass}
                  challengeClasses={selectedChallengeClasses}
                  scopeOptions={scopeOptions}
                  declaringTypeOptions={declaringTypeOptions}
                  relationTypeOptions={relationTypeOptions}
                  relations={selectedClassChallenge?.relations || []}
                  onChange={updateSelectedClass}
                  onRelationsChange={updateSelectedClassRelations}
                />
              ) : (
                <ChallengeDetailPanel
                  challenge={selectedChallenge}
                  relationTypeOptions={relationTypeOptions}
                  declaringTypeOptions={declaringTypeOptions}
                  onMmdChange={updateSelectedChallenge}
                  activeTab={challengeTabById[selectedChallengeId] || 'mmd'}
                  onTabChange={(tab) => {
                    if (selectedChallengeId) {
                      setChallengeTabById((prev) => ({ ...prev, [selectedChallengeId]: tab }));
                    }
                  }}
                  labId={selectedLabId}
                  structureDirty={isDirty}
                  suppressOtLoad={
                    Boolean(selectedChallengeId) && (
                      importReplacedChallengeIds.includes(selectedChallengeId)
                      || !(savedSnapshot?.challenges || []).some(
                        (c) => c.id === selectedChallengeId,
                      )
                    )
                  }
                  onToast={showToast}
                />
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!isDirty || saving || !draft || structureLoading}
              onClick={handleSave}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Save Lab Structure
            </button>
          </div>
        </div>
      </SidebarInset>

      {showCreateLab && (
        <Modal onClose={() => setShowCreateLab(false)}>
          <h3 className="mb-4 text-lg font-semibold text-foreground">Create Lab</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs text-foreground-muted">Lab name</label>
              <input
                className="w-full rounded-lg border border-border bg-surface-secondary px-3 py-2 text-sm dark:text-white"
                value={newLabName}
                maxLength={50}
                onChange={(e) => setNewLabName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-foreground-muted">Quarter</label>
              <Combobox
                aria-label="Quarter"
                allowEmpty
                emptyLabel="Select quarter"
                placeholder="Select quarter"
                className="w-full min-w-0"
                value={newLabTermId}
                options={terms.map((term) => ({
                  value: String(term.id),
                  label: term.label,
                }))}
                onChange={(termId) => {
                  setNewLabTermId(termId);
                  const term = terms.find((t) => String(t.id) === String(termId));
                  setNewLabDeadline(term?.endDate ?? '');
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-foreground-muted">Deadline (optional)</label>
              <DatePicker
                className="w-full bg-surface-secondary"
                value={newLabDeadline}
                placeholder="Select Date..."
                onChange={setNewLabDeadline}
              />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleCreateLab} className="rounded-lg bg-primary px-4 py-2 text-sm text-white">Create</button>
              <button type="button" onClick={() => setShowCreateLab(false)} className="rounded-lg border border-border px-4 py-2 text-sm">Cancel</button>
            </div>
          </div>
        </Modal>
      )}

      {showCopyLab && (
        <Modal onClose={() => setShowCopyLab(false)} showClose={false}>
          <h3 className="mb-4 text-lg font-semibold text-foreground">Copy lab</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs text-foreground-muted">Target quarter</label>
              <Combobox
                aria-label="Target quarter"
                allowEmpty
                emptyLabel="Select quarter"
                placeholder="Select quarter"
                className="w-full min-w-0"
                value={copyTargetTermId}
                options={terms.map((term) => ({
                  value: String(term.id),
                  label: term.label,
                }))}
                onChange={setCopyTargetTermId}
              />
            </div>
            <div>
              <p className="mb-1 text-xs text-foreground-muted">
                Source{copySourceLabel ? `: ${copySourceLabel}` : ''}
              </p>
              {copyLoading ? (
                <p className="text-sm text-foreground-muted">Loading labs…</p>
              ) : copySourceLabs.length === 0 ? (
                <p className="text-sm text-foreground-muted">No labs available from the previous current quarter.</p>
              ) : (
                <ul className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-border bg-surface-secondary p-3">
                  {copySourceLabs.map((lab) => {
                    const checked = copySelectedIds.includes(String(lab.id));
                    return (
                      <li key={lab.id}>
                        <label className="flex items-center gap-2 text-sm text-foreground">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCopySelected(lab.id)}
                          />
                          <span>{lab.name}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={copySaving || !copyTargetTermId || copySelectedIds.length === 0}
                onClick={handleCopyLabs}
                className="rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copySaving ? 'Copying…' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => setShowCopyLab(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {pendingLabSwitch != null && (
        <Modal onClose={() => setPendingLabSwitch(null)} showClose={false}>
          <h3 className="mb-3 text-lg font-semibold text-foreground">Unsaved changes</h3>
          <p className="mb-4 text-sm text-foreground-secondary">
            You have unsaved changes. Discard them and switch labs?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingLabSwitch(null)}
              className="rounded-lg border border-border px-4 py-2 text-sm text-foreground-secondary hover:bg-surface-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const nextLabId = pendingLabSwitch;
                setPendingLabSwitch(null);
                if (nextLabId != null) selectLab(nextLabId, true);
              }}
              className="rounded-lg bg-error px-4 py-2 text-sm font-medium text-white hover:bg-error-hover"
            >
              OK
            </button>
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <Modal onClose={() => setConfirmDelete(null)}>
          <h3 className="mb-3 text-lg font-semibold text-foreground">Confirm delete</h3>
          <p className="mb-4 text-sm text-foreground-secondary">
            This will remove the selected item from the lab structure
            {confirmDelete.type === 'lab' ? ' and delete all problems, classes, and related grading references after save.' : '.'}
            {confirmDelete.type === 'class' && confirmDelete.nestedNames?.length > 0 && (
              <>
                {' '}Nested classes that will also be removed:
                {' '}
                <span className="font-medium text-foreground">{confirmDelete.nestedNames.join(', ')}</span>.
              </>
            )}
            {' '}Student submission data may be orphaned. Continue?
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={runDelete} className="rounded-lg bg-error px-4 py-2 text-sm text-white hover:bg-error-hover">Delete</button>
            <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-lg border border-border px-4 py-2 text-sm">Cancel</button>
          </div>
        </Modal>
      )}
    </SidebarProvider>
  );
}
