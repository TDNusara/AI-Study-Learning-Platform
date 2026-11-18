import { RAGService } from './services/ragService';
import { prisma } from './config/prisma';

async function main() {
  const userId = '2e71badc-ba1c-4bfa-a544-0dc4e5c68cdc';
  const subjectId = '59148ac4-f00b-4728-b2b9-6b9b176eb7bf';
  const documentId = '0ff6b14e-54d8-4927-af4b-bf23fdaa47eb';

  console.log('Sending question to RAGService...');
  const answer = await RAGService.askQuestion(userId, {
    subjectId,
    documentId,
    question: 'What are the main contributions of this IoT motor fault prediction project?',
  });

  console.log('--- AI Response ---');
  console.log(answer.answer);
  console.log('--- Citations ---');
  console.log(JSON.stringify(answer.citations, null, 2));
}

main().finally(() => prisma.$disconnect());
