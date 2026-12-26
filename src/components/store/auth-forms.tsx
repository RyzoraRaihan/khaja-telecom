"use client";

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import {
  login,
  register,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
  saveAddress,
} from "@/app/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  return (
    <ActionForm action={login} buttonLabel="Sign in" pendingText="Signing in…">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="login-email">Email</label>
        <input id="login-email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="login-password">Password</label>
        <input id="login-password" name="password" type="password" required autoComplete="current-password" className="field" />
      </div>
      <div className="flex items-center justify-between text-sm">
        <Link href="/forgot-password" className="link-quiet">Forgot password?</Link>
      </div>
    </ActionForm>
  );
}

export function RegisterForm() {
  return (
    <ActionForm action={register} buttonLabel="Create account" pendingText="Creating account…">
      <div>
        <label className="label" htmlFor="reg-name">Full name</label>
        <input id="reg-name" name="full_name" required autoComplete="name" maxLength={80} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="reg-email">Email</label>
        <input id="reg-email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="reg-phone">Phone (optional)</label>
        <input id="reg-phone" name="phone" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="reg-password">Password</label>
        <input id="reg-password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
        <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
      </div>
    </ActionForm>
  );
}

export function ForgotForm() {
  return (
    <ActionForm action={forgotPassword} buttonLabel="Send reset link" pendingText="Sending…">
      <div>
        <label className="label" htmlFor="fp-email">Email</label>
        <input id="fp-email" name="email" type="email" required autoComplete="email" className="field" />
      </div>
    </ActionForm>
  );
}

export function ResetForm() {
  return (
    <ActionForm action={resetPassword} buttonLabel="Save new password" pendingText="Saving…">
      <div>
        <label className="label" htmlFor="rp-password">New password</label>
        <input id="rp-password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="rp-confirm">Confirm new password</label>
        <input id="rp-confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </div>
    </ActionForm>
  );
}

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  return (
    <ActionForm action={updateProfile} buttonLabel="Save profile" pendingText="Saving…" buttonClassName="btn btn-dark">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pf-name">Full name</label>
          <input id="pf-name" name="full_name" defaultValue={fullName} required maxLength={80} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="pf-phone">Phone</label>
          <input id="pf-phone" name="phone" defaultValue={phone} inputMode="tel" placeholder="01XXXXXXXXX" className="field" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Email</label>
          <input value={email} disabled className="field bg-mist opacity-80" />
          <p className="mt-1 text-xs text-muted">Email is used for sign in and cannot be changed here.</p>
        </div>
      </div>
    </ActionForm>
  );
}

export function ChangePasswordForm() {
  return (
    <ActionForm action={changePassword} buttonLabel="Change password" pendingText="Saving…" buttonClassName="btn btn-dark">
      <div>
        <label className="label" htmlFor="cp-current">Current password</label>
        <input id="cp-current" name="current" type="password" required autoComplete="current-password" className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cp-new">New password</label>
          <input id="cp-new" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="cp-confirm">Confirm new password</label>
          <input id="cp-confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
        </div>
      </div>
    </ActionForm>
  );
}

export function AddressForm({
  address,
  divisions,
}: {
  address?: {
    id: string;
    label: string;
    full_name: string;
    phone: string;
    division: string;
    district: string;
    upazila: string;
    address: string;
    is_default: boolean;
  };
  divisions: string[];
}) {
  return (
    <ActionForm action={saveAddress} buttonLabel={address ? "Update address" : "Add address"} pendingText="Saving…" buttonClassName="btn btn-dark">
      <input type="hidden" name="id" value={address?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`ad-label-${address?.id ?? "new"}`}>Label</label>
          <input id={`ad-label-${address?.id ?? "new"}`} name="label" defaultValue={address?.label ?? "Home"} className="field" maxLength={30} />
        </div>
        <div>
          <label className="label" htmlFor={`ad-name-${address?.id ?? "new"}`}>Full name</label>
          <input id={`ad-name-${address?.id ?? "new"}`} name="full_name" defaultValue={address?.full_name ?? ""} required className="field" maxLength={80} />
        </div>
        <div>
          <label className="label" htmlFor={`ad-phone-${address?.id ?? "new"}`}>Phone</label>
          <input id={`ad-phone-${address?.id ?? "new"}`} name="phone" defaultValue={address?.phone ?? ""} required inputMode="tel" className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`ad-div-${address?.id ?? "new"}`}>Division</label>
          <select id={`ad-div-${address?.id ?? "new"}`} name="division" defaultValue={address?.division ?? ""} required className="field">
            <option value="">Select division</option>
            {divisions.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`ad-dist-${address?.id ?? "new"}`}>District</label>
          <input id={`ad-dist-${address?.id ?? "new"}`} name="district" defaultValue={address?.district ?? ""} required className="field" maxLength={60} />
        </div>
        <div>
          <label className="label" htmlFor={`ad-upa-${address?.id ?? "new"}`}>Upazila / Thana</label>
          <input id={`ad-upa-${address?.id ?? "new"}`} name="upazila" defaultValue={address?.upazila ?? ""} required className="field" maxLength={80} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`ad-addr-${address?.id ?? "new"}`}>Full address</label>
          <textarea id={`ad-addr-${address?.id ?? "new"}`} name="address" defaultValue={address?.address ?? ""} required rows={2} className="field" maxLength={400} />
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="is_default" value="1" defaultChecked={address?.is_default ?? false} className="h-4 w-4 accent-black" />
          Use as default address
        </label>
      </div>
    </ActionForm>
  );
}
