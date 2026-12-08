"use client";

import { useState } from "react";
import { signIn, signUp } from "@/app/auth/actions";

export default function AuthForm({
  error,
  message
}: {
  error?: string;
  message?: string;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  return (
    <div>
      <div className="mb-6 grid grid-cols-2 rounded-lg bg-[#0b0b0b] p-1 border border-[#1f1f1f]">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`rounded-md py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
            mode === "signin"
              ? "bg-[#222222] text-white"
              : "text-[#7a7a7a] hover:text-[#cccccc]"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`rounded-md py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
            mode === "signup"
              ? "bg-[#222222] text-white"
              : "text-[#7a7a7a] hover:text-[#cccccc]"
          }`}
        >
          Create account
        </button>
      </div>

      <form className="space-y-4" action={mode === "signin" ? signIn : signUp}>
        {mode === "signup" && (
          <label className="block space-y-1.5">
            <span className="block text-[12px] font-medium text-[#b5b5b5]">Full name</span>
            <input
              name="display_name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              maxLength={80}
              className="h-10 w-full rounded-lg border border-[#282828] bg-[#0b0b0b] px-3.5 text-[13.5px] text-white placeholder:text-[#555555] transition-colors focus:border-[#555555] focus:outline-none"
            />
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="block text-[12px] font-medium text-[#b5b5b5]">Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@studio.com"
            required
            className="h-10 w-full rounded-lg border border-[#282828] bg-[#0b0b0b] px-3.5 text-[13.5px] text-white placeholder:text-[#555555] transition-colors focus:border-[#555555] focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="block text-[12px] font-medium text-[#b5b5b5]">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            placeholder="Minimum 8 characters"
            minLength={8}
            required
            className="h-10 w-full rounded-lg border border-[#282828] bg-[#0b0b0b] px-3.5 text-[13.5px] text-white placeholder:text-[#555555] transition-colors focus:border-[#555555] focus:outline-none"
          />
        </label>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[#4a2020] bg-[#1f1010] px-3.5 py-2.5 text-[12.5px] text-[#f0a5a5]"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="rounded-lg border border-[#1f4230] bg-[#0e1f16] px-3.5 py-2.5 text-[12.5px] text-[#8fd9b2]"
          >
            {message}
          </div>
        )}

        <button
          type="submit"
          className="mt-1 h-10 w-full rounded-lg bg-[#f2f2f2] text-[13px] font-medium text-[#0a0a0a] transition-colors hover:bg-white cursor-pointer"
        >
          {mode === "signin" ? "Continue" : "Create studio account"}
        </button>
      </form>
    </div>
  );
}
