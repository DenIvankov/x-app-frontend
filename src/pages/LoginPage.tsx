import { useForm } from "react-hook-form";
import { useAuthControllerLogin } from "@/shared/api/generated/karateAPI";
import { authService } from "@/app/api/authService";
import { useNavigate, Link } from "react-router";
import { useState } from "react";

const LoginPage = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string>("");

  const loginMutation = useAuthControllerLogin({
    mutation: {
      onSuccess: (data: any) => {
        const token = data.data.access_token;
        if (token) {
          authService.setToken(token);
          navigate("/Home");
        }
      },
      onError: (error: any) => {
        console.error("Login error:", error);
        console.error("Response data:", error.response?.data);
        console.error("Status:", error.response?.status);

        // Извлекаем сообщение об ошибке из ответа сервера
        const serverMessage = error.response?.data?.message;
        if (Array.isArray(serverMessage)) {
          // Ошибки валидации (массив)
          setError(serverMessage.join(", "));
        } else if (typeof serverMessage === "string") {
          // Одна ошибка от сервера
          setError(serverMessage);
        } else {
          setError("Ошибка входа. Проверьте email и пароль.");
        }
      },
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{
    email: string;
    password: string;
  }>();

  const onSubmit = (data: { email: string; password: string }) => {
    setError(""); // Сбрасываем ошибку перед отправкой
    loginMutation.mutate({ data });
  };

  return (
    <div className="min-h-screen flex">
      {/* Левая часть (только на десктопе) */}
      <div className="hidden lg:flex w-1/2 bg-black items-center justify-center">
        <h1 className="text-white text-6xl font-bold">X</h1>
      </div>

      {/* Правая часть */}
      <div className="flex w-full lg:w-1/2 items-center justify-center px-6">
        <div className="w-full max-w-sm">
          {/* Лого (мобилка) */}
          <div className="lg:hidden mb-10 text-4xl font-bold text-center">
            X
          </div>

          <h1 className="text-3xl font-bold mb-8">Войти в X</h1>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            {/* Сообщение об ошибке */}
            {(error || errors.email || errors.password) && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-full text-sm">
                {error || errors.email?.message || errors.password?.message}
              </div>
            )}

            <input
              {...register("email", {
                required: "Введите email",
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: "Неверный формат email",
                },
              })}
              placeholder="Email"
              className="border border-gray-300 rounded-full px-4 py-3 focus:outline-none focus:border-black"
            />

            <input
              {...register("password", {
                required: "Введите пароль",
                minLength: {
                  value: 6,
                  message: "Пароль должен быть не менее 6 символов",
                },
              })}
              type="password"
              placeholder="Пароль"
              className="border border-gray-300 rounded-full px-4 py-3 focus:outline-none focus:border-black"
            />

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="bg-black text-white rounded-full py-3 font-bold hover:bg-gray-900 transition disabled:opacity-50"
            >
              {loginMutation.isPending ? "Вход..." : "Войти"}
            </button>
          </form>

          {/* Разделитель */}
          <div className="my-6 flex items-center gap-2">
            <div className="flex-1 h-px bg-gray-300" />
            <span className="text-sm text-gray-500">или</span>
            <div className="flex-1 h-px bg-gray-300" />
          </div>

          {/* Кнопка регистрации */}
          <Link
            to="/register"
            className="w-full border border-gray-300 rounded-full py-3 font-bold hover:bg-gray-100 transition text-center block"
          >
            Создать аккаунт
          </Link>

          {/* Ссылка */}
          <p className="text-sm text-gray-500 mt-6">
            Нет аккаунта?{" "}
            <Link to="/register" className="text-blue-500 hover:underline">
              Зарегистрироваться
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
