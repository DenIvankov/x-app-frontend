import { jwtDecode } from "jwt-decode";

export interface JwtPayload {
  name?: string;
  email?: string;
  sub?: string;
  iat?: number;
  exp?: number;
}

export const decodeJwt = (token: string): JwtPayload | null => {
  try {
    return jwtDecode<JwtPayload>(token);
  } catch {
    return null;
  }
};
