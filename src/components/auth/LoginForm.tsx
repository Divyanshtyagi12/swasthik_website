"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { FirebaseError } from "firebase/app";
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  ConfirmationResult,
  User,
} from "firebase/auth";

import { auth } from "@/lib/firebase/client";

const FIREBASE_ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-phone-number": "Please enter a valid phone number.",
  "auth/missing-phone-number": "Please enter your phone number.",
  "auth/too-many-requests": "Too many attempts. Please try again later.",
  "auth/quota-exceeded": "OTP limit reached. Please try again later.",
  "auth/invalid-verification-code": "Incorrect OTP. Please try again.",
  "auth/code-expired": "This OTP has expired. Please request a new one.",
  "auth/captcha-check-failed": "reCAPTCHA check failed. Please try again.",
  "auth/operation-not-allowed": "This login method is not enabled for this app.",
  "auth/billing-not-enabled": "SMS is not enabled for this app.",
  "auth/unauthorized-domain": "This website is not authorized for login.",
  "auth/popup-blocked": "Please allow popups to continue with Google.",
  "auth/account-exists-with-different-credential":
    "This email is already registered with a different login method.",
};

// The user backed out of the Google popup, so there is nothing to report.
const IGNORED_POPUP_ERRORS = [
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
];

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof FirebaseError) {
    return FIREBASE_ERROR_MESSAGES[error.code] || `${fallback} (${error.code})`;
  }

  return error instanceof Error ? error.message : fallback;
}

// Accepts Indian numbers without a country code, otherwise requires E.164.
function normalizePhoneNumber(input: string) {
  const value = input.replace(/[\s()-]/g, "");

  if (/^0?[6-9]\d{9}$/.test(value)) {
    return `+91${value.slice(-10)}`;
  }

  return /^\+[1-9]\d{7,14}$/.test(value) ? value : null;
}

export default function LoginForm({
  redirectTo = "/",
}: {
  redirectTo?: string;
}) {
  const router = useRouter();

  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");

  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);

  // Kept so a failed sync can be retried: an OTP can only be confirmed once.
  const [verifiedUser, setVerifiedUser] = useState<User | null>(null);

  const [needsName, setNeedsName] = useState(false);
  const [name, setName] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    return () => {
      recaptchaVerifier.current?.clear();
      recaptchaVerifier.current = null;
    };
  }, []);

  // Creates or updates the MongoDB user for the signed-in Firebase user.
  const syncUser = async (firebaseUser: User) => {
    // Get Firebase ID token
    const idToken = await firebaseUser.getIdToken();

    // Send token to our backend
    const response = await fetch("/api/auth/sync", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }

    if (!data.user.name) {
      setName(firebaseUser.displayName || "");
      setNeedsName(true);
      return;
    }

    setMessage("Login successful.");

    router.replace(redirectTo);
  };

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      setMessage("");

      const result = await signInWithPopup(auth, new GoogleAuthProvider());

      setVerifiedUser(result.user);

      await syncUser(result.user);
    } catch (error) {
      if (
        error instanceof FirebaseError &&
        IGNORED_POPUP_ERRORS.includes(error.code)
      ) {
        return;
      }

      console.error("Google sign-in error:", error);

      setMessage(getErrorMessage(error, "Failed to sign in with Google."));
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async () => {
    const normalizedPhoneNumber = normalizePhoneNumber(phoneNumber);

    if (!normalizedPhoneNumber) {
      setMessage("Please enter a valid phone number.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      setVerifiedUser(null);

      const verifier = new RecaptchaVerifier(
        auth,
        "recaptcha-container",
        { size: "normal" }
      );

      recaptchaVerifier.current = verifier;

      const result = await signInWithPhoneNumber(
        auth,
        normalizedPhoneNumber,
        verifier
      );

      setConfirmationResult(result);

      setMessage("OTP sent successfully.");
    } catch (error) {
      console.error("OTP error:", error);

      setMessage(getErrorMessage(error, "Failed to send OTP."));
    } finally {
      // A verifier is single use, so every attempt renders a new one.
      recaptchaVerifier.current?.clear();
      recaptchaVerifier.current = null;

      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (!confirmationResult) {
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      let firebaseUser = verifiedUser;

      if (!firebaseUser) {
        const result = await confirmationResult.confirm(otp.trim());

        firebaseUser = result.user;

        setVerifiedUser(firebaseUser);
      }

      await syncUser(firebaseUser);
    } catch (error) {
      console.error("OTP verification error:", error);

      setMessage(getErrorMessage(error, "Invalid OTP."));
    } finally {
      setLoading(false);
    }
  };

  const saveName = async () => {
    if (!verifiedUser) {
      return;
    }

    if (!name.trim()) {
      setMessage("Please enter your name.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const idToken = await verifiedUser.getIdToken();

      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ name }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save your name");
      }

      router.replace(redirectTo);
    } catch (error) {
      console.error("Save name error:", error);

      setMessage(getErrorMessage(error, "Failed to save your name."));
    } finally {
      setLoading(false);
    }
  };

  const changePhoneNumber = () => {
    setConfirmationResult(null);
    setVerifiedUser(null);
    setOtp("");
    setMessage("");
  };

  if (needsName) {
    return (
      <div className="max-w-md space-y-4">
        <label htmlFor="name" className="block font-medium">
          What&apos;s your name?
        </label>

        <input
          id="name"
          type="text"
          autoComplete="name"
          maxLength={100}
          placeholder="Your full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border p-3"
        />

        <button
          type="button"
          onClick={saveName}
          disabled={loading}
          className="rounded bg-black px-4 py-3 text-white"
        >
          {loading ? "Saving..." : "Continue"}
        </button>

        {message && <p>{message}</p>}
      </div>
    );
  }

  return (
    <div className="max-w-md space-y-4">
      {!confirmationResult ? (
        <>
          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={loading}
            className="w-full rounded border px-4 py-3 font-medium hover:bg-gray-50"
          >
            Continue with Google
          </button>

          <p className="text-center text-sm text-gray-500">or</p>

          <input
            type="tel"
            placeholder="+919876543210"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="w-full rounded border p-3"
          />

          <button
            type="button"
            onClick={sendOtp}
            disabled={loading}
            className="rounded bg-black px-4 py-3 text-white"
          >
            {loading ? "Please wait..." : "Send OTP"}
          </button>

          <div id="recaptcha-container" />
        </>
      ) : (
        <>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full rounded border p-3"
          />

          <button
            type="button"
            onClick={verifyOtp}
            disabled={loading}
            className="rounded bg-black px-4 py-3 text-white"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>

          <button
            type="button"
            onClick={changePhoneNumber}
            disabled={loading}
            className="ml-3 text-sm text-gray-600 underline"
          >
            Change number
          </button>
        </>
      )}

      {message && <p>{message}</p>}
    </div>
  );
}
