"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, { error: "" });

  return (
    <form action={formAction} className="grid gap-4">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          placeholder="dispatch@relay.example"
          className="input"
        />
      </div>

      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="input"
        />
      </div>

      {state.error && (
        <p
          role="alert"
          className="border-2 border-ink bg-[#fee2e2] px-3.5 py-2.5 font-mono text-[13.5px] font-semibold"
        >
          ✕ {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn btn-blue w-full">
        {pending ? "Checking…" : "Enter panel →"}
      </button>
    </form>
  );
}
