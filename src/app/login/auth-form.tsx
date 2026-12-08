"use client";

import { useState } from "react";
import { signIn, signUp } from "@/app/auth/actions";

export default function AuthForm({ error, message }: { error?: string; message?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  return (
    <form className="auth-form" action={mode === "signin" ? signIn : signUp}>
      {mode === "signup" && <label>Your name<input name="display_name" type="text" autoComplete="name" placeholder="Name shown in your workspace" maxLength={80}/></label>}
      <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
      <label>Password<input name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} placeholder="At least 8 characters" minLength={8} required/></label>
      {error && <p className="form-alert" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <button className="primary-button auth-submit" type="submit">{mode === "signin" ? "Sign in" : "Create account"}</button>
      <p className="auth-switch">{mode === "signin" ? "New to DRIX STUDIO?" : "Already have an account?"} <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create an account" : "Sign in instead"}</button></p>
    </form>
  );
}