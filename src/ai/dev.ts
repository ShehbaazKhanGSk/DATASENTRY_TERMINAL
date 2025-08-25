import { config } from 'dotenv';
config();

import '@/ai/flows/validate-credentials.ts';
import '@/ai/flows/aggregate-data.ts';
import '@/ai/flows/generate-report.ts';