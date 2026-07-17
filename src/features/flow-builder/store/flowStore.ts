import { useLocalStorage } from '../../../hooks/useLocalStorage';

export interface FlowState {
  currentStep: number;
  selections: Record<number, string>;
  activePreset: string;
  customBranchName: string;
  customCommitMsg: string;
}

const INITIAL_STATE: FlowState = {
  currentStep: 0,
  selections: { 0: 'feat_branch', 1: 'atomic_commits', 2: 'merge_reconcile', 3: 'force_lease_push' },
  activePreset: 'feat',
  customBranchName: 'auth-system',
  customCommitMsg: 'implement JWT verification',
};

export function useFlowStore() {
  const [state, setState] = useLocalStorage<FlowState>('git_flow_builder_state', INITIAL_STATE);

  const setStep = (step: number) => setState(prev => ({ ...prev, currentStep: step }));
  const setSelection = (stepIdx: number, val: string) =>
    setState(prev => ({
      ...prev,
      selections: { ...prev.selections, [stepIdx]: val }
    }));
  const setPreset = (presetId: string) => setState(prev => ({ ...prev, activePreset: presetId }));
  const setCustomBranchName = (val: string) => setState(prev => ({ ...prev, customBranchName: val }));
  const setCustomCommitMsg = (val: string) => setState(prev => ({ ...prev, customCommitMsg: val }));

  const resetStore = () => setState(INITIAL_STATE);

  return {
    state,
    setStep,
    setSelection,
    setPreset,
    setCustomBranchName,
    setCustomCommitMsg,
    resetStore
  };
}