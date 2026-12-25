import type { BridgeConfig, EmergencyCard, FactChip, Lang, Severity } from './schema';

export interface ComposedCard {
  severity: Severity;
  titleKey: string;
  summaryKey: string;
  redFlagKey: string;
  requestKey: string;
  rightsKey: string;
  factKeys: string[];
  extraRequestKeys: string[];
}

const RANK: Record<Severity, number> = {
  medium: 1,
  high: 2,
  critical: 3
};

function maxSeverity(a: Severity, b?: Severity): Severity {
  if (!b) return a;
  return RANK[b] > RANK[a] ? b : a;
}

export function composeScenarioCard(
  base: EmergencyCard,
  availableChips: FactChip[],
  selectedIds: string[]
): ComposedCard {
  const pickedSet = new Set(selectedIds);
  const picked = availableChips.filter((c) => pickedSet.has(c.id));

  let severity: Severity = base.severity;
  const factKeys: string[] = [];
  const extraSet = new Set<string>();

  for (const chip of picked) {
    severity = maxSeverity(severity, chip.elevatesTo);
    factKeys.push(chip.factKey);
    if (chip.extraRequestKey && chip.extraRequestKey !== base.requestKey) {
      extraSet.add(chip.extraRequestKey);
    }
  }

  return {
    severity,
    titleKey: base.titleKey,
    summaryKey: base.summaryKey,
    redFlagKey: base.redFlagKey,
    requestKey: base.requestKey,
    rightsKey: base.rightsKey,
    factKeys,
    extraRequestKeys: [...extraSet]
  };
}

export function composeBridgeCard(
  config: BridgeConfig,
  recipientId: string,
  needIds: string[],
  urgencyId: string
): ComposedCard {
  const recipient = config.recipients.find((r) => r.id === recipientId) ?? config.recipients[0];
  const urgency = config.urgencies.find((u) => u.id === urgencyId) ?? config.urgencies[0];
  const pickedSet = new Set(needIds);
  const needs = config.needs.filter((n) => pickedSet.has(n.id));
  const activeNeeds = needs.length > 0 ? needs : [config.needs[0]];

  const [primary, ...rest] = activeNeeds;
  const extraSet = new Set<string>();
  for (const item of rest) {
    if (item.requestKey !== primary.requestKey) extraSet.add(item.requestKey);
  }

  return {
    severity: urgency.severity,
    titleKey: 'bridge.card.title',
    summaryKey: recipient.summaryKey,
    redFlagKey: urgency.redFlagKey,
    requestKey: primary.requestKey,
    rightsKey: recipient.rightsKey,
    factKeys: activeNeeds.map((n) => n.factKey),
    extraRequestKeys: [...extraSet]
  };
}

export function getOfficerNoteKey(lang: Lang): 'card.officerNoteEs' | 'card.officerNote' {
  return lang === 'es' ? 'card.officerNoteEs' : 'card.officerNote';
}
