"use server";

import { cookies } from "next/headers";

import { env } from "@/config/env";
import { ADMIN_AUTH_COOKIE } from "@/lib/constants";

export async function checkAuth() {
  const cookieStore = await cookies();
  const password = cookieStore.get(ADMIN_AUTH_COOKIE)?.value;

  if (password !== env.ADMIN_PASSWORD) {
    throw new Error("Unauthorized");
  }
}

export async function login(password: string) {
  if (password === env.ADMIN_PASSWORD) {
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_AUTH_COOKIE, password, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });
    return true;
  }
  return false;
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_AUTH_COOKIE);
}

export async function isAuthenticated() {
  const cookieStore = await cookies();
  const password = cookieStore.get(ADMIN_AUTH_COOKIE)?.value;
  return password === env.ADMIN_PASSWORD;
}
