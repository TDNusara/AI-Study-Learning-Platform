import { z } from 'zod';

export const uploadDocumentSchema = z.object({
  subjectId: z.string().uuid('A valid Subject ID is required'),
  title: z
    .string()
    .min(1, 'Document title is required')
    .max(200, 'Title cannot exceed 200 characters')
    .trim()
    .optional(),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
