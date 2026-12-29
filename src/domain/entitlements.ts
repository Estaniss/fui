export type Plan = 'free' | 'pro';
export type SyncMode = 'local' | 'cloud';

export interface Entitlements {
  plan: Plan;
  syncMode: SyncMode;
  features: {
    manualBackup: boolean;
    retrospectiveExport: boolean;
    cloudSync: boolean;
    highResolutionCloudMedia: boolean;
    exclusiveTicketModels: boolean;
    exclusiveThemes: boolean;
  };
  limits: {
    maxMediaUploadBytes: number;
    imageMaxDimension: number;
  };
}

export const FREE_ENTITLEMENTS: Entitlements = {
  plan: 'free',
  syncMode: 'local',
  features: {
    manualBackup: true,
    retrospectiveExport: true,
    cloudSync: false,
    highResolutionCloudMedia: false,
    exclusiveTicketModels: false,
    exclusiveThemes: false,
  },
  limits: { maxMediaUploadBytes: 30 * 1024 * 1024, imageMaxDimension: 1400 },
};

export const PRO_ENTITLEMENTS: Entitlements = {
  plan: 'pro',
  syncMode: 'cloud',
  features: {
    manualBackup: true,
    retrospectiveExport: true,
    cloudSync: true,
    highResolutionCloudMedia: true,
    exclusiveTicketModels: true,
    exclusiveThemes: true,
  },
  limits: { maxMediaUploadBytes: 250 * 1024 * 1024, imageMaxDimension: 2560 },
};

export function canUseFeature<K extends keyof Entitlements['features']>(entitlements: Entitlements, feature: K): boolean {
  return entitlements.features[feature];
}

export function getEntitlements(plan: Plan): Entitlements {
  return plan === 'pro' ? PRO_ENTITLEMENTS : FREE_ENTITLEMENTS;
}

export class FeatureGate {
  constructor(private readonly entitlements: Entitlements) {}

  allows<K extends keyof Entitlements['features']>(feature: K): boolean {
    return this.entitlements.features[feature];
  }

  getPlan(): Plan {
    return this.entitlements.plan;
  }
}
