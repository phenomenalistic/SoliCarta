import { z } from 'zod';

export const ScenarioIconSchema = z.enum([
  'medical',
  'police',
  'shelter',
  'docs',
  'other'
]);

export const OptionSchema = z
  .object({
    labelKey: z.string().min(1),
    nextStep: z.string().min(1).optional(),
    nextCard: z.string().min(1).optional()
  })
  .refine((o) => Boolean(o.nextStep) !== Boolean(o.nextCard), {
    message: 'Option must point to either nextStep or nextCard'
  });

export const StepSchema = z.object({
  questionKey: z.string().min(1),
  options: z.array(OptionSchema).min(1)
});

export const CardSchema = z.object({
  severity: z.enum(['critical', 'high', 'medium']),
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
  startStep: z.string().min(1),
  steps: z.record(z.string(), StepSchema),
  cards: z.record(z.string(), CardSchema)
});

export const OfficerReplySchema = z.object({
  id: z.string().min(1),
  es: z.string().min(1),
  labelKey: z.string().min(1)
});

export type ScenarioIconId = z.infer<typeof ScenarioIconSchema>;
export type Scenario = z.infer<typeof ScenarioSchema>;
export type EmergencyCard = z.infer<typeof CardSchema>;
export type OfficerReply = z.infer<typeof OfficerReplySchema>;
export type Lang = 'ru' | 'en' | 'es';
