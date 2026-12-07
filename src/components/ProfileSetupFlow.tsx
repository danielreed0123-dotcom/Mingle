"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  GraduationCap,
  Heart,
  Loader2,
  Plus,
  Star,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AppNavbar } from "@/components/AppNavbar";
import { BottomDock } from "@/components/BottomDock";
import { CAMPUSES } from "@/lib/campuses";
import {
  ACADEMIC_LEVELS,
  FACULTY_NAMES,
  findFacultyByDepartment,
  GENDER_OPTIONS,
  getDepartmentsForFaculty,
  INTENT_OPTIONS,
  INTEREST_TAGS,
  LOOKING_FOR_GENDER_OPTIONS,
  MAX_BIO_LENGTH,
  MAX_INTERESTS,
  MAX_PHOTOS,
  MIN_INTERESTS,
  MIN_PHOTOS,
} from "@/lib/profile-options";
import {
  deleteStudentProfile,
  loadCurrentProfile,
  saveStudentProfile,
  type LocalPhotoDraft,
} from "@/lib/profile-service";
import { compressImageFile } from "@/lib/validation";
import type {
  GenderPreference,
  MingleProfile,
  UserIntent,
} from "@/types/mingle";

type ProfileStep = 1 | 2 | 3 | 4;

const STEP_TITLES: Record<Exclude<ProfileStep, 4>, string> = {
  1: "Photos",
  2: "Campus Basics",
  3: "Bio & Interests",
};

interface ProfileSetupFlowProps {
  mode?: "setup" | "edit";
}

export function ProfileSetupFlow({ mode = "setup" }: ProfileSetupFlowProps) {
  const launchCampus = CAMPUSES[0];

  const [step, setStep] = useState<ProfileStep>(1);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);

  // Step 1: Photos (2 to 6, Slot 1 = main clear face photo)
  const [photos, setPhotos] = useState<LocalPhotoDraft[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarSavedMessage, setAvatarSavedMessage] = useState<string | null>(null);

  // Step 2: Campus Basics
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState("20");
  const [gender, setGender] = useState("");
  const [lookingForGender, setLookingForGender] = useState<
    GenderPreference | ""
  >("");
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [step2Error, setStep2Error] = useState<string | null>(null);

  // Step 3: Bio, Intent & Interests
  const [bio, setBio] = useState("");
  const [intent, setIntent] = useState<UserIntent>("dating");
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState("");
  const [step3Error, setStep3Error] = useState<string | null>(null);

  // Saving & Deleting
  const [saving, setSaving] = useState(false);
  const [savedProfile, setSavedProfile] = useState<MingleProfile | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Live Preview photo swipe state
  const [previewPhotoIndex, setPreviewPhotoIndex] = useState(0);
  const [hasSwipedPreview, setHasSwipedPreview] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const pointerStartX = useRef<number | null>(null);
  const isDraggingPreview = useRef(false);

  useEffect(() => {
    let active = true;
    loadCurrentProfile()
      .then((existing) => {
        if (!active) return;
        if (!existing) {
          // Pre-fill Faculty & Department if user selected them during Sign-Up
          if (typeof window !== "undefined") {
            try {
              const raw = window.localStorage.getItem(
                "mingle_demo_signup_academic_v1"
              );
              if (raw) {
                const parsed = JSON.parse(raw) as {
                  faculty?: string;
                  department?: string;
                };
                if (parsed.faculty) setFaculty(parsed.faculty);
                if (parsed.department) setDepartment(parsed.department);
              }
            } catch {
              // ignore
            }
          }
          return;
        }
        setHasExistingProfile(true);
        setDisplayName(existing.display_name || "");
        setAge(String(existing.age || 20));
        setGender(existing.gender || "");
        setLookingForGender(existing.looking_for_gender || "");
        const resolvedFac =
          existing.faculty || findFacultyByDepartment(existing.department || "");
        setFaculty(resolvedFac);
        setDepartment(existing.department || "");
        setLevel(existing.level || "");
        setBio(existing.bio || "");
        setIntent(existing.intent || "dating");
        setInterests(existing.interests || []);
        setPhotos(
          (existing.photos || []).map((p) => ({
            id: p.id,
            previewUrl: p.url,
            remoteUrl: p.url,
          }))
        );
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (previewPhotoIndex >= photos.length && photos.length > 0) {
      setPreviewPhotoIndex(0);
    }
  }, [photos.length, previewPhotoIndex]);

  const availableDepartments = useMemo(
    () => getDepartmentsForFaculty(faculty),
    [faculty]
  );

  const resolvedDepartment = department;

  const selectedIntentLabel = useMemo(
    () => INTENT_OPTIONS.find((i) => i.value === intent)?.label ?? "Dating",
    [intent]
  );

  function goToNextPreviewPhoto() {
    if (photos.length <= 1) return;
    setPreviewPhotoIndex((prev) => (prev + 1) % photos.length);
    setHasSwipedPreview(true);
  }

  function goToPrevPreviewPhoto() {
    if (photos.length <= 1) return;
    setPreviewPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
    setHasSwipedPreview(true);
  }

  function handlePreviewPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (photos.length <= 1) return;
    pointerStartX.current = e.clientX;
    isDraggingPreview.current = true;
    setDragOffsetX(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePreviewPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDraggingPreview.current || pointerStartX.current === null) return;
    const delta = e.clientX - pointerStartX.current;
    // Clamp visual drag so it feels elastic and controlled
    setDragOffsetX(Math.max(-90, Math.min(90, delta)));
  }

  function handlePreviewPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDraggingPreview.current || pointerStartX.current === null) return;
    const delta = e.clientX - pointerStartX.current;
    isDraggingPreview.current = false;
    pointerStartX.current = null;
    setDragOffsetX(0);

    if (delta <= -38) {
      goToNextPreviewPhoto();
    } else if (delta >= 38) {
      goToPrevPreviewPhoto();
    }
  }

  function handlePreviewPointerCancel() {
    isDraggingPreview.current = false;
    pointerStartX.current = null;
    setDragOffsetX(0);
  }

  function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read photo."));
      reader.readAsDataURL(blob);
    });
  }

  async function materializePhotoDraft(file: File): Promise<LocalPhotoDraft> {
    const isImageByMime = file.type.startsWith("image/");
    const isImageByExt = /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(
      file.name
    );
    if (!isImageByMime && !(file.type === "" && isImageByExt)) {
      throw new Error("Only image files (JPG, PNG, WebP, HEIC) are supported.");
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error("Each photo must be under 15 MB.");
    }

    // Compress & materialize immediately so mobile OS file handles never go stale
    // and Live Card Preview never breaks.
    const processed = await compressImageFile(file, 1080, 0.8);
    const previewUrl = await blobToDataUrl(processed);
    return {
      id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      previewUrl,
      file: processed,
    };
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);
    setAvatarSavedMessage(null);

    try {
      const nextAvatar = await materializePhotoDraft(file);
      const previousFirst = photos[0];
      if (previousFirst && previousFirst.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previousFirst.previewUrl);
      }

      const nextPhotos =
        photos.length > 0 ? [nextAvatar, ...photos.slice(1)] : [nextAvatar];
      setPhotos(nextPhotos);
      setPreviewPhotoIndex(0);

      const canPersistImmediately =
        hasExistingProfile &&
        nextPhotos.length >= MIN_PHOTOS &&
        displayName.trim().length >= 2 &&
        Boolean(gender) &&
        Boolean(resolvedDepartment) &&
        Boolean(level) &&
        bio.trim().length >= 10 &&
        interests.length >= MIN_INTERESTS;

      if (canPersistImmediately) {
        setAvatarSaving(true);
        try {
          const { profile } = await saveStudentProfile({
            display_name: displayName,
            age: Number(age),
            gender,
            looking_for_gender: lookingForGender || "everyone",
            campus_id: launchCampus.id,
            campus_name: launchCampus.name,
            faculty: faculty || findFacultyByDepartment(resolvedDepartment),
            department: resolvedDepartment,
            level,
            bio,
            intent,
            interests,
            photos: nextPhotos,
          });
          setSavedProfile(profile);
          setPhotos(
            (profile.photos || []).map((p) => ({
              id: p.id,
              previewUrl: p.url,
              remoteUrl: p.url,
            }))
          );
          setAvatarSavedMessage("Avatar updated");
        } catch (err) {
          setPhotoError(
            err instanceof Error
              ? err.message
              : "Could not save avatar. Please try again."
          );
        } finally {
          setAvatarSaving(false);
        }
      } else {
        setAvatarSavedMessage("Avatar selected");
      }
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Could not read that photo. Please try another one."
      );
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function handleAddPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setPhotoError(null);
    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`You can upload up to ${MAX_PHOTOS} photos.`);
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    const nextDrafts: LocalPhotoDraft[] = [];

    for (const file of incoming) {
      try {
        const draft = await materializePhotoDraft(file);
        nextDrafts.push(draft);
      } catch (err) {
        setPhotoError(
          err instanceof Error
            ? err.message
            : "Could not read that photo. Please try another one."
        );
      }
    }

    if (nextDrafts.length > 0) {
      setPhotos((prev) => [...prev, ...nextDrafts]);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleRemovePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target && target.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
    setPhotoError(null);
  }

  function handleSetPrimary(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (!target) return prev;
      return [target, ...prev.filter((p) => p.id !== id)];
    });
    setPreviewPhotoIndex(0);
  }

  function handleStep1Continue() {
    if (photos.length < MIN_PHOTOS) {
      setPhotoError(
        `Please add at least ${MIN_PHOTOS} photos (with a clear face photo first).`
      );
      return;
    }
    setPhotoError(null);
    setStep(2);
  }

  function handleStep2Continue() {
    setStep2Error(null);
    if (displayName.trim().length < 2) {
      setStep2Error("Enter the name you'd like to show on campus (at least 2 letters).");
      return;
    }
    const numericAge = Number(age);
    if (Number.isNaN(numericAge) || numericAge < 18 || numericAge > 40) {
      setStep2Error("Age must be 18 or older.");
      return;
    }
    if (!gender) {
      setStep2Error("Please select your gender.");
      return;
    }
    if (!lookingForGender) {
      setStep2Error("Please select who you're looking for in Discovery.");
      return;
    }
    if (!faculty) {
      setStep2Error("Please select your faculty first.");
      return;
    }
    if (!resolvedDepartment) {
      setStep2Error("Please select your department.");
      return;
    }
    if (!level) {
      setStep2Error("Please select your academic level.");
      return;
    }
    setStep(3);
  }

  function toggleInterest(tag: string) {
    setStep3Error(null);
    setInterests((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((item) => item !== tag);
      }
      if (prev.length >= MAX_INTERESTS) {
        setStep3Error(`You can pick up to ${MAX_INTERESTS} interests.`);
        return prev;
      }
      return [...prev, tag];
    });
  }

  function handleAddCustomInterest() {
    const cleaned = customInterest.trim();
    if (!cleaned) return;
    if (cleaned.length > 24) {
      setStep3Error("Keep custom interests under 24 characters.");
      return;
    }
    if (interests.some((i) => i.toLowerCase() === cleaned.toLowerCase())) {
      setCustomInterest("");
      return;
    }
    if (interests.length >= MAX_INTERESTS) {
      setStep3Error(`You can pick up to ${MAX_INTERESTS} interests.`);
      return;
    }
    setInterests((prev) => [...prev, cleaned]);
    setCustomInterest("");
    setStep3Error(null);
  }

  async function handleSaveProfile() {
    setStep3Error(null);
    if (bio.trim().length < 10) {
      setStep3Error("Write a short bio (at least 10 characters) so matches have something to talk about.");
      return;
    }
    if (interests.length < MIN_INTERESTS) {
      setStep3Error(`Pick at least ${MIN_INTERESTS} interests to help us match you better.`);
      return;
    }

    setSaving(true);
    try {
      const { profile } = await saveStudentProfile({
        display_name: displayName,
        age: Number(age),
        gender,
        looking_for_gender: lookingForGender || "everyone",
        campus_id: launchCampus.id,
        campus_name: launchCampus.name,
        faculty,
        department: resolvedDepartment,
        level,
        bio,
        intent,
        interests,
        photos,
      });
      setSavedProfile(profile);
      setHasExistingProfile(true);
      setStep(4);
    } catch (err) {
      setStep3Error(
        err instanceof Error ? err.message : "Could not save profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await deleteStudentProfile();
      setPhotos([]);
      setDisplayName("");
      setAge("20");
      setGender("");
      setLookingForGender("");
      setFaculty("");
      setDepartment("");
      setLevel("");
      setBio("");
      setIntent("dating");
      setInterests([]);
      setSavedProfile(null);
      setHasExistingProfile(false);
      setShowDeleteModal(false);
      setStep(1);
    } finally {
      setDeleting(false);
    }
  }

  const isEditMode = mode === "edit" || hasExistingProfile;

  return (
    <div className="min-h-screen bg-[#FFFBF7] pb-24">
      <AppNavbar
        activePage="profile"
        rightAction={
          hasExistingProfile ? (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#7D6E82] transition hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete profile</span>
            </button>
          ) : undefined
        }
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
        {/* Page Hero Header */}
        <div className="animate-hero-in mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarSaving || loadingInitial}
              aria-label="Edit avatar profile picture"
              title="Edit avatar profile picture"
              className="group relative h-20 w-20 shrink-0 rounded-full border-2 border-[#F1E4E6] bg-white p-0.5 shadow-sm transition hover:border-[#E84A5F] focus:outline-none focus:ring-2 focus:ring-[#E84A5F]/30 disabled:opacity-70 sm:h-24 sm:w-24"
            >
              <div className="relative h-full w-full overflow-hidden rounded-full bg-[#FAF5F6]">
                {photos[0]?.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photos[0].previewUrl}
                    alt={displayName || "Profile avatar"}
                    className="h-full w-full object-cover object-[50%_20%] transition duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#B9AABF]">
                    <User className="h-8 w-8 sm:h-9 sm:w-9" />
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/20" />
              </div>

              <span className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#E84A5F] text-white shadow-sm transition group-hover:scale-105 sm:h-8 sm:w-8">
                {avatarSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </span>
            </button>

            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold tracking-wider text-[#E84A5F] uppercase">
                  {isEditMode ? "Profile settings" : "Onboarding · Profile"}
                </p>
                {avatarSavedMessage && !avatarSaving && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <Check className="h-3 w-3" />
                    {avatarSavedMessage}
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-3xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-4xl">
                {isEditMode ? "Update your " : "Build your "}
                <span className="font-serif font-normal italic text-[#E84A5F]">
                  profile
                </span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6E6273]">
                Show who you really are on {launchCampus.shortName}. Tap your
                avatar to update your profile picture anytime.
              </p>
            </div>
          </div>
        </div>

        {loadingInitial ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#6E6273]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#E84A5F]" />
            Loading your profile...
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left Column: Multi-step Form */}
            <div className="lg:col-span-7">
              {step !== 4 && (
                <div
                  style={{ animationDelay: "140ms" }}
                  className="animate-header-in mb-6"
                >
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#6E6273]">
                    <span>
                      Step {step} of 3 · {STEP_TITLES[step]}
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

              <div
                style={{ animationDelay: "280ms" }}
                className="animate-fade-up rounded-3xl border border-[#F1E4E6] bg-white p-6 shadow-sm sm:p-8"
              >
                <div key={step} className="animate-step-in">
                  {/* ================= STEP 1: PHOTOS ================= */}
                  {step === 1 && (
                    <div className="space-y-6">
                      <div>
                        <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-3xl">
                          Add your best{" "}
                          <span className="font-serif font-normal italic">
                            photos
                          </span>
                        </h2>
                        <p className="mt-1.5 text-sm text-[#6E6273]">
                          Upload {MIN_PHOTOS} to {MAX_PHOTOS} photos. Your first
                          photo should clearly show your face.
                        </p>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleAddPhotos}
                        className="sr-only"
                      />

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {Array.from({ length: MAX_PHOTOS }).map((_, idx) => {
                          const photo = photos[idx];
                          const isPrimarySlot = idx === 0;

                          if (photo) {
                            return (
                              <div
                                key={photo.id}
                                className={`animate-pop-in group relative aspect-[3/4] overflow-hidden rounded-2xl border ${
                                  isPrimarySlot
                                    ? "border-[#E84A5F] ring-2 ring-[#E84A5F]/20"
                                    : "border-[#EAE0E2]"
                                } bg-[#FAF5F6]`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={photo.previewUrl}
                                  alt={`Profile photo ${idx + 1}`}
                                  className="h-full w-full object-cover"
                                />

                                <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent p-2">
                                  {isPrimarySlot ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E84A5F] px-2 py-0.5 text-[10px] font-semibold text-white">
                                      <Star className="h-2.5 w-2.5 fill-current" />
                                      Main face
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleSetPrimary(photo.id)}
                                      className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white opacity-90 backdrop-blur-xs transition hover:bg-black/75"
                                    >
                                      Set main
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleRemovePhoto(photo.id)}
                                    aria-label="Remove photo"
                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={`empty-${idx}`}
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className={`flex aspect-[3/4] flex-col items-center justify-center rounded-2xl border-2 border-dashed px-3 text-center transition ${
                                isPrimarySlot
                                  ? "border-[#E84A5F]/50 bg-[#FFF7F8] hover:border-[#E84A5F]"
                                  : "border-[#E2D4D7] bg-[#FCF9FA] hover:border-[#E84A5F]/60 hover:bg-[#FFF7F8]"
                              }`}
                            >
                              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#E84A5F] shadow-xs">
                                {isPrimarySlot ? (
                                  <Camera className="h-4 w-4" />
                                ) : (
                                  <Plus className="h-4 w-4" />
                                )}
                              </div>
                              <span className="text-xs font-semibold text-[#1C1520]">
                                {isPrimarySlot
                                  ? "Main face photo"
                                  : idx === 1
                                    ? "Required photo"
                                    : "Optional"}
                              </span>
                              <span className="mt-0.5 text-[11px] text-[#7D7082]">
                                {isPrimarySlot ? "Clear face" : "Tap to add"}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between rounded-2xl bg-[#FCF9FA] px-4 py-3 text-xs text-[#5A4D61]">
                        <span>
                          <strong>{photos.length}</strong> of {MAX_PHOTOS} photos
                          added (minimum {MIN_PHOTOS})
                        </span>
                        <span className="text-[#8A7D90]">
                          Auto-compressed for campus data
                        </span>
                      </div>

                      {photoError && (
                        <div
                          role="alert"
                          className="animate-pop-in flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{photoError}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleStep1Continue}
                        className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98]"
                      >
                        Continue to Campus Basics
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  )}

                  {/* ================= STEP 2: CAMPUS BASICS ================= */}
                  {step === 2 && (
                    <div className="space-y-5">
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
                          Back to photos
                        </button>
                        <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-3xl">
                          The campus{" "}
                          <span className="font-serif font-normal italic">
                            basics
                          </span>
                        </h2>
                        <p className="mt-1 text-sm text-[#6E6273]">
                          Help fellow {launchCampus.shortName} students recognize
                          your faculty and level.
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-1.5 sm:col-span-2">
                          <label
                            htmlFor="display-name"
                            className="block text-sm font-semibold text-[#1C1520]"
                          >
                            Display name
                          </label>
                          <input
                            id="display-name"
                            type="text"
                            maxLength={32}
                            value={displayName}
                            onChange={(e) => {
                              setDisplayName(e.target.value);
                              setStep2Error(null);
                            }}
                            placeholder="e.g. Amaka or Tobi"
                            className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="age"
                            className="block text-sm font-semibold text-[#1C1520]"
                          >
                            Age
                          </label>
                          <input
                            id="age"
                            type="number"
                            min={18}
                            max={40}
                            value={age}
                            onChange={(e) => {
                              setAge(e.target.value);
                              setStep2Error(null);
                            }}
                            className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                          />
                        </div>
                      </div>

                      {/* Gender */}
                      <div className="space-y-2">
                        <span className="block text-sm font-semibold text-[#1C1520]">
                          I am a
                        </span>
                        <div className="grid grid-cols-3 gap-2.5">
                          {GENDER_OPTIONS.map((option) => {
                            const active = gender === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setGender(option.value);
                                  setStep2Error(null);
                                }}
                                className={`rounded-2xl border px-3 py-3 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${
                                  active
                                    ? "border-[#E84A5F] bg-[#FFF5F6] text-[#1C1520] ring-2 ring-[#E84A5F]/15"
                                    : "border-[#EAE0E2] bg-white text-[#5A4D61] hover:border-[#D6C3C8]"
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Looking for (controls Discovery feed gender filter) */}
                      <div className="space-y-2">
                        <span className="block text-sm font-semibold text-[#1C1520]">
                          {gender === "man"
                            ? "Man looking for"
                            : gender === "woman"
                              ? "Woman looking for"
                              : "Looking for"}
                        </span>
                        <div className="grid grid-cols-3 gap-2.5">
                          {LOOKING_FOR_GENDER_OPTIONS.map((option) => {
                            const active = lookingForGender === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => {
                                  setLookingForGender(option.value);
                                  setStep2Error(null);
                                }}
                                className={`rounded-2xl border px-3 py-3 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${
                                  active
                                    ? "border-[#E84A5F] bg-[#FFF5F6] text-[#1C1520] ring-2 ring-[#E84A5F]/15"
                                    : "border-[#EAE0E2] bg-white text-[#5A4D61] hover:border-[#D6C3C8]"
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                        {lookingForGender && (
                          <p className="animate-pop-in text-xs text-[#6E6273]">
                            {lookingForGender === "woman"
                              ? `You'll see women in your ${launchCampus.shortName} Discovery feed.`
                              : lookingForGender === "man"
                                ? `You'll see men in your ${launchCampus.shortName} Discovery feed.`
                                : `You'll see everyone in your ${launchCampus.shortName} Discovery feed.`}
                          </p>
                        )}
                      </div>

                      {/* Faculty & Department (must pick Faculty first) */}
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="faculty"
                            className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1520]"
                          >
                            <GraduationCap className="h-4 w-4 text-[#E84A5F]" />
                            Faculty / School
                          </label>
                          <select
                            id="faculty"
                            value={faculty}
                            onChange={(e) => {
                              setFaculty(e.target.value);
                              setDepartment("");
                              setStep2Error(null);
                            }}
                            className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                          >
                            <option value="">Select your faculty first</option>
                            {FACULTY_NAMES.map((fac) => (
                              <option key={fac} value={fac}>
                                {fac}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="department"
                            className="block text-sm font-semibold text-[#1C1520]"
                          >
                            Department
                          </label>
                          <select
                            id="department"
                            disabled={!faculty}
                            value={department}
                            onChange={(e) => {
                              setDepartment(e.target.value);
                              setStep2Error(null);
                            }}
                            className="w-full rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15 disabled:cursor-not-allowed disabled:bg-[#FAF5F6] disabled:text-[#8A7D90]"
                          >
                            <option value="">
                              {faculty
                                ? "Select your department"
                                : "Choose a faculty above first"}
                            </option>
                            {availableDepartments.map((dept) => (
                              <option key={dept} value={dept}>
                                {dept}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Level */}
                      <div className="space-y-2">
                        <span className="block text-sm font-semibold text-[#1C1520]">
                          Level
                        </span>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                          {ACADEMIC_LEVELS.map((lvl) => {
                            const active = level === lvl;
                            return (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => {
                                  setLevel(lvl);
                                  setStep2Error(null);
                                }}
                                className={`rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${
                                  active
                                    ? "border-[#E84A5F] bg-[#E84A5F] text-white shadow-xs"
                                    : "border-[#EAE0E2] bg-white text-[#5A4D61] hover:border-[#D6C3C8]"
                                }`}
                              >
                                {lvl === "Postgraduate" ? "PG" : lvl}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {step2Error && (
                        <div
                          role="alert"
                          className="animate-pop-in flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{step2Error}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleStep2Continue}
                        className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98]"
                      >
                        Continue to Bio &amp; Interests
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  )}

                  {/* ================= STEP 3: BIO, INTENT & INTERESTS ================= */}
                  {step === 3 && (
                    <div className="space-y-6">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setStep3Error(null);
                            setStep(2);
                          }}
                          className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6E6273] transition hover:text-[#1C1520]"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          Back to basics
                        </button>
                        <h2 className="text-2xl leading-tight font-medium tracking-tight text-[#1C1520] sm:text-3xl">
                          Your vibe &amp;{" "}
                          <span className="font-serif font-normal italic">
                            interests
                          </span>
                        </h2>
                        <p className="mt-1 text-sm text-[#6E6273]">
                          Let people know what you&apos;re looking for and what
                          you&apos;re into.
                        </p>
                      </div>

                      {/* Why I'm here */}
                      <div className="space-y-2">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1520]">
                          <Heart className="h-4 w-4 text-[#E84A5F]" />
                          Why I&apos;m here
                        </span>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {INTENT_OPTIONS.map((item) => {
                            const active = intent === item.value;
                            return (
                              <button
                                key={item.value}
                                type="button"
                                onClick={() => setIntent(item.value)}
                                className={`rounded-2xl border p-3.5 text-left transition-all duration-200 active:scale-[0.98] ${
                                  active
                                    ? "border-[#E84A5F] bg-[#FFF5F6] ring-2 ring-[#E84A5F]/15"
                                    : "border-[#EAE0E2] bg-white hover:border-[#D6C3C8]"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-semibold text-[#1C1520]">
                                    {item.label}
                                  </span>
                                  {active && (
                                    <Check className="h-4 w-4 text-[#E84A5F]" />
                                  )}
                                </div>
                                <p className="mt-1 text-[11px] leading-relaxed text-[#6E6273]">
                                  {item.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Short Bio */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="bio"
                            className="text-sm font-semibold text-[#1C1520]"
                          >
                            Short bio
                          </label>
                          <span className="text-xs text-[#8A7D90]">
                            {bio.length}/{MAX_BIO_LENGTH}
                          </span>
                        </div>
                        <textarea
                          id="bio"
                          rows={3}
                          maxLength={MAX_BIO_LENGTH}
                          value={bio}
                          onChange={(e) => {
                            setBio(e.target.value);
                            setStep3Error(null);
                          }}
                          placeholder="Final year CS student, always down for suya runs, Afrobeats playlists, or studying at the library..."
                          className="w-full resize-none rounded-2xl border border-[#E5D8DB] bg-white px-4 py-3 text-sm leading-relaxed text-[#1C1520] transition outline-none focus:border-[#E84A5F] focus:ring-2 focus:ring-[#E84A5F]/15"
                        />
                      </div>

                      {/* Interests Tags */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#1C1520]">
                            Interests
                          </span>
                          <span className="text-xs text-[#8A7D90]">
                            {interests.length}/{MAX_INTERESTS} selected (min{" "}
                            {MIN_INTERESTS})
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {Array.from(
                            new Set([...INTEREST_TAGS, ...interests])
                          ).map((tag) => {
                            const selected = interests.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleInterest(tag)}
                                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.96] ${
                                  selected
                                    ? "border-[#E84A5F] bg-[#E84A5F] text-white shadow-xs"
                                    : "border-[#E8DCE0] bg-[#FCF9FA] text-[#4A3E52] hover:border-[#D4BCC2]"
                                }`}
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </div>

                        {/* Add custom interest */}
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={24}
                            value={customInterest}
                            onChange={(e) => setCustomInterest(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddCustomInterest();
                              }
                            }}
                            placeholder="Add your own interest (e.g. Chess)"
                            className="flex-1 rounded-full border border-[#E5D8DB] bg-white px-4 py-2 text-xs text-[#1C1520] transition outline-none focus:border-[#E84A5F]"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomInterest}
                            className="btn-glass rounded-full px-4 py-2 text-xs font-semibold text-[#1C1520] transition"
                          >
                            Add
                          </button>
                        </div>
                      </div>

                      {step3Error && (
                        <div
                          role="alert"
                          className="animate-pop-in flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{step3Error}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSaveProfile}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98] disabled:opacity-60"
                      >
                        {saving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Saving your profile...
                          </>
                        ) : isEditMode ? (
                          "Save Profile Changes"
                        ) : (
                          "Complete Profile"
                        )}
                      </button>
                    </div>
                  )}

                  {/* ================= STEP 4: SAVED CONFIRMATION ================= */}
                  {step === 4 && savedProfile && (
                    <div className="space-y-6 py-4 text-center">
                      <div className="animate-pop-in mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#15803D]">
                        <CheckCircle2 className="h-7 w-7" />
                      </div>

                      <div>
                        <h2 className="text-3xl leading-tight font-medium tracking-tight text-[#1C1520]">
                          Looking good on{" "}
                          <span className="font-serif font-normal italic">
                            campus
                          </span>
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-[#6E6273]">
                          Your {launchCampus.shortName} profile is saved and
                          ready. You can edit your photos, bio, or interests
                          anytime.
                        </p>
                      </div>

                      <div className="flex flex-col gap-2.5">
                        <Link
                          href="/discover"
                          className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#E84A5F] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#D1364C] hover:shadow-md active:scale-[0.98]"
                        >
                          Start Discovering on {launchCampus.shortName}
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Link>
                        <div className="flex flex-col gap-2.5 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="btn-glass flex-1 rounded-full px-5 py-3 text-sm font-semibold text-[#4A3E52] transition"
                          >
                            Edit Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowDeleteModal(true)}
                            className="rounded-full border border-red-200 bg-red-50/70 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            Delete Profile
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Live Discovery Card Preview */}
            <aside
              style={{ animationDelay: "420ms" }}
              className="animate-fade-up lg:sticky lg:top-8 lg:col-span-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-[#7D7082] uppercase">
                  Live card preview
                </span>
                <span className="text-xs text-[#9C8FA3]">
                  How students see you
                </span>
              </div>

              <div className="overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white shadow-lg shadow-[#1C1520]/5">
                {/* Photo Area (Swipeable) */}
                <div
                  onPointerDown={handlePreviewPointerDown}
                  onPointerMove={handlePreviewPointerMove}
                  onPointerUp={handlePreviewPointerUp}
                  onPointerCancel={handlePreviewPointerCancel}
                  className={`relative aspect-[4/5] w-full overflow-hidden bg-[#1C1520] select-none ${
                    photos.length > 1 ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""
                  }`}
                >
                  {photos[previewPhotoIndex] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={photos[previewPhotoIndex].id}
                      src={photos[previewPhotoIndex].previewUrl}
                      alt="Profile preview"
                      draggable={false}
                      style={{
                        transform: `translateX(${dragOffsetX}px)`,
                        transition:
                          dragOffsetX === 0
                            ? "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)"
                            : "none",
                      }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center px-6 text-center text-[#CFC6D4]">
                      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
                        <User className="h-7 w-7 text-[#FF8C9B]" />
                      </div>
                      <p className="text-sm font-medium text-white">
                        Your main face photo appears here
                      </p>
                      <p className="mt-1 text-xs text-[#A89BB0]">
                        Add at least 2 photos to preview your swipe card
                      </p>
                    </div>
                  )}

                  {/* Swipe Hand Gesture Overlay (matches reference: clean pointing hand + curved arrow) */}
                  {photos.length >= 2 && !hasSwipedPreview && (
                    <div
                      aria-hidden="true"
                      className="animate-pop-in pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 pb-14"
                    >
                      <svg
                        viewBox="0 0 140 150"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="animate-swipe-hand h-28 w-28 drop-shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
                      >
                        {/* Curved swipe arrow above fingertip */}
                        <path
                          d="M96 34C78 24 56 24 38 35"
                          stroke="rgba(255,255,255,0.88)"
                          strokeWidth="6.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M46 21L35 36L52 40"
                          stroke="rgba(255,255,255,0.88)"
                          strokeWidth="6.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {/* Pointing hand silhouette */}
                        <path
                          d="M46 49C42.5 41.5 52.5 36.5 56.5 44L69 69V63.5C69 57.5 77.5 55.5 80.5 61L83.5 66.5C85.5 61.5 93 60.5 96 66L98.5 70.5C101 66.5 107.5 67 110 72.5L116 86.5C122.5 101.5 117 121.5 101.5 130C85.5 138.5 66 135 55.5 121.5L38 99C33.5 93.2 41 85.2 47.5 89.2L57.5 95.5L46 49Z"
                          fill="rgba(255,255,255,0.84)"
                        />
                      </svg>
                      <span className="rounded-full border border-white/25 bg-black/50 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white shadow-lg backdrop-blur-md">
                        Flip left to pass · Flip right to like
                      </span>
                    </div>
                  )}

                  {/* Photo indicator bars */}
                  {photos.length > 1 && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute inset-x-3 top-3 z-20 flex gap-1.5"
                    >
                      {photos.map((p, i) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPreviewPhotoIndex(i);
                            setHasSwipedPreview(true);
                          }}
                          aria-label={`View photo ${i + 1}`}
                          className={`h-1 flex-1 rounded-full transition-all ${
                            i === previewPhotoIndex
                              ? "bg-white"
                              : "bg-white/40 hover:bg-white/70"
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Bottom gradient overlay */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1520]/90 via-[#1C1520]/45 to-transparent p-5 pt-16 text-white">
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl leading-tight font-medium tracking-tight">
                        {displayName.trim() || "Your Name"}
                        {age ? `, ${age}` : ""}
                      </h3>
                      <BadgeCheck className="h-5 w-5 text-[#6EE7B7]" />
                    </div>
                    <p className="mt-1 text-xs text-[#E5DCE8]">
                      {resolvedDepartment || "Department"} ·{" "}
                      {level || "Level"} · {launchCampus.shortName}
                    </p>
                    <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium backdrop-blur-xs">
                      <Heart className="h-3 w-3 text-[#FF8C9B]" />
                      Here for: {selectedIntentLabel}
                    </div>
                  </div>
                </div>

                {/* Bio & Interests Footer */}
                <div className="space-y-3 p-5">
                  <p className="text-sm leading-relaxed text-[#463B4C]">
                    {bio.trim() ||
                      "Your short bio will appear here so matches know what to text you about."}
                  </p>

                  {interests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {interests.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[#FFF0F2] px-2.5 py-1 text-[11px] font-medium text-[#B91C3B]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Delete Profile Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#1C1520]/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!deleting) setShowDeleteModal(false);
          }}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-2xl border border-[#F1E4E6] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-xl leading-tight font-medium tracking-tight text-[#1C1520]">
              Delete your{" "}
              <span className="font-serif font-normal italic text-red-600">
                profile?
              </span>
            </h2>
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-red-800">
              <strong>Warning:</strong> This removes your photos, bio, and
              interests from the {launchCampus.shortName} discovery feed. You
              can recreate your profile anytime.
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="btn-glass rounded-full px-4 py-2.5 text-xs font-semibold text-[#5A4D61] transition disabled:opacity-60"
              >
                No, keep it
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Yes, delete it
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomDock active="profile" />
    </div>
  );
}
