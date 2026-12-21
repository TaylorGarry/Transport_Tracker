import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tokenStore } from "../../api/tokenStore";
import type { AuthUser } from "../../types/api";
import { authApi, type LoginRequest } from "./authApi";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (payload: LoginRequest & { remember: boolean }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState(() => tokenStore.get());
  const queryClient = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => authApi.me(),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (meQuery.error) {
      tokenStore.clear();
      setToken(null);
      queryClient.removeQueries({ queryKey: ["auth"] });
    }
  }, [meQuery.error, queryClient]);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data?.user ?? null,
      token,
      isLoading: Boolean(token) && meQuery.isLoading,
      async login(payload) {
        const data = await loginMutation.mutateAsync({
          identifier: payload.identifier,
          password: payload.password,
          replacementCode: payload.replacementCode,
        });
        tokenStore.set(data.token, payload.remember);
        setToken(data.token);
        queryClient.setQueryData(["auth", "me"], { user: data.user });
        return data.user;
      },
      async logout() {
        try {
          await authApi.logout();
        } finally {
          tokenStore.clear();
          setToken(null);
          queryClient.clear();
        }
      },
    }),
    [loginMutation, meQuery.data?.user, meQuery.isLoading, queryClient, token],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};
