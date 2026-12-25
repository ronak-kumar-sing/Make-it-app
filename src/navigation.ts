/** Route names and params used with React Navigation's hooks. */
export type AppRoutes = {
  TaskDetail: { taskId: string };
  AddTask: undefined;
  Settings: { section?: string } | undefined;
};
