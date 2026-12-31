"use server";
import { signOut } from "../../suite/auth";
export async function logout() { await signOut({ redirectTo: "/suite/login" }); }
