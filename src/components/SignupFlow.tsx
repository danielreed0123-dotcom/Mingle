"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  HeartHandshake,
  IdCard,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { MingleLogo } from "@/components/MingleLogo";
import { CAMPUSES, getActiveCampuses, getCampusById } from "@/lib/campuses";
import {
  checkEmailVerificationStatus,
  mapFirebaseError,
  registerStudentAccount,
  resendVerificationEmail,
  signInStudentAccount,
  type SignupResult,
} from "@/lib/auth-service";
import {
  isValidEmailFormat,
  validateDob,
  validatePassword,
} from "@/lib/validation";
import type { VerificationMethod } from "@/types/mingle";
import { LegalModal } from "@/components/LegalModal";

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS: Record<Exclude<Step, 4>, string> = {
  1: "Campus & Age",
  2: "Student Verification",
  3: "Safety & Terms",
};

interface SignupFlowProps {
  initialAuthMode?: "signup" | "signin";
}

export function SignupFlow({ initialAuthMode = "signup" }: SignupFlowProps = {}) {
  const router = useRouter();
  const activeCampuses = useMemo(() => getActiveCampuses(), []);
  const [authMode, setAuthMode] = useState<"signup" | "signin">(initialAuthMode);
  const [step, setStep] = useState<Step>(1);

  // Sign-In state
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [signInError, setSignInError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Step 1 state
  const [campusId, setCampusId] = useState<string>(activeCampuses[0]?.id ?? "");
  const [dob, setDob] = useState<string>("");
  const [todayIso, setTodayIso] = useState<string | undefined>(undefined);
  const [step1Touched, setStep1Touched] = useState(false);

  // Step 2 state
  const [verificationMethod, setVerificationMethod] =
    useState<VerificationMethod>("school_email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [studentIdFile, setStudentIdFile] = useState<File | null>(null);
  const [studentIdPreview, setStudentIdPreview] = useState<string | null>(null);
  const [step2Error, setStep2Error] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 3 state
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [legalModal, setLegalModal] = useState<"terms" | "privacy" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Step 4 (post-signup verification) state
  const [signupResult, setSignupResult] = useState<SignupResult | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [emailVerifiedNow, setEmailVerifiedNow] = useState(false);

  const selectedCampus = useMemo(() => getCampusById(campusId), [campusId]);
  const dobCheck = useMemo(() => validateDob(dob), [dob]);
  const passwordCheck = useMemo(() => validatePassword(password), [password]);

  useEffect(() => {
    setTodayIso(new Date().toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    async function handleSignInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSignInError(null);
    if (!isValidEmailFormat(signInEmail)) {
      setSignInError("Please enter a valid email address.");
      return;
    }
    if (signInPassword.length < 6) {
      setSignInError("Please enter your password.");
      return;
    }
    setSigningIn(true);
    try {
      await signInStudentAccount(signInEmail, signInPassword);
      router.push("/");
    } catch (err) {
      setSignInError(mapFirebaseError(err));
    } finally {
      setSigningIn(false);
    }
  }

  return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    async function handleSignInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSignInError(null);
    if (!isValidEmailFormat(signInEmail)) {
      setSignInError("Please enter a valid email address.");
      return;
    }
    if (signInPassword.length < 6) {
      setSignInError("Please enter your password.");
      return;
    }
    setSigningIn(true);
    try {
      await signInStudentAccount(signInEmail, signInPassword);
      router.push("/");
    } catch (err) {
      setSignInError(mapFirebaseError(err));
    } finally {
      setSigningIn(false);
    }
  }

  return () => {
      if (studentIdPreview) URL.revokeObjectURL(studentIdPreview);
    };
  }, [studentIdPreview]);

  function handleStep1Continue() {
    setStep1Touched(true);
    if (!selectedCampus || !selectedCampus.active) return;
    if (!dobCheck.valid) return;
    setStep(2);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStep2Error("Please upload a clear photo (JPG, PNG, or WebP) of your Student ID.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStep2Error("Image is too large. Please choose a photo under 10 MB.");
      return;
    }
    if (studentIdPreview) URL.revokeObjectURL(studentIdPreview);
    setStudentIdFile(file);
    setStudentIdPreview(URL.createObjectURL(file));
    setStep2Error(null);
  }

  function removeStudentId() {
    if (studentIdPreview) URL.revokeObjectURL(studentIdPreview);
    setStudentIdFile(null);
    setStudentIdPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleStep2Continue() {
    setStep2Error(null);
    const trimmedEmail = email.trim();

    if (!isValidEmailFormat(trimmedEmail)) {
      setStep2Error("Please enter a valid email address.");
      return;
    }

    if (verificationMethod === "student_id" && !studentIdFile) {
      setStep2Error("Please upload a clear photo of your valid Student ID card.");
      return;
    }

    if (!passwordCheck.valid) {
      setStep2Error(passwordCheck.error ?? "Please enter a stronger password.");
      return;
    }

    setStep(3);
  }

  async function handleFinalSubmit() {
    if (!acceptedLegal || !selectedCampus) return;
    setSubmitError(null);
    setSubmitting(true);

    try {
      const result = await registerStudentAccount({
        email,
        password,
        dob,
        campus: selectedCampus,
        verificationMethod,
        studentIdFile,
      });
      setSignupResult(result);
      setResendCooldown(30);
      setStep(4);
    } catch (err) {
      setSubmitError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendEmail() {
    if (resendCooldown > 0) return;
    setVerifyFeedback(null);
    try {
      await resendVerificationEmail();
      setResendCooldown(30);
      setVerifyFeedback("A fresh verification link has been sent to your inbox.");
    } catch (err) {
      setVerifyFeedback(mapFirebaseError(err));
    }
  }

  async function handleCheckVerified() {
    setCheckingVerify(true);
    setVerifyFeedback(null);
    try {
      if (signupResult?.demoMode) {
        await new Promise((r) => setTimeout(r, 450));
        setEmailVerifiedNow(true);
        setVerifyFeedback("Demo mode: Email marked as verified! Ready for Profile setup.");
      } else {
        const { verified } = await checkEmailVerificationStatus();
        if (verified) {
          setEmailVerifiedNow(true);
          setVerifyFeedback("Your email is verified! You're ready to set up your profile.");
        } else {
          setVerifyFeedback(
            "Not verified yet. Open the link in your inbox (check Spam/Junk too), then tap again."
          );
        }
      }
    } catch (err) {
      setVerifyFeedback(mapFirebaseError(err));
    } finally {
      setCheckingVerify(false);
    }
  }

  async function handleSignInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSignInError(null);
    if (!isValidEmailFormat(signInEmail)) {
      setSignInError("Please enter a valid email address.");
      return;
    }
    if (signInPassword.length < 6) {
      setSignInError("Please enter your password.");
      return;
    }
    setSigningIn(true);
    try {
      await signInStudentAccount(signInEmail, signInPassword);
      router.push("/");
    } catch (err) {
      setSignInError(mapFirebaseError(err));
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFBF7] lg:grid lg:grid-cols-12">
      {/* Left Brand & Safety Trust Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#1C1520] p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#E84A5F]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          style={{ animationDelay: "-5.5s" }}
          className="animate-float-slow pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-[#FF9A8B]/15 blur-3xl"
        />

        <div className="relative z-10">
          <div className="animate-hero-in">
            <MingleLogo size="lg" textColorClass="text-white" />
          </div>

          <div className="animate-hero-in mt-12 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-[#FFD1D7]">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified students only · 18+
            </span>
            <h1 className="text-4xl leading-tight font-medium tracking-tight xl:text-[2.65rem]">
              Meet real people on{" "}
              <span className="font-serif font-normal italic text-[#FF7B8B]">
                your own campus.
              </span>
            </h1>
            <p className="max-w-md text-base leading-relaxed text-[#CFC6D4]">
              No randoms from 50km away. No fake profiles. Just verified
              university students looking for dating, friendships, or good vibes
              right where you study.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            <div
              style={{ animationDelay: "140ms" }}
              className="animate-fade-up flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.08]"
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E84A5F]/20 text-[#FF8C9B]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Safety &amp; privacy first
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[#BEB4C4]">
                  Every profile is student-verified. Hide your profile, pause
                  your account, or block &amp; report anyone in two taps.
                </p>
              </div>
            </div>

            <div
              style={{ animationDelay: "280ms" }}
              className="animate-fade-up flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.08]"
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Respectful, low-pressure dating
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-[#BEB4C4]">
                  Matching and messaging your matches is always free — never
                  pay-to-chat or pay-to-unlock contacts.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p
          style={{ animationDelay: "420ms" }}
          className="animate-fade-up relative z-10 text-xs text-[#9C8FA3]"
        >
          Built by students, for students · Launch campus: OAUSTECH
        </p>
      </aside>

      {/* Right Interactive Sign-Up Flow */}
      <main className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-14 lg:py-10">
        {/* Mobile Header */}
        <header className="mx-auto flex w-full max-w-lg items-center justify-between">
          <div className="lg:hidden">
            <MingleLogo size="md" />
          </div>
          <div className="hidden lg:block" />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#15803D]">
            <ShieldCheck className="h-3.5 w-3.5" />
            18+ Verified Campus Only
          </div>
        </header>

        <div className="mx-auto my-8 w-full max-w-lg">
          {/* Progress Bar for Steps 1–3 (only in Sign-Up mode) */}
          {authMode === "signup" && step !== 4 && (
            <div
              style={{ animationDelay: "140ms" }}
              className="animate-header-in mb-6"
            >
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#6E6273]">
                <span>
                  Step {step} of 3 · {STEP_LABELS[step]}
                </span>
                <span>{Math.round((step / 3) * 100)}%</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((s) => (
                  <div
                    key={s}
                    className="h-1.5 overflow-hidden rounded-full bg-[#EFE6E8]"
                  >
                    <div
                      className={`h-full rounded-full bg-[#E84A5F] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        s <= step ? "w-full" : "w-0"
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main Card */}
          <div
            style={{ animationDelay: "280ms" }}
            className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-8"
          >
            {authMode === "signin" ? (
              <form onSubmit={handleSignInSubmit} className="animate-step-in space-y-5">
                <div>
                  <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                    Welcome{" "}
                    <span className="font-serif font-normal italic text-[#E84A5F]">
                      back
                    </span>
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6E6273]">
                    Sign in to continue discovering and chatting on OAUSTECH.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="signin-email"
                    className="block text-sm font-semibold text-[#1C1520]"
                  >
                    Email address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    value={signInEmail}
                    onChange={(e) => {
                      setSignInEmail(e.target.value);
                      setSignInError(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="signin-password"
                    className="block text-sm font-semibold text-[#1C1520]"
                  >
                    Password
                  </label>
                  <input
                    id="signin-password"
                    type="password"
                    autoComplete="current-password"
                    value={signInPassword}
                    onChange={(e) => {
                      setSignInPassword(e.target.value);
                      setSignInError(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                  />
                </div>

                {signInError && (
                  <div
                    role="alert"
                    className="animate-pop-in flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{signInError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] active:scale-[0.98] disabled:opacity-60"
                >
                  {signingIn ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-[#6E6273]">
                  New to Mingle?{" "}
                  <button
                    type="button"
                    onClick={() => setAuthMode("signup")}
                    className="font-semibold text-[#E84A5F] underline"
                  >
                    Create an account
                  </button>
                </p>
              </form>
            ) : (
            <div key={step} className="animate-step-in">
            {/* ================= STEP 1: CAMPUS & DOB ================= */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                    Join your{" "}
                    <span className="font-serif font-normal italic">
                      campus
                    </span>
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6E6273]">
                    Mingle launches one campus at a time so everyone you see is
                    actually nearby.
                  </p>
                </div>

                {/* Campus Selection */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1520]">
                    <Building2 className="h-4 w-4 text-[#E84A5F]" />
                    Select your university
                  </label>
                  <div className="grid gap-2.5">
                    {CAMPUSES.map((campus) => {
                      const isSelected = campus.id === campusId;
                      async function handleSignInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSignInError(null);
    if (!isValidEmailFormat(signInEmail)) {
      setSignInError("Please enter a valid email address.");
      return;
    }
    if (signInPassword.length < 6) {
      setSignInError("Please enter your password.");
      return;
    }
    setSigningIn(true);
    try {
      await signInStudentAccount(signInEmail, signInPassword);
      router.push("/");
    } catch (err) {
      setSignInError(mapFirebaseError(err));
    } finally {
      setSigningIn(false);
    }
  }

  return (
                        <button
                          key={campus.id}
                          type="button"
                          disabled={!campus.active}
                          onClick={() => setCampusId(campus.id)}
                          className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                            !campus.active
                              ? "cursor-not-allowed border-[#F3ECEE] bg-[#FAF7F8] opacity-60"
                              : isSelected
                                ? "border-[#E84A5F] bg-[#FFF5F6] ring-2 ring-[#E84A5F]/15"
                                : "border-[#EAE0E2] bg-white hover:border-[#D9C7CB]"
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-[#1C1520]">
                                {campus.name}
                              </span>
                              <span className="rounded-md bg-[#F5EDF0] px-1.5 py-0.5 text-[11px] font-semibold text-[#5A4D61]">
                                {campus.shortName}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#6E6273]">
                              {campus.city} ·{" "}
                              {campus.active
                                ? "Active launch campus"
                                : "Expanding soon"}
                            </p>
                          </div>

                          {campus.active ? (
                            <div
                              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                isSelected
                                  ? "border-[#E84A5F] bg-[#E84A5F] text-white"
                                  : "border-[#D6C7CA]"
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </div>
                          ) : (
                            <span className="rounded-full bg-[#EFE7EA] px-2.5 py-0.5 text-[11px] font-medium text-[#7A6D80]">
                              Coming soon
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date of Birth (Strict 18+ Gate) */}
                <div className="space-y-2">
                  <label
                    htmlFor="dob"
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1520]"
                  >
                    <Calendar className="h-4 w-4 text-[#E84A5F]" />
                    Date of birth
                  </label>
                  <input
                    id="dob"
                    type="date"
                    value={dob}
                    max={todayIso}
                    onChange={(e) => {
                      setDob(e.target.value);
                      setStep1Touched(true);
                    }}
                    className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                  />

                  {dob && dobCheck.valid && dobCheck.age !== null && (
                    <p className="animate-pop-in flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Age verified: {dobCheck.age} years old (18+ confirmed)
                    </p>
                  )}

                  {step1Touched && !dobCheck.valid && dobCheck.error && (
                    <div
                      role="alert"
                      className="animate-pop-in flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{dobCheck.error}</span>
                    </div>
                  )}

                  <p className="text-xs text-[#7D7082]">
                    Your age will appear on your profile; your exact birthday
                    stays private.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleStep1Continue}
                  disabled={Boolean(dob && !dobCheck.valid)}
                  className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Continue
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            )}

            {/* ================= STEP 2: VERIFICATION ================= */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep2Error(null);
                      setStep(1);
                    }}
                    className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6E6273] transition hover:text-[#1C1520]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to campus
                  </button>
                  <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                    Create your{" "}
                    <span className="font-serif font-normal italic">
                      account
                    </span>
                  </h2>
                  <p className="mt-1 text-sm text-[#6E6273]">
                    Verify with your email address, or upload your{" "}
                    {selectedCampus?.shortName} Student ID for manual review.
                  </p>
                </div>

                {/* Method Toggle */}
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F7F1F2] p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationMethod("school_email");
                      setStep2Error(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      verificationMethod === "school_email"
                        ? "bg-white text-[#1C1520] shadow-xs"
                        : "text-[#6E6273] hover:text-[#1C1520]"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5 text-[#E84A5F]" />
                    Email Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationMethod("student_id");
                      setStep2Error(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      verificationMethod === "student_id"
                        ? "bg-white text-[#1C1520] shadow-xs"
                        : "text-[#6E6273] hover:text-[#1C1520]"
                    }`}
                  >
                    <IdCard className="h-3.5 w-3.5 text-[#E84A5F]" />
                    Student ID Photo
                  </button>
                </div>

                {/* Email Field */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-[#1C1520]"
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setStep2Error(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                  />
                </div>

                {/* Fallback Student ID Photo Upload */}
                {verificationMethod === "student_id" && (
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-[#1C1520]">
                      Upload Student ID photo
                    </label>

                    {!studentIdPreview ? (
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DFCFD3] bg-[#FCF9FA] px-4 py-6 text-center transition hover:border-[#E84A5F] hover:bg-[#FFF7F8]">
                        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F2] text-[#E84A5F]">
                          <Upload className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-semibold text-[#1C1520]">
                          Tap to upload or take a photo
                        </span>
                        <span className="mt-1 text-xs text-[#7D7082]">
                          Make sure your name, campus &amp; photo are readable.
                          Private to admins only.
                        </span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </label>
                    ) : (
                      <div className="relative overflow-hidden rounded-2xl border border-[#E5D8DB] bg-[#FAF5F6]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={studentIdPreview}
                          alt="Student ID preview"
                          className="max-h-48 w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={removeStudentId}
                          aria-label="Remove Student ID photo"
                          className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#1C1520]/80 text-white transition hover:bg-[#1C1520]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <div className="border-t border-[#EAE0E2] bg-white px-3.5 py-2 text-xs text-[#5A4D61]">
                          {studentIdFile?.name} · Compressed automatically on
                          upload
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Password */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="password"
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1520]"
                  >
                    <Lock className="h-3.5 w-3.5 text-[#E84A5F]" />
                    Create password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setStep2Error(null);
                      }}
                      placeholder="At least 8 characters with a number"
                      className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 pr-11 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-[#7D7082] hover:text-[#1C1520]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <p
                      className={`text-xs font-medium ${
                        passwordCheck.valid
                          ? "text-[#15803D]"
                          : "text-[#7D7082]"
                      }`}
                    >
                      {passwordCheck.valid
                        ? "Strong password"
                        : passwordCheck.error}
                    </p>
                  )}
                </div>

                {step2Error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{step2Error}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleStep2Continue}
                  className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98]"
                >
                  Review &amp; Continue
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            )}

            {/* ================= STEP 3: SAFETY & TERMS ================= */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitError(null);
                      setStep(2);
                    }}
                    className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6E6273] transition hover:text-[#1C1520]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to verification
                  </button>
                  <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                    Our campus safety{" "}
                    <span className="font-serif font-normal italic">
                      promise
                    </span>
                  </h2>
                  <p className="mt-1 text-sm text-[#6E6273]">
                    Quick check before we create your verified Mingle account.
                  </p>
                </div>

                {/* Summary Pill */}
                <div className="rounded-2xl border border-[#EFE4E6] bg-[#FCF9FA] p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#1C1520]">
                      {selectedCampus?.name}
                    </span>
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#15803D]">
                      {dobCheck.age} yrs · 18+
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#5A4D61]">
                    {email.trim().toLowerCase()} ·{" "}
                    {verificationMethod === "school_email"
                      ? "Email verification link"
                      : "Student ID photo (manual admin review)"}
                  </p>
                </div>

                {/* Community Rules */}
                <ul className="space-y-2.5 text-sm text-[#463B4C]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>
                      <strong>Be real &amp; respectful:</strong> No fake photos,
                      harassment, or unwanted explicit content.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>
                      <strong>You stay in control:</strong> Block, report, hide
                      your profile, or delete your data anytime.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>
                      <strong>Core dating stays free:</strong> Matching and
                      1-to-1 chat after a match are always free.
                    </span>
                  </li>
                </ul>

                {/* Terms & Privacy Checkbox */}
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#EAE0E2] p-4 transition hover:bg-[#FCF9FA]">
                  <input
                    type="checkbox"
                    checked={acceptedLegal}
                    onChange={(e) => setAcceptedLegal(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D6C7CA] accent-[#E84A5F]"
                  />
                  <span className="text-xs leading-relaxed text-[#463B4C]">
                    I confirm I am 18+ and a student at{" "}
                    <strong>{selectedCampus?.shortName}</strong>, and I agree to
                    Mingle&apos;s{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalModal("terms");
                      }}
                      className="font-bold text-[#E84A5F] underline"
                    >
                      Terms of Service
                    </button>{" "}
                    and{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalModal("privacy");
                      }}
                      className="font-bold text-[#E84A5F] underline"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!acceptedLegal || submitting}
                  onClick={handleFinalSubmit}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating your account...
                    </>
                  ) : verificationMethod === "school_email" ? (
                    "Create Account & Send Link"
                  ) : (
                    "Submit Student ID for Review"
                  )}
                </button>
              </div>
            )}

            {/* ================= STEP 4: VERIFICATION STATUS ================= */}
            {step === 4 && signupResult && (
              <div className="space-y-6 text-center">
                {signupResult.verificationMethod === "school_email" ? (
                  <>
                    <div
                      className={`animate-pop-in mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                        emailVerifiedNow
                          ? "bg-[#ECFDF5] text-[#15803D]"
                          : "bg-[#FFF0F2] text-[#E84A5F]"
                      }`}
                    >
                      {emailVerifiedNow ? (
                        <BadgeCheck className="h-7 w-7" />
                      ) : (
                        <Mail className="h-7 w-7" />
                      )}
                    </div>

                    <div>
                      <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                        {emailVerifiedNow ? (
                          <>
                            Ready to{" "}
                            <span className="font-serif font-normal italic">
                              Mingle
                            </span>
                          </>
                        ) : (
                          <>
                            Check your{" "}
                            <span className="font-serif font-normal italic">
                              inbox
                            </span>
                          </>
                        )}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[#6E6273]">
                        {emailVerifiedNow ? (
                          <>
                            Welcome to Mingle at{" "}
                            <strong>{selectedCampus?.shortName}</strong>. Next
                            up: build your campus profile.
                          </>
                        ) : (
                          <>
                            We sent a verification link to{" "}
                            <strong className="text-[#1C1520]">
                              {signupResult.email}
                            </strong>
                            . Tap the link to unlock your campus feed.
                          </>
                        )}
                      </p>
                    </div>

                    {verifyFeedback && (
                      <div
                        className={`rounded-xl px-4 py-3 text-xs font-medium ${
                          emailVerifiedNow
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border border-[#EFE4E6] bg-[#FCF9FA] text-[#5A4D61]"
                        }`}
                      >
                        {verifyFeedback}
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {!emailVerifiedNow ? (
                        <>
                          <button
                            type="button"
                            onClick={handleCheckVerified}
                            disabled={checkingVerify}
                            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1520] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#312638] disabled:opacity-60"
                          >
                            {checkingVerify ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                            I&apos;ve verified my email
                          </button>
                          <button
                            type="button"
                            onClick={handleResendEmail}
                            disabled={resendCooldown > 0}
                            className="btn-glass w-full rounded-full px-5 py-3 text-xs font-semibold text-[#5A4D61] transition disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {resendCooldown > 0
                              ? `Resend link in ${resendCooldown}s`
                              : "Resend verification link"}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => router.push("/profile/setup")}
                          className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D1364C] active:scale-[0.98]"
                        >
                          Continue to Profile Setup
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="animate-pop-in mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                      <Clock className="h-7 w-7" />
                    </div>

                    <div>
                      <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                        Student ID under{" "}
                        <span className="font-serif font-normal italic">
                          review
                        </span>
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-[#6E6273]">
                        Thanks! Our campus team has received your{" "}
                        <strong>{selectedCampus?.shortName}</strong> Student ID
                        for{" "}
                        <strong className="text-[#1C1520]">
                          {signupResult.email}
                        </strong>
                        . Most verifications are approved within 24 hours.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#EFE4E6] bg-[#FCF9FA] p-4 text-left text-xs leading-relaxed text-[#5A4D61]">
                      <p className="font-semibold text-[#1C1520]">
                        What happens next?
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        <li>
                          Your ID photo is kept private and only visible to
                          campus admins.
                        </li>
                        <li>
                          Once approved, your account switches to verified and
                          you can start matching on campus.
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setSignupResult(null);
                        setEmailVerifiedNow(false);
                        setVerifyFeedback(null);
                      }}
                      className="w-full rounded-2xl border border-[#EAE0E2] px-5 py-3 text-xs font-semibold text-[#5A4D61] transition-all duration-200 hover:bg-[#FAF5F6] active:scale-[0.98]"
                    >
                      Back to start
                    </button>
                  </>
                )}
              </div>
            )}
            </div>
            )}
          </div>
        </div>

        <footer className="mx-auto w-full max-w-lg text-center text-xs text-[#8A7D90]">
          Mingle · Campus-only dating &amp; social · 18+ verified students
        </footer>
      </main>

      <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
}
