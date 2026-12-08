import React from 'react';
import MmdRelationsPanel from './MmdRelationsPanel';
import TestcasesPanel from './TestcasesPanel';
import WeightInput from './WeightInput';

export default function ChallengeDetailPanel({
  challenge,
  relationTypeOptions,
  declaringTypeOptions = [],
  onMmdChange,
  activeTab,
  onTabChange,
  labId,
  structureDirty,
  suppressOtLoad = false,
  onToast,
}) {
  if (!challenge) {
    return (
      <div className="flex h-full min-h-[24rem] items-center justify-center rounded-xl border border-dashed border-border text-foreground-secondary">
        Select a problem from the structure sidebar.
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 xl:grid-cols-4">
        <WeightInput
          id={`challenge-weight-${challenge.id}`}
          label="Challenge weight"
          value={challenge.weight}
          onChange={(weight) => onMmdChange({ ...challenge, weight })}
        />
        <WeightInput
          id={`challenge-class-weight-${challenge.id}`}
          label="Class weight"
          value={challenge.classWeight}
          onChange={(classWeight) => onMmdChange({ ...challenge, classWeight })}
        />
        <WeightInput
          id={`challenge-mmd-weight-${challenge.id}`}
          label="MMD weight"
          value={challenge.mmdWeight}
          onChange={(mmdWeight) => onMmdChange({ ...challenge, mmdWeight })}
        />
        <div title="Challenge-level pillar weight. Individual testcases have no scoring weight.">
          <WeightInput
            id={`challenge-testcase-weight-${challenge.id}`}
            label="Operational testcase weight"
            value={challenge.testcaseWeight}
            onChange={(testcaseWeight) => onMmdChange({ ...challenge, testcaseWeight })}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground-secondary sm:col-span-2 xl:col-span-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={challenge.hasMmd !== false}
              onChange={(e) => onMmdChange({ ...challenge, hasMmd: e.target.checked })}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            Requires MMD diagram
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={challenge.hasClass !== false}
              onChange={(e) => onMmdChange({ ...challenge, hasClass: e.target.checked })}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            Requires Declaration Test
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={challenge.hasTestcase !== false}
              onChange={(e) => onMmdChange({ ...challenge, hasTestcase: e.target.checked })}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            Requires Operational Testcase
          </label>
        </div>
      </div>
      <div className="flex gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => onTabChange('mmd')}
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'mmd'
              ? 'border-b-2 border-secondary text-secondary'
              : 'text-foreground-secondary hover:text-foreground-secondary'
          }`}
        >
          MMD Relations
        </button>
        <button
          type="button"
          onClick={() => onTabChange('testcases')}
          className={`px-4 py-2 text-sm font-medium ${
            activeTab === 'testcases'
              ? 'border-b-2 border-secondary text-secondary'
              : 'text-foreground-secondary hover:text-foreground-secondary'
          }`}
        >
          Operational Testcases
        </button>
      </div>

      {activeTab === 'mmd' ? (
        <MmdRelationsPanel
          challenge={challenge}
          relationTypeOptions={relationTypeOptions}
          onChange={onMmdChange}
        />
      ) : (
        <TestcasesPanel
          labId={labId}
          challenge={challenge}
          relationTypeOptions={relationTypeOptions}
          declaringTypeOptions={declaringTypeOptions}
          structureDirty={structureDirty}
          suppressServerLoad={suppressOtLoad}
          onToast={onToast}
        />
      )}
    </div>
  );
}
