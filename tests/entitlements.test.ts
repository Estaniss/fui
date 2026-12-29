import { describe, expect, it } from 'vitest';
import { FeatureGate, FREE_ENTITLEMENTS, PRO_ENTITLEMENTS } from '../src/domain/entitlements';

describe('FeatureGate', () => {
  it('allows local backup and retrospective export on the free plan', () => {
    const gate = new FeatureGate(FREE_ENTITLEMENTS);
    expect(gate.allows('manualBackup')).toBe(true);
    expect(gate.allows('retrospectiveExport')).toBe(true);
    expect(gate.allows('cloudSync')).toBe(false);
    expect(gate.getPlan()).toBe('free');
  });

  it('enables cloud and premium features on the pro plan', () => {
    const gate = new FeatureGate(PRO_ENTITLEMENTS);
    expect(gate.allows('cloudSync')).toBe(true);
    expect(gate.allows('exclusiveThemes')).toBe(true);
    expect(gate.getPlan()).toBe('pro');
  });
});
