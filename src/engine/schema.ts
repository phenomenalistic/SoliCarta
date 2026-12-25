import { z } from 'zod';

export const SeveritySchema = z.enum(['critical', 'high', 'medium']);

export const ScenarioIconSchema = z.enum([
  'medical',
  'injury',
  'police',
  'hate',
  'shelter',
  'docs',
  'other'
]);

export const OptionSchema = z
  .object({
    labelKey: z.string().min(1),
    keywordsKey: z.string().min(1).optional(),
    nextStep: z.string().min(1).optional(),
    nextCard: z.string().min(1).optional()
  })
  .refine((o) => Boolean(o.nextStep) !== Boolean(o.nextCard), {
    message: 'Option must point to either nextStep or nextCard'
  });

export const FactChipSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  factKey: z.string().min(1),
  elevatesTo: z.enum(['critical', 'high']).optional(),
  extraRequestKey: z.string().min(1).optional()
});

export const ChoiceStepSchema = z.object({
  kind: z.literal('choice'),
  questionKey: z.string().min(1),
  options: z.array(OptionSchema).min(1)
});

export const ChipsStepSchema = z.object({
  kind: z.literal('chips'),
  questionKey: z.string().min(1),
  hintKey: z.string().min(1),
  nextCard: z.string().min(1),
  chips: z.array(FactChipSchema).min(1)
});

export const StepSchema = z.discriminatedUnion('kind', [ChoiceStepSchema, ChipsStepSchema]);

export const CardSchema = z.object({
  severity: SeveritySchema,
  titleKey: z.string().min(1),
  summaryKey: z.string().min(1),
  redFlagKey: z.string().min(1),
  requestKey: z.string().min(1),
  rightsKey: z.string().min(1)
});

export const ScenarioSchema = z.object({
  id: z.string().min(1),
  icon: ScenarioIconSchema,
  titleKey: z.string().min(1),
  subtitleKey: z.string().min(1),
  keywordsKey: z.string().min(1).optional(),
  startStep: z.string().min(1),
  steps: z.record(z.string(), StepSchema),
  cards: z.record(z.string(), CardSchema)
});

export const OfficerReplySchema = z.object({
  id: z.string().min(1),
  es: z.string().min(1),
  labelKey: z.string().min(1)
});

export const BridgeConfigSchema = z.object({
  recipients: z.array(
    z.object({
      id: z.string().min(1),
      labelKey: z.string().min(1),
      summaryKey: z.string().min(1),
      rightsKey: z.string().min(1)
    })
  ).min(1),
  needs: z.array(
    z.object({
      id: z.string().min(1),
      labelKey: z.string().min(1),
      factKey: z.string().min(1),
      requestKey: z.string().min(1)
    })
  ).min(1),
  urgencies: z.array(
    z.object({
      id: z.string().min(1),
      severity: SeveritySchema,
      labelKey: z.string().min(1),
      redFlagKey: z.string().min(1)
    })
  ).min(1)
});

export type Severity = z.infer<typeof SeveritySchema>;
export type ScenarioIconId = z.infer<typeof ScenarioIconSchema>;
export type FactChip = z.infer<typeof FactChipSchema>;
export type ScenarioStep = z.infer<typeof StepSchema>;
export type ChipsStep = z.infer<typeof ChipsStepSchema>;
export type Scenario = z.infer<typeof ScenarioSchema>;
export type EmergencyCard = z.infer<typeof CardSchema>;
export type OfficerReply = z.infer<typeof OfficerReplySchema>;
export type BridgeConfig = z.infer<typeof BridgeConfigSchema>;
export type Lang = 'ar' | 'en' | 'es' | 'fr' | 'ru' | 'uk';
