import { fetchCategories, fetchTasks, fetchUsers } from "@/lib/tasks";
import { TaskBoard } from "@/components/tasks/TaskBoard";
import { TaskListError } from "@/components/tasks/TaskListError";

export async function TaskBoardLoader() {
  const [taskResult, categoryResult, usersResult] = await Promise.all([
    fetchTasks(),
    fetchCategories(),
    fetchUsers(),
  ]);

  if (taskResult.error) {
    return <TaskListError message={taskResult.error} />;
  }

  if (categoryResult.error) {
    return <TaskListError message={categoryResult.error} />;
  }

  if (usersResult.error) {
    return <TaskListError message={usersResult.error} />;
  }

  const { myTasks, teamTasks, currentUserId } = taskResult;

  if (!currentUserId) {
    return (
      <TaskListError message="ログイン情報を取得できませんでした。" />
    );
  }

  return (
    <TaskBoard
      myTasks={myTasks}
      teamTasks={teamTasks}
      categories={categoryResult.categories}
      members={usersResult.members}
      currentUserId={currentUserId}
    />
  );
}
