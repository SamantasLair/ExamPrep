import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('CI & Quality Gate Configuration Integrity', () => {
  const rootDir = process.cwd();
  const ciWorkflowPath = path.resolve(rootDir, '.github/workflows/ci.yml');
  const knipConfigPath = path.resolve(rootDir, 'knip.json');
  const packageJsonPath = path.resolve(rootDir, 'package.json');

  it('1. .github/workflows/ci.yml exists and contains all required CI gates and Node 22 LTS', () => {
    expect(fs.existsSync(ciWorkflowPath)).toBe(true);

    const ciContent = fs.readFileSync(ciWorkflowPath, 'utf-8');

    // Node 22 LTS check
    expect(ciContent).toMatch(/node-version:\s*['"]?22['"]?/);

    // Required CI gates
    const requiredGates = [
      'tsc --noEmit',
      'npm run lint',
      'npm run audit:uislop',
      'npm run audit:deadcode',
      'npm test',
      'npm run build',
    ];

    for (const gate of requiredGates) {
      expect(ciContent).toContain(gate);
    }
  });

  it('2. .github/workflows/ci.yml has zero hardcoded production secrets and uses mock/placeholder configuration', () => {
    expect(fs.existsSync(ciWorkflowPath)).toBe(true);
    const ciContent = fs.readFileSync(ciWorkflowPath, 'utf-8');

    // Verifies mock env flags
    expect(ciContent).toMatch(/NEXT_PUBLIC_USE_MOCK:\s*"?true"?/);

    // Verifies placeholder supabase URL
    expect(ciContent).toContain('https://placeholder.supabase.co');

    // Verifies mock keys and absence of real production secrets
    expect(ciContent).toContain('mock-anon-key');
    expect(ciContent).toContain('mock-secret-for-ci-session-signing-key-32b');
    expect(ciContent).toContain('ci-mock-password');

    // Ensure no real Supabase production URLs or sensitive prod tokens are hardcoded
    expect(ciContent).not.toMatch(/https:\/\/[a-z0-9]{20}\.supabase\.co/);
    expect(ciContent).not.toMatch(/sbp_[a-zA-Z0-9]{30,}/);
    expect(ciContent).not.toMatch(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[a-zA-Z0-9-_]+\.[a-zA-Z0-9-_]+/);
  });

  it('3. knip.json exists, is valid JSON, specifies project targets and sets rules', () => {
    expect(fs.existsSync(knipConfigPath)).toBe(true);

    const rawContent = fs.readFileSync(knipConfigPath, 'utf-8');
    let knipConfig: any;
    expect(() => {
      knipConfig = JSON.parse(rawContent);
    }).not.toThrow();

    expect(knipConfig).toBeDefined();
    expect(knipConfig.project).toEqual(['src/**/*.{js,jsx,ts,tsx}']);

    // Ensure rules are set
    expect(knipConfig.rules).toBeDefined();
    expect(typeof knipConfig.rules).toBe('object');
    expect(knipConfig.rules.files).toBeDefined();
    expect(knipConfig.rules.dependencies).toBeDefined();
    expect(knipConfig.rules.unlisted).toBeDefined();
    expect(knipConfig.rules.unresolved).toBeDefined();
  });

  it('4. package.json contains corresponding scripts referenced by CI workflow', () => {
    expect(fs.existsSync(packageJsonPath)).toBe(true);

    const rawPackage = fs.readFileSync(packageJsonPath, 'utf-8');
    const pkg = JSON.parse(rawPackage);

    expect(pkg.scripts).toBeDefined();
    expect(pkg.scripts['audit:deadcode']).toBeDefined();
    expect(pkg.scripts['audit:deadcode']).toContain('knip');
    expect(pkg.scripts['audit:uislop']).toBeDefined();
    expect(pkg.scripts.lint).toBeDefined();
    expect(pkg.scripts.test).toBeDefined();
    expect(pkg.scripts.build).toBeDefined();
  });
});
