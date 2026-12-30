import type { ReactNode } from 'react';
import { getEntitlements, type Plan, type Entitlements } from '@/domain/entitlements';

type FeatureName = keyof Entitlements['features'];

export function FeatureGate({
  feature,
  children,
  fallback,
  plan = 'free',
}: {
  feature: FeatureName;
  children: ReactNode;
  fallback?: ReactNode;
  plan?: Plan;
}) {
  const entitlements = getEntitlements(plan);
  if (entitlements.features[feature]) return <>{children}</>;
  return <>{fallback ?? <div className="feature-locked" role="note"><strong>Recurso Premium</strong><span>Este recurso estará disponível no plano Premium.</span></div>}</>;
}
