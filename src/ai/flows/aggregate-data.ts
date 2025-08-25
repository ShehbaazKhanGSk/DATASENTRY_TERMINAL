'use server';
/**
 * @fileOverview An AI agent for aggregating data from public sources related to an email or phone number.
 *
 * - aggregateData - A function that handles the data aggregation process.
 * - AggregateDataInput - The input type for the aggregateData function.
 * - AggregateDataOutput - The return type for the aggregateData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AggregateDataInputSchema = z.object({
  credential: z
    .string()
    .describe('The email address or phone number to aggregate data for.'),
});
export type AggregateDataInput = z.infer<typeof AggregateDataInputSchema>;

const AggregateDataOutputSchema = z.object({
  summary: z.string().describe('A summary of the aggregated data.'),
  sources: z.array(z.string()).describe('A list of sources where the data was found.'),
});
export type AggregateDataOutput = z.infer<typeof AggregateDataOutputSchema>;

export async function aggregateData(input: AggregateDataInput): Promise<AggregateDataOutput> {
  return aggregateDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aggregateDataPrompt',
  input: {schema: AggregateDataInputSchema},
  output: {schema: AggregateDataOutputSchema},
  prompt: `You are an expert data aggregator. Your goal is to gather and synthesize information from publicly available sources related to the provided email address or phone number.

  Credential: {{{credential}}}

  Provide a summary of the aggregated data and a list of the sources where the data was found.
  Use markdown formatting.
  Sources should be full URLs, not just domain names.
  `,
});

const aggregateDataFlow = ai.defineFlow(
  {
    name: 'aggregateDataFlow',
    inputSchema: AggregateDataInputSchema,
    outputSchema: AggregateDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
