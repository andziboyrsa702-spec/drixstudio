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
      {/* Mode Switch Tabs */}
      <div className="mb-5 grid grid-cols-2 rounded-[3px] border border-[#252a33] bg-[#0c0e11] p-0.5">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`rounded-[2px] py-1.5 text-[12px] font-medium transition-colors ${
            mode === "signin"
              ? "bg-[#1e232b] text-[#eceef2]"
              : "text-[#7c8494] hover:text-[#c7cdd8]"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`rounded-[2px] py-1.5 text-[12px] font-medium transition-colors ${
            mode === "signup"
              ? "bg-[#1e232b] text-[#eceef2]"
              : "text-[#7c8494] hover:text-[#c7cdd8]"
          }`}
        >
          Create Account
        </button>
      </div>

      <form className="space-y-4" action={mode === "signin" ? signIn : signUp}>
        {mode === "signup" && (
          <label className="block space-y-1.5">
            <span className="block text-[11.5px] font-medium text-[#b8bfcc]">
              Producer / Display Name
            </span>
            <input
              name="display_name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Alex Rivera"
              maxLength={80}
              className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 text-[13px] text-[#eceef2] placeholder:text-[#555c6a] focus:border-[#e0a130] focus:outline-none"
            />
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="block text-[11.5px] font-medium text-[#b8bfcc]">Work Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="editor@studio.com"
            required
            className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 text-[13px] text-[#eceef2] placeholder:text-[#555c6a] focus:border-[#e0a130] focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="block text-[11.5px] font-medium text-[#b8bfcc]">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            placeholder="Minimum 8 characters"
            minLength={8}
            required
            className="h-9 w-full rounded-[3px] border border-[#2c323e] bg-[#0a0b0d] px-3 text-[13px] text-[#eceef2] placeholder:text-[#555c6a] focus:border-[#e0a130] focus:outline-none"
          />
        </label>

        {error && (
          <div
            role="alert"
            className="rounded-[3px] border border-[#6e2f2f] bg-[#241315] px-3 py-2 text-[12px] text-[#f3a8a8]"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="rounded-[3px] border border-[#2a5946] bg-[#11241c] px-3 py-2 text-[12px] text-[#8be0be]"
          >
            {message}
          </div>
        )}

        <button
          type="submit"
          className="h-9 w-full rounded-[3px] bg-[#e0a130] text-[12.5px] font-semibold text-[#0b0c0e] transition-colors hover:bg-[#f0b94e] cursor-pointer"
        >
          {mode === "signin" ? "Enter Production Workspace" : "Create Studio Account"}
        </button>
      </form>
    </div>
  );
}
