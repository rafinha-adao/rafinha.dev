import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const yearMonth = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'use YYYY or YYYY-MM');
const httpsUrl = z.url({ protocol: /^https$/ });
const noEmDash = (s: string) => !s.includes('—');
const text = (max: number) => z.string().min(1).max(max).refine(noEmDash, { message: 'no em dashes (editorial rule)' });

const link = z.object({ label: text(40), url: httpsUrl });

const profile = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/profile' }),
  schema: ({ image }) =>
    z.object({
      seo: z.object({
        title: text(70),
        description: z.string().min(70).max(170).refine(noEmDash),
      }),
      hero: z.object({
        role: text(40),
        now: text(140),
        tagline: text(240),
        highlights: z.array(text(20)).min(3).max(8),
        facts: z.array(z.object({ label: text(20), value: text(40) })).min(2).max(5),
      }),
      experience: z.object({
        title: text(30),
        items: z
          .array(
            z.object({
              role: text(50),
              company: text(40),
              url: httpsUrl.optional(),
              start: yearMonth,
              end: yearMonth.optional(),
              context: text(110).optional(),
              bullets: z.array(text(260)).min(1).max(5),
            }),
          )
          .min(1),
      }),
      projects: z.object({
        title: text(30),
        items: z
          .array(
            z.object({
              id: z.string().regex(/^[a-z0-9-]+$/),
              name: text(30),
              kind: text(40),
              text: text(260),
              short: text(120),
              image: image(),
              imageAlt: z.string().min(20).max(160),
              links: z.array(link).min(1).max(3),
            }),
          )
          .min(1),
        work: z.object({
          title: text(40),
          lead: text(160),
          items: z.array(z.object({ name: text(40), owner: text(50), url: httpsUrl, text: text(200) })).min(1),
        }),
      }),
      stack: z.object({
        title: text(30),
        groups: z.array(z.object({ label: text(30), main: z.array(text(30)), more: z.array(text(40)) })).min(1),
      }),
      education: z.object({
        title: text(30),
        items: z.array(z.object({ course: text(60), school: text(40), start: yearMonth, end: yearMonth })).min(1),
      }),
      languages: z.object({
        title: text(30),
        items: z.array(z.object({ name: text(20), level: text(30) })).min(1),
      }),
      contact: z.object({
        title: text(40),
        text: text(200),
      }),
    }),
});

export const collections = { profile };
