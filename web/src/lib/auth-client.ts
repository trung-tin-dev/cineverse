import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: "http://localhost:4001", // Đang trỏ thẳng vào auth-service
});

export const { signIn, signUp, signOut, useSession } = authClient;