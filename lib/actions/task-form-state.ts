export type CreateTaskFormState = {
  success: boolean;
  error: string | null;
};

export const initialCreateTaskFormState: CreateTaskFormState = {
  success: false,
  error: null,
};
