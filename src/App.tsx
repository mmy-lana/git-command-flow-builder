import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Card } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { CommandPanel } from './features/flow-builder/components/CommandPanel';
import { TerminalPreview } from './features/flow-builder/components/TerminalPreview';
import { FlowCanvas } from './features/flow-builder/components/FlowCanvas';
import { useFlowStore } from './features/flow-builder/store/flowStore';
import { useGitGraph } from './features/flow-builder/hooks/useGitGraph';
import { generateCustomGitCommands } from './features/flow-builder/utils/gitCommandGenerator';

interface Step {
  title: string;
  description: string;
  options: {
    label: string;
    value: string;
    commands: string[];
    explanation: string;
    visualUpdate: {
      currentBranch: string;
      commits: Array<{ id: string; msg: string; branch: string; isNew?: boolean }>;
      isMerged: boolean;
      mergeTarget?: string;
    };
  }[];
}

const FLOW_STEPS: Step[] = [
  {
    title: "1. Prep & Feature Branching",
    description: "Start by switching to the base branch, updating local history, and establishing a workspace branch.",
    options: [
      {
        label: "Standard Feature Branch (recommended)",
        value: "feat_branch",
        commands: [],
        explanation: "Pulls the latest stable revisions on master before splitting off. This prevents branching off legacy changes.",
        visualUpdate: {
          currentBranch: "feature/branch-sandbox",
          commits: [
            { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
            { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/branch-sandbox", isNew: true }
          ],
          isMerged: false
        }
      },
      {
        label: "Emergency Hotfix Branch",
        value: "hotfix_branch",
        commands: [],
        explanation: "Immediately spins off an hotfix branch from production to implement urgent patches.",
        visualUpdate: {
          currentBranch: "hotfix/branch-sandbox",
          commits: [
            { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
            { id: "8cb12fa", msg: "fix: secure credentials leakage vector", branch: "hotfix/branch-sandbox", isNew: true }
          ],
          isMerged: false
        }
      }
    ]
  },
  {
    title: "2. Working Directory Commits",
    description: "Stage changes and seal them permanently into local revision chunks.",
    options: [
      {
        label: "Atomic commits",
        value: "atomic_commits",
        commands: [],
        explanation: "Saves specific development targets sequentially rather than pushing all modifications inside a huge, single catch-all block.",
        visualUpdate: {
          currentBranch: "feature/branch-sandbox",
          commits: [
            { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
            { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/branch-sandbox" },
            { id: "b3392ea", msg: "feat: progress commit", branch: "feature/branch-sandbox", isNew: true }
          ],
          isMerged: false
        }
      }
    ]
  },
  {
    title: "3. Reconciling Differences",
    description: "Sync base branch advancements and address integration scenarios.",
    options: [
      {
        label: "Standard Merge Flow (Preserve History)",
        value: "merge_reconcile",
        commands: [
          "git checkout main",
          "git merge feature/branch-sandbox --no-ff"
        ],
        explanation: "Integrates the feature branch back to main by initiating a distinct merge commit, retaining the clean record of isolated features.",
        visualUpdate: {
          currentBranch: "main",
          commits: [
            { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
            { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/branch-sandbox" },
            { id: "b3392ea", msg: "feat: progress commit", branch: "feature/branch-sandbox" }
          ],
          isMerged: true,
          mergeTarget: "main"
        }
      }
    ]
  },
  {
    title: "4. Deployment & Pushing",
    description: "Export local tracking trees directly back to external collaboration sources.",
    options: [
      {
        label: "Secure Force-With-Lease Push",
        value: "force_lease_push",
        commands: [
          "git push origin feature/branch-sandbox --force-with-lease"
        ],
        explanation: "Forces the remote tracking branch to update while checking if someone else has pushed changes, avoiding destroying team changes.",
        visualUpdate: {
          currentBranch: "feature/branch-sandbox",
          commits: [
            { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
            { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/branch-sandbox" },
            { id: "b3392ea", msg: "feat: progress commit", branch: "feature/branch-sandbox" }
          ],
          isMerged: false
        }
      }
    ]
  }
];

export default function App() {
  const {
    state,
    setStep,
    setSelection,
    setPreset,
    setCustomBranchName,
    setCustomCommitMsg,
    resetStore
  } = useFlowStore();

  const step = FLOW_STEPS[state.currentStep] || FLOW_STEPS[0];
  const activeSelectionValue = state.selections[state.currentStep] || step.options[0].value;
  const activeOption = step.options.find(opt => opt.value === activeSelectionValue) || step.options[0];

  const generatedCommands = activeOption.commands.length > 0 
    ? activeOption.commands 
    : generateCustomGitCommands(activeSelectionValue, {
        branchName: state.customBranchName,
        commitMsg: state.customCommitMsg
      });

  const visualState = useGitGraph(
    state.currentStep,
    activeOption,
    state.customBranchName,
    state.customCommitMsg
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <Navbar onReset={resetStore} />

      <main className="max-w-7xl mx-auto w-full p-4 md:p-6 lg:p-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Layout presets */}
        <div className="lg:col-span-3">
          <Sidebar activePresetId={state.activePreset} onSelectPreset={setPreset} />
        </div>

        {/* Center Side: Step Wizard and Action Selection */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                {FLOW_STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setStep(idx)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                      idx === state.currentStep
                        ? 'bg-emerald-600 text-white font-bold ring-4 ring-emerald-950/50'
                        : idx < state.currentStep
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400 font-medium">
                Step {state.currentStep + 1} of {FLOW_STEPS.length}
              </span>
            </div>

            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-white mb-2">{step.title}</h2>
              <p className="text-sm text-slate-400">{step.description}</p>
            </div>

            {/* Dynamic Inputs depending on current Step */}
            {state.currentStep === 0 && (
              <div className="mb-6 p-4 bg-slate-900/50 border border-slate-850 rounded-xl">
                <Input
                  label="Customize Branch Name"
                  value={state.customBranchName}
                  onChange={(e) => setCustomBranchName(e.target.value)}
                  placeholder="e.g. auth-system"
                />
              </div>
            )}

            {state.currentStep === 1 && (
              <div className="mb-6 p-4 bg-slate-900/50 border border-slate-850 rounded-xl">
                <Input
                  label="Customize Commit Message"
                  value={state.customCommitMsg}
                  onChange={(e) => setCustomCommitMsg(e.target.value)}
                  placeholder="e.g. implement login API"
                />
              </div>
            )}

            <CommandPanel
              options={step.options}
              selectedValue={activeSelectionValue}
              onSelect={(val) => setSelection(state.currentStep, val)}
            />

            <div className="flex justify-between items-center pt-6 mt-6 border-t border-slate-800/60">
              <Button
                variant="secondary"
                onClick={() => setStep(state.currentStep - 1)}
                disabled={state.currentStep === 0}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
              <Button
                variant={state.currentStep === FLOW_STEPS.length - 1 ? 'primary' : 'secondary'}
                onClick={() => setStep(state.currentStep + 1)}
                disabled={state.currentStep === FLOW_STEPS.length - 1}
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>

          <TerminalPreview
            commands={generatedCommands}
            explanation={activeOption.explanation}
          />
        </div>

        {/* Right Side: Graph Renderer */}
        <div className="lg:col-span-4">
          <FlowCanvas visualState={visualState} />
        </div>
      </main>

      <footer className="border-t border-slate-850 py-4 px-6 text-center text-xs text-slate-500 bg-slate-900/20">
        <div className="max-w-7xl mx-auto">
          Git Command Flow Builder &bull; Built with modular, state-driven structures.
        </div>
      </footer>
    </div>
  );
}