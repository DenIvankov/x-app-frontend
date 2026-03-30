import { useForm } from "react-hook-form";
import { useAuthControllerRegister } from "@/shared/api/generated/karateAPI";
import { authService } from "@/app/api/authService";
import { useNavigate, Link } from "react-router";
import { useState } from "react";

const RegisterPage = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string>("");

  const registerMutation = useAuthControllerRegister({
    mutation: {
      onSuccess: (data: any) => {
        const token = data.data.access_token;
        if (token) {
          authService.setToken(token);
          navigate("/Home");
        }
      },
      onError: (error: any) => {
        console.error("Register error:", error);
        console.error("Response data:", error.response?.data);

        // Извлекаем сообщение об ошибке из ответа сервера
        const serverMessage = error.response?.data?.message;
        if (Array.isArray(serverMessage)) {
          // Ошибки валидации (массив)
          setError(serverMessage.join(", "));
        } else if (typeof serverMessage === "string") {
          // Одна ошибка от сервера
          setError(serverMessage);
        } else {
          setError("Ошибка регистрации. Попробуйте другой email.");
        }
      },
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{
    name: string;
    email: string;
    password: string;
  }>();

  const onSubmit = (data: {
    name: string;
    email: string;
    password: string;
  }) => {
    setError(""); // Сбрасываем ошибку перед отправкой
    registerMutation.mutate({ data });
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

          <h1 className="text-3xl font-bold mb-8">Создать аккаунт</h1>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            {/* Сообщение об ошибке */}
            {(error || errors.name || errors.email || errors.password) && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-full text-sm">
                {error ||
                  errors.name?.message ||
                  errors.email?.message ||
                  errors.password?.message}
              </div>
            )}

            <input
              {...register("name", {
                required: "Введите имя",
                minLength: {
                  value: 2,
                  message: "Имя должно быть не менее 2 символов",
                },
              })}
              placeholder="Имя"
              className="border border-gray-300 rounded-full px-4 py-3 focus:outline-none focus:border-black"
            />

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
              disabled={registerMutation.isPending}
              className="bg-black text-white rounded-full py-3 font-bold hover:bg-gray-900 transition disabled:opacity-50"
            >
              {registerMutation.isPending
                ? "Регистрация..."
                : "Зарегистрироваться"}
            </button>
          </form>

          {/* Разделитель */}
          <div className="my-6 flex items-center gap-2">
            <div className="flex-1 h-px bg-gray-300" />
            <span className="text-sm text-gray-500">или</span>
            <div className="flex-1 h-px bg-gray-300" />
          </div>

          {/* Кнопка входа */}
          <Link
            to="/login"
            className="w-full border border-gray-300 rounded-full py-3 font-bold hover:bg-gray-100 transition text-center block"
          >
            Войти
          </Link>

          {/* Ссылка */}
          <p className="text-sm text-gray-500 mt-6">
            Уже есть аккаунт?{" "}
            <Link to="/login" className="text-blue-500 hover:underline">
              Войти
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
