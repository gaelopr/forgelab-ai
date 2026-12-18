import type { Check } from "@/content/types";

export interface CheckResult {
  id: string;
  passed: boolean;
}

/**
 * Structural validation of a learner's work.
 *
 * We never execute learner code on the application server. JavaScript runs in
 * a sandboxed browser frame and sends back its console output. Python is not
 * executed at all: we check structure and ask the learner to run the file
 * locally. That limit is shown in the interface.
 */
export function runChecks(checks: Check[], code: string, output: string): CheckResult[] {
  const lines = code.split("\n").filter((line) => line.trim().length > 0 && !line.trim().startsWith("#") && !line.trim().startsWith("//"));
  return checks.map((check) => {
    let passed = false;
    switch (check.kind) {
      case "includes":
        passed = code.includes(check.value);
        break;
      case "not_includes":
        passed = !code.includes(check.value);
        break;
      case "regex":
        try {
          passed = new RegExp(check.value).test(code);
        } catch {
          passed = false;
        }
        break;
      case "min_lines":
        passed = lines.length >= Number(check.value);
        break;
      case "output_includes":
        passed = output.includes(check.value);
        break;
      case "min_words":
        passed = code.trim().split(/\s+/).filter(Boolean).length >= Number(check.value);
        break;
    }
    return { id: check.id, passed };
  });
}

export function scoreOf(results: CheckResult[]): number {
  if (!results.length) return 0;
  return Math.round((results.filter((r) => r.passed).length / results.length) * 100);
}
