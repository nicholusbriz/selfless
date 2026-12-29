import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrateCourseCredits() {
  if (process.env.CONFIRM_COURSE_CREDIT_FLOAT_MIGRATION !== '1') {
    throw new Error(
      'Set CONFIRM_COURSE_CREDIT_FLOAT_MIGRATION=1 to convert existing StudentCourse credits to doubles.',
    );
  }

  const result = await prisma.$runCommandRaw({
    update: 'student_courses',
    updates: [
      {
        q: { credits: { $type: 'int' } },
        u: [{ $set: { credits: { $toDouble: '$credits' } } }],
        multi: true,
      },
    ],
  });

  if (!result || typeof result !== 'object' || result.ok !== 1) {
    throw new Error(`MongoDB course-credit migration failed: ${JSON.stringify(result)}`);
  }

  console.log(`Converted ${result.nModified ?? 0} course credit value(s) to doubles.`);
}

migrateCourseCredits()
  .catch((error) => {
    console.error('Failed to migrate course credits:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
