import { authStore } from "../store/authStore";

export const authService = {
  getToken: () => {
    return authStore.getState().access_token;
  },

  setToken: (token: string) => {
    authStore.getState().login(token);
  },

  clearToken: () => {
    authStore.getState().logout();
  },
};
