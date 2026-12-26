"use client";

import { ActionForm } from "@/components/action-form";
import { adminLogin } from "@/app/actions/admin-auth";

export function AdminLoginForm() {
  return (
    <ActionForm action={adminLogin} buttonLabel="Sign in to admin" pendingText="Checking…">
      <div>
        <label className="label" htmlFor="admin-email">Admin email</label>
        <input id="admin-email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="admin-password">Password</label>
        <input id="admin-password" name="password" type="password" required autoComplete="current-password" className="field" />
      </div>
    </ActionForm>
  );
}
