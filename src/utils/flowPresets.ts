export interface StepOption {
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
}

export interface Step {
  title: string;
  description: string;
  options: StepOption[];
}

export const FLOW_PRESETS_DATA: Record<string, Step[]> = {
  feat: [
    {
      title: "1. Prep & Feature Branching",
      description: "Switch to main, fetch remote history, and create a workspace branch.",
      options: [
        {
          label: "Standard Feature Branch (recommended)",
          value: "feat_branch",
          commands: ["git checkout main", "git pull origin main", "git checkout -b feature/{{branch}}"],
          explanation: "Syncs master changes locally before branching off to avoid legacy gaps.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Orphaned Clean Slate Branch",
          value: "orphan_branch",
          commands: ["git checkout --orphan feature/{{branch}}", "git rm -rf ."],
          explanation: "Creates an entirely clean track with zero history, ideal for separate assets/docs.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "7a29e1c", msg: "feat: initial clean project root", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "2. Working Directory Commits",
      description: "Stage changes and save them locally.",
      options: [
        {
          label: "Atomic progressive commits (Best Practice)",
          value: "atomic_commits",
          commands: ["git add .", "git commit -m \"feat: {{commit}}\""],
          explanation: "Creates structured progressive updates in local history.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/{{branch}}" },
              { id: "b3392ea", msg: "feat: {{commit}}", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Monolithic single commit",
          value: "monolithic_commit",
          commands: ["git add -A", "git commit -m \"feat: bundle all modifications for {{branch}}\""],
          explanation: "Saves all changes inside a massive single commit. Simple, but harder to roll back.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "5f8a291", msg: "feat: bundle all modifications for {{branch}}", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "3. Reconciling Differences",
      description: "Merge feature branch modifications back to the main base.",
      options: [
        {
          label: "Explicit Merge Commit (--no-ff)",
          value: "merge_reconcile",
          commands: ["git checkout main", "git merge feature/{{branch}} --no-ff"],
          explanation: "Combines execution flows utilizing an explicit merge track record.",
          visualUpdate: {
            currentBranch: "main",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/{{branch}}" },
              { id: "b3392ea", msg: "feat: {{commit}}", branch: "feature/{{branch}}" }
            ],
            isMerged: true,
            mergeTarget: "main"
          }
        },
        {
          label: "Fast-Forward Merge Only",
          value: "ff_merge",
          commands: ["git checkout main", "git merge feature/{{branch}} --ff-only"],
          explanation: "Integrates main cleanly without generating additional merge commit nodes. Requires a linear history.",
          visualUpdate: {
            currentBranch: "main",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "main" },
              { id: "b3392ea", msg: "feat: {{commit}}", branch: "main", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "4. Deployment & Pushing",
      description: "Send your clean branch history back to GitHub.",
      options: [
        {
          label: "Standard Push Tracking Upstream",
          value: "standard_push",
          commands: ["git push -u origin main"],
          explanation: "Synchronizes local branches directly upstream to remote tracking setups.",
          visualUpdate: {
            currentBranch: "main",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "5a02ecf", msg: "Merge branch 'feature/{{branch}}' into main", branch: "main", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Dry-Run Validation Push",
          value: "dry_run_push",
          commands: ["git push origin main --dry-run"],
          explanation: "Tests communication, checks for conflicts on remote, but doesn't actually alter remote files.",
          visualUpdate: {
            currentBranch: "main",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" }
            ],
            isMerged: false
          }
        }
      ]
    }
  ],
  hotfix: [
    {
      title: "1. Urgent Hotfix Init",
      description: "Instantly branch from production deployment lines to fix errors.",
      options: [
        {
          label: "Production Base Hotfix",
          value: "hotfix_branch",
          commands: ["git checkout production", "git checkout -b hotfix/{{branch}}"],
          explanation: "Launches emergency workflows straight from live codebase track lines.",
          visualUpdate: {
            currentBranch: "hotfix/{{branch}}",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "8cb12fa", msg: "fix: secure credentials leakage vector", branch: "hotfix/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Tagged Release Version Hotfix",
          value: "tag_hotfix",
          commands: ["git checkout tags/v1.4.2", "git checkout -b hotfix/{{branch}}"],
          explanation: "Branches from a historical version tag, ideal if production has moved forward.",
          visualUpdate: {
            currentBranch: "hotfix/{{branch}}",
            commits: [
              { id: "a491bc8", msg: "release: tag v1.4.2 archive state", branch: "production" },
              { id: "9ef12ad", msg: "fix: pin tags boundary for {{branch}}", branch: "hotfix/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "2. Working Directory Commits",
      description: "Quickly commit targeted crash remedies.",
      options: [
        {
          label: "Emergency Patch Commit",
          value: "patch_commit",
          commands: ["git add .", "git commit -m \"fix: {{commit}}\""],
          explanation: "Isolates the targeted bug mitigation directly inside the patch branch.",
          visualUpdate: {
            currentBranch: "hotfix/{{branch}}",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "8cb12fa", msg: "fix: secure credentials leakage vector", branch: "hotfix/{{branch}}" },
              { id: "82a93bc", msg: "fix: {{commit}}", branch: "hotfix/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Cherry-pick Remediation Commit",
          value: "cherry_pick_commit",
          commands: ["git cherry-pick 8cb12fa"],
          explanation: "Copies an existing fix directly from another local testing branch onto this hotfix tracker.",
          visualUpdate: {
            currentBranch: "hotfix/{{branch}}",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "8cb12fa", msg: "fix: cherry-picked fix: {{commit}}", branch: "hotfix/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "3. Direct Production Deploy",
      description: "Safely deploy changes straight to release tags.",
      options: [
        {
          label: "Merge to production with Tracking",
          value: "hotfix_merge",
          commands: ["git checkout production", "git merge hotfix/{{branch}} --no-ff"],
          explanation: "Brings hotfix revisions to production environments immediately with a clear merge commit.",
          visualUpdate: {
            currentBranch: "production",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "8cb12fa", msg: "fix: secure credentials leakage vector", branch: "hotfix/{{branch}}" },
              { id: "82a93bc", msg: "fix: {{commit}}", branch: "hotfix/{{branch}}" }
            ],
            isMerged: true,
            mergeTarget: "production"
          }
        },
        {
          label: "Annotated Tag Release Merge",
          value: "tag_merge_prod",
          commands: ["git checkout production", "git merge hotfix/{{branch}}", "git tag -a v1.4.3 -m \"hotfix: {{commit}}\""],
          explanation: "Merges files and tags the release version to archive deployment timestamps.",
          visualUpdate: {
            currentBranch: "production",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "1a8f9c2", msg: "v1.4.3: hotfix: {{commit}}", branch: "production", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "4. Release Pushing",
      description: "Push hotfixes back to remote live tracking branches.",
      options: [
        {
          label: "Push Production Mainline",
          value: "hotfix_push",
          commands: ["git push origin production"],
          explanation: "Propagates urgent live patches immediately up to standard origin distributions.",
          visualUpdate: {
            currentBranch: "production",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "3bf81ac", msg: "Merge branch 'hotfix/{{branch}}' into production", branch: "production", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Push Production along with Tags",
          value: "hotfix_push_tags",
          commands: ["git push origin production --tags"],
          explanation: "Uploads both your release commits and annotated tags so tracking tools register version bumps.",
          visualUpdate: {
            currentBranch: "production",
            commits: [
              { id: "a491bc8", msg: "release: v1.4.2 production revision", branch: "production" },
              { id: "1af9c02", msg: "Tag: v1.4.3 push register", branch: "production", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    }
  ],
  rebase: [
    {
      title: "1. Linear Base Synced Setup",
      description: "Begin clean histories by separating experimental branches cleanly.",
      options: [
        {
          label: "Synchronized Feature Base Branch",
          value: "rebase_init",
          commands: ["git checkout main", "git pull origin main", "git checkout -b feature/{{branch}}"],
          explanation: "Launches the workspace cleanly synced to main to avoid upstream conflicts.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Rebase-Prepped Local Track",
          value: "rebase_prep_track",
          commands: ["git fetch origin", "git checkout -b feature/{{branch}} origin/main"],
          explanation: "Directly binds local track targets tracking origin/main directly.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish track mapping", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "2. Working Directory Commits",
      description: "Form individual working blocks locally.",
      options: [
        {
          label: "Atomic Progress Commit",
          value: "rebase_commits",
          commands: ["git add .", "git commit -m \"feat: {{commit}}\""],
          explanation: "Iterates sequentially prior to performing re-alignments.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/{{branch}}" },
              { id: "b3392ea", msg: "feat: {{commit}}", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Auto-Squash Prepped Commit",
          value: "rebase_fixup",
          commands: ["git add .", "git commit --fixup HEAD"],
          explanation: "Marks the commit as a modification of the preceding commit, preparing it for an automatic cleanup squash.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "7a29e1c", msg: "feat: establish features wrapper", branch: "feature/{{branch}}" },
              { id: "4e92ab1", msg: "fixup! feat: establish features wrapper", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "3. Direct Linear Rebase Alignment",
      description: "Re-anchor feature base structures flatly on updated main developments.",
      options: [
        {
          label: "Standard Git Rebase",
          value: "rebase_exec",
          commands: ["git checkout feature/{{branch}}", "git rebase main"],
          explanation: "Avoids noisy merge commits by appending experimental works seamlessly onto master's head.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "df21490", msg: "feat: establish features wrapper (rebased)", branch: "feature/{{branch}}", isNew: true },
              { id: "04938ea", msg: "feat: {{commit}} (rebased)", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        },
        {
          label: "Interactive Squash Rebase",
          value: "rebase_interactive",
          commands: ["git rebase -i main --autosquash"],
          explanation: "Opens editor to merge multiple progressive files back into a single clean commit line.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "9a2f1de", msg: "feat: {{commit}} (cleaned-up & squashed)", branch: "feature/{{branch}}", isNew: true }
            ],
            isMerged: false
          }
        }
      ]
    },
    {
      title: "4. Deployment & Push Mechanics",
      description: "Ship linear records upstream securely using protective force parameters.",
      options: [
        {
          label: "Force with lease Push (Recommended)",
          value: "rebase_push_lease",
          commands: ["git push origin feature/{{branch}} --force-with-lease"],
          explanation: "Safely updates remote tracking lines, blocking push if another collaborator has pushed changes.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "df21490", msg: "feat: establish features wrapper (rebased)", branch: "feature/{{branch}}" },
              { id: "04938ea", msg: "feat: {{commit}} (rebased)", branch: "feature/{{branch}}" }
            ],
            isMerged: false
          }
        },
        {
          label: "Unconditional Force Push",
          value: "rebase_push_force",
          commands: ["git push origin feature/{{branch}} -f"],
          explanation: "Overwrites the remote tracking systems directly, ignoring all conflict risks.",
          visualUpdate: {
            currentBranch: "feature/{{branch}}",
            commits: [
              { id: "e1a49f3", msg: "chore: update environment configurations", branch: "main" },
              { id: "df21490", msg: "feat: establish features wrapper (rebased)", branch: "feature/{{branch}}" },
              { id: "04938ea", msg: "feat: {{commit}} (rebased)", branch: "feature/{{branch}}" }
            ],
            isMerged: false
          }
        }
      ]
    }
  ]
};