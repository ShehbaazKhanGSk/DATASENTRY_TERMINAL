'use server';

/**
 * @fileOverview Validates user-provided email or phone number credentials.
 *
 * - validateCredentials - A function that validates the format of the input.
 * - ValidateCredentialsInput - The input type for the validateCredentials function.
 * - ValidateCredentialsOutput - The return type for the validateCredentials function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ValidateCredentialsInputSchema = z.object({
  credential: z
    .string()
    .describe('The email address or phone number to validate.'),
});
export type ValidateCredentialsInput = z.infer<typeof ValidateCredentialsInputSchema>;

const ValidateCredentialsOutputSchema = z.object({
  isValid: z.boolean().describe('Whether the provided credential is valid.'),
  reason: z.string().optional().describe('The reason the credential is invalid, if applicable.'),
});
export type ValidateCredentialsOutput = z.infer<typeof ValidateCredentialsOutputSchema>;

export async function validateCredentials(input: ValidateCredentialsInput): Promise<ValidateCredentialsOutput> {
  return validateCredentialsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'validateCredentialsPrompt',
  input: {schema: ValidateCredentialsInputSchema},
  output: {schema: ValidateCredentialsOutputSchema},
  prompt: `You are a credential validation expert.  Your job is to determine if the provided email address or phone number is valid.  Return isValid as true if it is, and false otherwise.

  If it is not valid, provide a reason in the reason field.  If it is valid, the reason field should be omitted.

  Credential to validate: {{{credential}}}`,
});

const validateCredentialsFlow = ai.defineFlow(
  {
    name: 'validateCredentialsFlow',
    inputSchema: ValidateCredentialsInputSchema,
    outputSchema: ValidateCredentialsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
