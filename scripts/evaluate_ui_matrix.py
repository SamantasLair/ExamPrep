#!/usr/bin/env python3
"""
Evaluate UI Matrix Script for Dream-RSI Engine.
Evaluates compliance with the 5 Conditional UI Rules (Cameleon Matrix & DTCG 2025.10):
- Rule Y: Quick Action HUDs & Command Palettes (In-situ overlay, ESC dismiss, Zen Focus safe)
- Rule Z: Background Themes & Surface Tokens (DTCG 2025.10 semantic tokens, no hardcoded grayscale/indigo)
- Rule H: Unified Header Height & Layout Containment (Standardized 56px / h-14 command bar)
- Rule P: Strict React Portal & Hydration Guards (createPortal + mounted hydration guard for overlays)
- Rule K: Tactile Keycaps [A-E] (Option buttons with w-7/w-8 tactile badges & pop animations)

Usage:
    python scripts/evaluate_ui_matrix.py [--record-to-ledger] [--action BATCH|REFINE] [--branch BRANCH_ID]
"""

import os
import sys
import json
import re
import argparse
import uuid
from typing import Dict, List, Any, Tuple

# Attempt to locate and import HistoryTreeLedger from dream-rsi skill or local fallbacks
HISTORY_LEDGER_LOCATIONS = [
    os.path.expanduser(r"~/.gemini/config/skills/dream-rsi/scripts"),
    r"C:/Users/DELL/.gemini/config/skills/dream-rsi/scripts",
    os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "_dream_ledger"))
]

for loc in HISTORY_LEDGER_LOCATIONS:
    if os.path.exists(loc) and loc not in sys.path:
        sys.path.insert(0, loc)

try:
    from dream_engine import HistoryTreeLedger
except ImportError:
    HistoryTreeLedger = None


# Hardcoded grayscale and static tokens prohibited under DTCG 2025.10 (Rule Z)
HARDCODED_COLOR_PATTERNS = [
    r'\bbg-zinc-[0-9]{2,3}\b',
    r'\bbg-slate-[0-9]{2,3}\b',
    r'\bbg-gray-[0-9]{2,3}\b',
    r'\bbg-neutral-[0-9]{2,3}\b',
    r'\btext-zinc-[0-9]{2,3}\b',
    r'\btext-slate-[0-9]{2,3}\b',
    r'\btext-gray-[0-9]{2,3}\b',
    r'\btext-neutral-[0-9]{2,3}\b',
    r'\bborder-zinc-[0-9]{2,3}\b',
    r'\bborder-slate-[0-9]{2,3}\b',
    r'\bborder-gray-[0-9]{2,3}\b',
    r'\btext-indigo-600\b',
    r'\bbg-indigo-600\b',
]


def check_rule_y(workspace_root: str) -> Dict[str, Any]:
    """
    Rule Y: Quick Action HUDs & Command Palettes
    - Checks that command palette / search HUDs use in-situ floating overlay styling (top-16, backdrop-blur, ESC support)
    - Checks that ExamRunner handles/avoids blocking HUDs in zen mode.
    """
    violations = []
    inspected_files = [
        "src/components/exam/parts/ExamCommandPaletteDialog.tsx",
        "src/components/exam/parts/ExamScratchpadModal.tsx",
        "src/components/exam/ExamRunner.tsx"
    ]

    checks_passed = 0
    total_checks = 4

    # Check 1: ExamCommandPaletteDialog has ESC dismiss indicator or handling
    palette_file = os.path.join(workspace_root, "src/components/exam/parts/ExamCommandPaletteDialog.tsx")
    if os.path.exists(palette_file):
        content = open(palette_file, encoding="utf-8").read()
        if "ESC" in content or "Escape" in content:
            checks_passed += 1
        else:
            violations.append(f"{palette_file}: missing ESC key affordance/binding for instant dismissal.")
        
        # Check 2: In-situ containment / max-w-lg (not full screen unstyled)
        if "max-w-lg" in content and ("rounded-" in content or "shadow-" in content):
            checks_passed += 1
        else:
            violations.append(f"{palette_file}: command palette missing bounded in-situ modal containment.")
    else:
        violations.append(f"Missing file: {palette_file}")

    # Check 3: Scratchpad has in-situ PiP floating docked layout
    scratch_file = os.path.join(workspace_root, "src/components/exam/parts/ExamScratchpadModal.tsx")
    if os.path.exists(scratch_file):
        content = open(scratch_file, encoding="utf-8").read()
        if "backdrop-blur" in content and "fixed" in content:
            checks_passed += 1
        else:
            violations.append(f"{scratch_file}: scratchpad not using backdrop-blur floating in-situ overlay.")
    else:
        violations.append(f"Missing file: {scratch_file}")

    # Check 4: ExamRunner does not open unescaped blocking modals during active test run
    runner_file = os.path.join(workspace_root, "src/components/exam/ExamRunner.tsx")
    if os.path.exists(runner_file):
        content = open(runner_file, encoding="utf-8").read()
        if "ExamCommandPaletteDialog" in content and "ExamPaletteModal" in content:
            checks_passed += 1
        else:
            violations.append(f"{runner_file}: runner does not wire command palette or palette modal cleanly.")
    else:
        violations.append(f"Missing file: {runner_file}")

    score = checks_passed / total_checks
    return {
        "rule": "Rule_Y_QuickActionHUD",
        "name": "Quick Action HUDs & Command Palettes (In-Situ HUD)",
        "score": round(score, 4),
        "checks_passed": checks_passed,
        "total_checks": total_checks,
        "violations": violations,
        "inspected_files": [f for f in inspected_files if os.path.exists(os.path.join(workspace_root, f))]
    }


def check_rule_z(workspace_root: str) -> Dict[str, Any]:
    """
    Rule Z: Background Themes & Surface Tokens (DTCG 2025.10)
    - Checks that UI files use semantic variables (bg-background, bg-card, border-border, etc.)
    - Flags hardcoded static color tokens (bg-zinc-*, bg-slate-*, bg-gray-*, text-indigo-600, etc.)
    """
    violations = []
    inspected_files = []
    
    total_ui_files = 0
    clean_ui_files = 0

    # Scan active presentation components
    scan_dirs = ["src/components", "src/app"]
    compiled_patterns = [re.compile(p) for p in HARDCODED_COLOR_PATTERNS]

    for d in scan_dirs:
        dir_path = os.path.join(workspace_root, d)
        if not os.path.exists(dir_path):
            continue
        for root, _, files in os.walk(dir_path):
            for file in files:
                if file.endswith((".tsx", ".ts")) and not file.endswith((".test.ts", ".test.tsx")):
                    full_path = os.path.join(root, file)
                    rel_path = os.path.relpath(full_path, workspace_root).replace("\\", "/")
                    inspected_files.append(rel_path)
                    total_ui_files += 1

                    try:
                        content = open(full_path, encoding="utf-8").read()
                    except Exception:
                        continue

                    file_violations = []
                    for pat in compiled_patterns:
                        matches = pat.findall(content)
                        if matches:
                            file_violations.extend(matches[:3])  # Sample first 3
                    
                    if file_violations:
                        violations.append(f"{rel_path}: contains hardcoded color tokens: {', '.join(set(file_violations))}")
                    else:
                        clean_ui_files += 1

    score = clean_ui_files / total_ui_files if total_ui_files > 0 else 1.0
    return {
        "rule": "Rule_Z_SurfaceTokens",
        "name": "Background Themes & Surface Tokens (DTCG 2025.10)",
        "score": round(score, 4),
        "clean_files": clean_ui_files,
        "total_files": total_ui_files,
        "violations": violations[:15],  # Cap reported violation lines for output compactness
        "total_violations_count": len(violations),
        "inspected_files_count": total_ui_files
    }


def check_rule_h(workspace_root: str) -> Dict[str, Any]:
    """
    Rule H: Unified Header Height & Layout Containment
    - Checks that all primary top command bars (Exam Runner, Review Studio, Course Command Bar, Admin Header)
      conform strictly to 56px ('h-14') height standard.
    """
    violations = []
    header_targets = [
        ("Exam Runner Command Bar", "src/components/exam/parts/ExamCommandBar.tsx"),
        ("Review Studio Command Bar", "src/components/exam/review/ReviewCommandBar.tsx"),
        ("Course Learner Command Bar", "src/components/course/CourseCommandBar.tsx"),
        ("Admin Dashboard Header", "src/components/admin/AdminDashboardHeader.tsx"),
    ]

    checks_passed = 0
    total_checks = len(header_targets)
    inspected = []

    for name, rel_path in header_targets:
        full_path = os.path.join(workspace_root, rel_path)
        inspected.append(rel_path)
        if not os.path.exists(full_path):
            violations.append(f"{name}: file not found at {rel_path}")
            continue

        content = open(full_path, encoding="utf-8").read()
        # Look for header tag and h-14 height declaration
        has_header_tag = "<header" in content
        has_h14 = "h-14" in content
        
        if has_header_tag and has_h14:
            checks_passed += 1
        elif has_h14:
            checks_passed += 1
        else:
            violations.append(f"{name} ({rel_path}): missing standardized 'h-14' (56px) height containment.")

    score = checks_passed / total_checks if total_checks > 0 else 0.0
    return {
        "rule": "Rule_H_UnifiedHeaderHeight",
        "name": "Unified Header Height & Layout Containment (56px / h-14)",
        "score": round(score, 4),
        "checks_passed": checks_passed,
        "total_checks": total_checks,
        "violations": violations,
        "inspected_files": inspected
    }


def check_rule_p(workspace_root: str) -> Dict[str, Any]:
    """
    Rule P: Strict React Portal & Hydration Guards
    - Checks that fixed fullscreen overlays, modals, and welcome animation mount via React Portal (createPortal)
    - Verifies mounted hydration guard pattern (const [mounted, setMounted] = useState(false); useEffect(...))
    """
    violations = []
    overlay_targets = [
        ("WelcomeAnimation", "src/components/ui/WelcomeAnimation.tsx"),
        ("Dialog (Radix-UI Primitive)", "src/components/ui/dialog.tsx"),
        ("BankSoalQuestionModal", "src/components/admin/bankSoal/BankSoalQuestionModal.tsx"),
        ("BankSoalModals", "src/components/admin/bankSoal/BankSoalModals.tsx"),
        ("PrintModal", "src/components/admin/PrintModal.tsx"),
    ]

    checks_passed = 0
    total_checks = len(overlay_targets)
    inspected = []

    for name, rel_path in overlay_targets:
        full_path = os.path.join(workspace_root, rel_path)
        inspected.append(rel_path)
        if not os.path.exists(full_path):
            violations.append(f"{name}: file not found at {rel_path}")
            continue

        content = open(full_path, encoding="utf-8").read()
        has_portal = ("createPortal" in content or "DialogPortal" in content or "DialogPrimitive.Portal" in content or "<Dialog" in content)
        
        # Check mounted hydration guard if createPortal is used directly in component
        if "createPortal" in content:
            has_hydration_guard = "setMounted" in content and "mounted" in content
            if has_portal and has_hydration_guard:
                checks_passed += 1
            elif has_portal:
                # Warning if hydration guard omitted
                checks_passed += 0.8
                violations.append(f"{name} ({rel_path}): uses createPortal but lacks explicit mounted hydration guard.")
            else:
                violations.append(f"{name} ({rel_path}): missing React Portal mount.")
        else:
            if has_portal:
                checks_passed += 1
            else:
                violations.append(f"{name} ({rel_path}): fixed overlay rendered directly without React Portal / DialogPortal.")

    score = checks_passed / total_checks if total_checks > 0 else 0.0
    return {
        "rule": "Rule_P_ReactPortalHydration",
        "name": "Strict React Portal & Hydration Guards",
        "score": round(score, 4),
        "checks_passed": round(checks_passed, 2),
        "total_checks": total_checks,
        "violations": violations,
        "inspected_files": inspected
    }


def check_rule_k(workspace_root: str) -> Dict[str, Any]:
    """
    Rule K: Tactile Keycaps [A-E] Specification
    - Checks that question choices implement tactile keycap badges (w-7 / w-8, rounded-lg/xl, font-mono or font-bold)
    - Verifies presence of interactive selection feedback or keycap pop animation
    """
    violations = []
    canvas_targets = [
        ("Exam QuestionRenderer", "src/components/exam/QuestionRenderer.tsx"),
        ("Course ActivePracticeCanvas", "src/components/course/ActivePracticeCanvas.tsx"),
        ("Bank Soal Inspector", "src/components/admin/bankSoal/BankSoalInspector.tsx"),
    ]

    checks_passed = 0
    total_checks = len(canvas_targets)
    inspected = []

    for name, rel_path in canvas_targets:
        full_path = os.path.join(workspace_root, rel_path)
        inspected.append(rel_path)
        if not os.path.exists(full_path):
            violations.append(f"{name}: file not found at {rel_path}")
            continue

        content = open(full_path, encoding="utf-8").read()
        has_keycap_size = bool(re.search(r'\b(w-7\s+h-7|w-8\s+h-8)\b', content))
        has_opt_key = ("opt.key" in content or "badge" in content.lower())
        has_tactile_feedback = ("animate-keycap-pop" in content or "scale-105" in content or "ring-primary" in content)

        if has_keycap_size and has_opt_key and has_tactile_feedback:
            checks_passed += 1
        elif has_keycap_size and has_opt_key:
            checks_passed += 0.8
            violations.append(f"{name} ({rel_path}): has keycaps but missing active pop animation ('animate-keycap-pop').")
        else:
            violations.append(f"{name} ({rel_path}): missing standardized tactile keycap badges [A-E].")

    score = checks_passed / total_checks if total_checks > 0 else 0.0
    return {
        "rule": "Rule_K_TactileKeycaps",
        "name": "Tactile Keycaps [A-E] Specification",
        "score": round(score, 4),
        "checks_passed": round(checks_passed, 2),
        "total_checks": total_checks,
        "violations": violations,
        "inspected_files": inspected
    }


def evaluate_ui_matrix(workspace_root: str) -> Dict[str, Any]:
    """Runs all 5 conditional UI rule evaluations and computes composite score s_v."""
    res_y = check_rule_y(workspace_root)
    res_z = check_rule_z(workspace_root)
    res_h = check_rule_h(workspace_root)
    res_p = check_rule_p(workspace_root)
    res_k = check_rule_k(workspace_root)

    rules = [res_y, res_z, res_h, res_p, res_k]

    # Weighted empirical compliance score:
    # Rule Y: 0.20, Rule Z: 0.25, Rule H: 0.20, Rule P: 0.20, Rule K: 0.15
    weights = {
        "Rule_Y_QuickActionHUD": 0.20,
        "Rule_Z_SurfaceTokens": 0.25,
        "Rule_H_UnifiedHeaderHeight": 0.20,
        "Rule_P_ReactPortalHydration": 0.20,
        "Rule_K_TactileKeycaps": 0.15,
    }

    composite_score = sum(r["score"] * weights[r["rule"]] for r in rules)
    composite_score = round(max(0.0, min(1.0, composite_score)), 4)

    all_violations = []
    for r in rules:
        for v in r["violations"]:
            all_violations.append(f"[{r['rule']}] {v}")

    return {
        "score": composite_score,
        "weights": weights,
        "breakdown": {r["rule"]: r["score"] for r in rules},
        "details": {r["rule"]: r for r in rules},
        "violations": all_violations,
        "violations_count": len(all_violations)
    }


def record_to_ledger(eval_result: Dict[str, Any], db_path: str, action: str = "BATCH", branch_id: str = "ui-matrix-cameleon"):
    """Submits evaluation node to Dream-RSI SQLite history tree ledger."""
    if HistoryTreeLedger is None:
        raise ImportError("HistoryTreeLedger could not be imported from dream_engine.py.")

    ledger = HistoryTreeLedger(db_path=db_path)
    nodes = ledger.get_all_nodes()
    max_round = max((n.get("round", 0) for n in nodes), default=0)
    parent_id = nodes[-1]["id"] if nodes else None
    new_round = max_round + 1

    node_id = f"node-ui-{action.lower()}-{uuid.uuid4().hex[:6]}"
    summary = f"UI Matrix Evaluator compliance audit (s_v={eval_result['score']})"
    code_artifact = f"evaluate_ui_matrix.py (violations={eval_result['violations_count']})"

    ledger.add_node(
        node_id=node_id,
        parent_id=parent_id,
        round_idx=new_round,
        branch_id=branch_id,
        proposal_summary=summary,
        code_artifact=code_artifact,
        metric_score=eval_result["score"],
        metric_metadata={
            "breakdown": eval_result["breakdown"],
            "violations_count": eval_result["violations_count"],
            "weights": eval_result["weights"]
        },
        action_taken=action
    )
    return node_id, new_round


def main():
    parser = argparse.ArgumentParser(description="Evaluate UI Matrix for Dream-RSI (5 Conditional Rules)")
    parser.add_argument("--workspace", type=str, default=".", help="Root directory of workspace")
    parser.add_argument("--record-to-ledger", action="store_true", help="Record evaluation result to dream_history.db")
    parser.add_argument("--ledger-db", type=str, default="_dream_ledger/dream_history.db", help="Path to SQLite ledger")
    parser.add_argument("--action", type=str, default="BATCH", choices=["BATCH", "REFINE", "OPEN_ROOT"], help="Action taken for ledger node")
    parser.add_argument("--branch", type=str, default="ui-cameleon-matrix", help="Branch identifier for exploration tree")
    args = parser.parse_args()

    workspace_root = os.path.abspath(args.workspace)
    eval_result = evaluate_ui_matrix(workspace_root)

    ledger_record = None
    if args.record_to_ledger:
        ledger_db_path = os.path.join(workspace_root, args.ledger_db) if not os.path.isabs(args.ledger_db) else args.ledger_db
        os.makedirs(os.path.dirname(ledger_db_path), exist_ok=True)
        node_id, round_idx = record_to_ledger(eval_result, ledger_db_path, action=args.action, branch_id=args.branch)
        ledger_record = {
            "recorded": True,
            "node_id": node_id,
            "round": round_idx,
            "action": args.action,
            "ledger_db": ledger_db_path
        }

    output_payload = {
        "status": "success",
        "compliance_score": eval_result["score"],
        "breakdown": eval_result["breakdown"],
        "violations_count": eval_result["violations_count"],
        "violations": eval_result["violations"],
        "ledger": ledger_record
    }

    print(json.dumps(output_payload, indent=2))


if __name__ == "__main__":
    main()
