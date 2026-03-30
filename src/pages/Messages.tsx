import { useUsersControllerFindOne } from "@/shared/api/generated/karateAPI";
import type { User } from "@/shared/api/model";

function Messages() {
  const { data, isLoading, error, isError } = useUsersControllerFindOne("1");

  if (isLoading) return <div>Загрузка...</div>;
  if (isError)
    return (
      <div>
        Ошибка: {typeof error === "string" ? error : "Неизвестная ошибка"}
      </div>
    );
  if (!data) return <div>Пользователь не найден</div>;

  const user = data.data as unknown as User;
  console.log(user);

  return (
    <div>
      <h1>Пользователь</h1>
      <p>ID: {user.id}</p>
      <p>Имя: {user.name}</p>
      <p>Email: {user.email}</p>
      <p>Телефон: {user.phone}</p>
      <p>Роль: {user.role}</p>
    </div>
  );
}

export default Messages;
