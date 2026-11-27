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
import { replaceCommandPlaceholders } from './features/flow-builder/utils/gitCommandGenerator';
import { FLOW_PRESETS_DATA } from './utils/flowPresets';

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

  const activeSteps = FLOW_PRESETS_DATA[state.activePreset] || FLOW_PRESETS_DATA['feat'];
  const step = activeSteps[state.currentStep] || activeSteps[0];
  const activeSelectionValue = state.selections[state.currentStep] || step.options[0].value;
  const activeOption = step.options.find(opt => opt.value === activeSelectionValue) || step.options[0];

  const generatedCommands = replaceCommandPlaceholders(
    activeOption.commands,
    state.customBranchName,
    state.customCommitMsg
  );

  const visualState = useGitGraph(
    state.currentStep,
    activeOption,
    state.customBranchName,
    state.customCommitMsg
  );

  const handleSelectPreset = (presetId: string) => {
    setPreset(presetId);
    setStep(0);
    const presetSteps = FLOW_PRESETS_DATA[presetId];
    setSelection(0, presetSteps[0].options[0].value);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <Navbar onReset={resetStore} />

      <main className="max-w-7xl mx-auto w-full p-4 md:p-6 lg:p-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-3">
          <Sidebar 
            activePresetId={state.activePreset} 
            onSelectPreset={handleSelectPreset} 
            disabled={state.currentStep > 0} 
          />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                {activeSteps.map((_, idx) => (
                  <button
                    key={idx}
                    disabled={state.currentStep !== idx && state.currentStep < idx}
                    onClick={() => setStep(idx)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                      idx === state.currentStep
                        ? 'bg-emerald-700 text-white font-bold ring-4 ring-emerald-950/50'
                        : idx < state.currentStep
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border border-slate-700/60 cursor-not-allowed'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400 font-medium">
                Step {state.currentStep + 1} of {activeSteps.length}
              </span>
            </div>

            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-white mb-2">{step.title}</h2>
              <p className="text-sm text-slate-400">{step.description}</p>
            </div>

            {state.currentStep === 0 && (
              <div className="mb-6 p-4 bg-slate-900/50 border border-slate-850 rounded-xl">
                <Input
                  label="Customize Name ID"
                  value={state.customBranchName}
                  onChange={(e) => setCustomBranchName(e.target.value)}
                  placeholder="e.g. login-module"
                />
              </div>
            )}

            {state.currentStep === 1 && (
              <div className="mb-6 p-4 bg-slate-900/50 border border-slate-850 rounded-xl">
                <Input
                  label="Customize Commit Description"
                  value={state.customCommitMsg}
                  onChange={(e) => setCustomCommitMsg(e.target.value)}
                  placeholder="e.g. resolve authentication handler crash"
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
                variant={state.currentStep === activeSteps.length - 1 ? 'primary' : 'secondary'}
                onClick={() => setStep(state.currentStep + 1)}
                disabled={state.currentStep === activeSteps.length - 1}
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

        <div className="lg:col-span-4">
          <FlowCanvas visualState={visualState} />
        </div>
      </main>

      <footer className="border-t border-slate-850 py-4 px-6 text-center text-xs text-slate-400 bg-slate-900/20">
        <div className="max-w-7xl mx-auto">
          Git Command Flow Builder &bull; Built with modular, state-driven structures.
        </div>
      </footer>
    </div>
  );
}