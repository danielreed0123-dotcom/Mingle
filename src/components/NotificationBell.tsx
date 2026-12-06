"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Heart,
  MessageCircleHeart,
  Sparkles,
} from "lucide-react";
import {
  fetchActivityNotifications,
  getSeenPlatformUpdateIds,
  markActivityNotificationsSeen,
  markAllPlatformUpdatesSeen,
  PLATFORM_UPDATES,
  type ActivityNotification,
} from "@/lib/notifications-service";

type NotificationTab = "activity" | "updates";

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("activity");
  const [activities, setActivities] = useState<ActivityNotification[]>([]);
  const [seenUpdateIds, setSeenUpdateIds] = useState<string[]>(() =>
    getSeenPlatformUpdateIds()
  );
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const syncNotifications = useCallback(async () => {
    try {
      const items = await fetchActivityNotifications();
      setActivities(items);
      setSeenUpdateIds(getSeenPlatformUpdateIds());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchActivityNotifications()
      .then((items) => {
        if (!mounted) return;
        setActivities(items);
        setSeenUpdateIds(getSeenPlatformUpdateIds());
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const handleSync = () => {
      void syncNotifications();
    };
    window.addEventListener("mingle-messages-changed", handleSync);
    window.addEventListener("mingle-notifications-changed", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      mounted = false;
      window.removeEventListener("mingle-messages-changed", handleSync);
      window.removeEventListener("mingle-notifications-changed", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [syncNotifications]);

  useEffect(() => {
    if (!open) return;

    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const unreadActivityCount = useMemo(
    () => activities.filter((a) => a.unread).length,
    [activities]
  );

  const unseenUpdatesCount = useMemo(
    () =>
      PLATFORM_UPDATES.filter((u) => !seenUpdateIds.includes(u.id)).length,
    [seenUpdateIds]
  );

  const totalUnread = unreadActivityCount + unseenUpdatesCount;

  function handleMarkTabRead() {
    if (activeTab === "activity") {
      markActivityNotificationsSeen();
      setActivities((prev) => prev.map((a) => ({ ...a, unread: false })));
    } else {
      markAllPlatformUpdatesSeen();
      setSeenUpdateIds(PLATFORM_UPDATES.map((u) => u.id));
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (next) void syncNotifications();
            return next;
          });
        }}
        aria-label="Notifications"
        aria-expanded={open}
        className="btn-glass relative flex h-10 w-10 items-center justify-center rounded-full text-[#1C1520] transition active:scale-95"
      >
        <Bell className="h-4 w-4" />
        {totalUnread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#E84A5F] px-1 text-[9px] font-bold text-white">
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-pop-in fixed inset-x-3 top-16 z-50 overflow-hidden rounded-3xl border border-[#F1E4E6] bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2.5 sm:w-[360px]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#F4EAEC] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#1C1520]">
              Notifications
            </h2>
            {(activeTab === "activity"
              ? unreadActivityCount > 0
              : unseenUpdatesCount > 0) && (
              <button
                type="button"
                onClick={handleMarkTabRead}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#E84A5F] transition hover:bg-[#FFF0F2]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark read
              </button>
            )}
          </div>

          {/* Two Category Tabs */}
          <div className="grid grid-cols-2 gap-1.5 border-b border-[#F4EAEC] bg-[#FCF9FA] p-2">
            <button
              type="button"
              onClick={() => setActiveTab("activity")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "activity"
                  ? "bg-white text-[#1C1520] shadow-xs"
                  : "text-[#6E6273] hover:text-[#1C1520]"
              }`}
            >
              <Heart className="h-3.5 w-3.5 text-[#E84A5F]" />
              <span>Messages &amp; Likes</span>
              {unreadActivityCount > 0 && (
                <span className="rounded-full bg-[#E84A5F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadActivityCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("updates")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "updates"
                  ? "bg-white text-[#1C1520] shadow-xs"
                  : "text-[#6E6273] hover:text-[#1C1520]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#E84A5F]" />
              <span>Updates</span>
              {unseenUpdatesCount > 0 && (
                <span className="rounded-full bg-[#E84A5F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unseenUpdatesCount}
                </span>
              )}
            </button>
          </div>

          {/* Content List */}
          <div className="max-h-80 overflow-y-auto p-2">
            {activeTab === "activity" ? (
              activities.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-xs font-semibold text-[#1C1520]">
                    {loading ? "Checking notifications..." : "All caught up"}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6E6273]">
                    New messages and profile likes will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {activities.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => {
                        markActivityNotificationsSeen();
                        setOpen(false);
                      }}
                      className={`flex items-start gap-3 rounded-2xl p-2.5 transition ${
                        item.unread
                          ? "bg-[#FFF5F6] hover:bg-[#FFECEF]"
                          : "hover:bg-[#FAF5F6]"
                      }`}
                    >
                      <div className="relative h-10 w-10 shrink-0">
                        {item.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.avatarUrl}
                            alt={item.title}
                            className="h-10 w-10 rounded-full object-cover object-[50%_20%]"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0F2] text-[#E84A5F]">
                            {item.kind === "message" ? (
                              <MessageCircleHeart className="h-4 w-4" />
                            ) : (
                              <Heart className="h-4 w-4" />
                            )}
                          </div>
                        )}
                        <span className="absolute -right-0.5 -bottom-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-[#E84A5F] text-white">
                          {item.kind === "message" ? (
                            <MessageCircleHeart className="h-2.5 w-2.5" />
                          ) : (
                            <Heart className="h-2.5 w-2.5 fill-current" />
                          )}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-[#1C1520]">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-[#8E7F93]">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#6E6273]">
                          {item.subtitle}
                        </p>
                      </div>

                      {item.unread && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E84A5F]" />
                      )}
                    </Link>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-1.5">
                {PLATFORM_UPDATES.map((update) => {
                  const isUnseen = !seenUpdateIds.includes(update.id);
                  return (
                    <div
                      key={update.id}
                      className={`rounded-2xl border p-3 transition ${
                        isUnseen
                          ? "border-[#F9D2D8] bg-[#FFF7F8]"
                          : "border-[#F2E6E8] bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            update.tag === "New"
                              ? "bg-[#E84A5F] text-white"
                              : update.tag === "Fix"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {update.tag}
                        </span>
                        <span className="text-[10px] text-[#8E7F93]">
                          {formatRelativeTime(update.publishedAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-[#1C1520]">
                        {update.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#6E6273]">
                        {update.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
