import { getApiErrorMessage, isJsonObject } from '@/lib/api-response';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface Course {
  id: string;
  name: string;
  code: string;
  courseUnit: string;
  credits: number;
  studentId: string;
  techCenterId: string | null;
  status: string;
  submittedAt: string;
  updatedAt: string;
}

export interface CoursesData {
  courses: Course[];
  totalCredits: number;
}

function isCourse(value: unknown): value is Course {
  return (
    isJsonObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.code === 'string' &&
    typeof value.courseUnit === 'string' &&
    typeof value.credits === 'number' &&
    typeof value.studentId === 'string' &&
    (typeof value.techCenterId === 'string' || value.techCenterId === null) &&
    typeof value.status === 'string' &&
    typeof value.submittedAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

// Hook to fetch student's courses
export function useCourses() {
  return useQuery({
    queryKey: ['student-courses'],
    queryFn: async () => {
      const response = await fetch('/api/student-courses');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(getApiErrorMessage(error, 'Failed to fetch courses'));
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

// Hook to submit courses
export function useSubmitCourses() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      courses: Array<{ code: string; courseUnit: string; credits: number }>;
      tuitionAmount: string;
      takesReligion: boolean;
    }) => {
      const response = await fetch('/api/student-courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(getApiErrorMessage(error, 'Failed to submit courses'));
      }
      const result: unknown = await response.json();
      if (
        !isJsonObject(result) ||
        !Array.isArray(result.courses) ||
        !result.courses.every(isCourse)
      ) {
        throw new Error('The saved course response was invalid.');
      }
      return { courses: result.courses };
    },
    onSuccess: async ({ courses }) => {
      await queryClient.cancelQueries({ queryKey: ['student-courses'] });
      queryClient.setQueryData<CoursesData>(['student-courses'], (old) => {
        const existing = old ?? { courses: [], totalCredits: 0 };
        const newCourses = courses.filter(
          (savedCourse) =>
            !existing.courses.some((existingCourse) => existingCourse.id === savedCourse.id),
        );
        return {
          ...existing,
          courses: [...existing.courses, ...newCourses],
          totalCredits:
            existing.totalCredits + newCourses.reduce((sum, course) => sum + course.credits, 0),
        };
      });
    },
  });
}

// Hook to update a course
export function useUpdateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ courseId, data }: { courseId: string; data: any }) => {
      const response = await fetch(`/api/student-courses/${courseId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(getApiErrorMessage(error, 'Failed to update course'));
      }
      return response.json();
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ['student-courses'] });
      const previousData = queryClient.getQueryData(['student-courses']);

      queryClient.setQueryData(['student-courses'], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          courses: old.courses.map((course: Course) =>
            course.id === variables.courseId
              ? { ...course, ...variables.data }
              : course
          )
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(['student-courses'], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['student-courses'] });
    },
  });
}

// Hook to delete a course
export function useDeleteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (courseId: string) => {
      const response = await fetch(`/api/student-courses/${courseId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(getApiErrorMessage(error, 'Failed to delete course'));
      }
      return response.json();
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ['student-courses'] });
      const previousData = queryClient.getQueryData(['student-courses']);

      queryClient.setQueryData(['student-courses'], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          courses: old.courses.filter((course: Course) => course.id !== variables),
          totalCredits: old.totalCredits - (old.courses.find((c: Course) => c.id === variables)?.credits || 0)
        };
      });

      return { previousData };
    },
    onError: (err, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(['student-courses'], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['student-courses'] });
    },
  });
}
