"use client";

import { useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  Phone,
  User,
  Users,
  X,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn, formatDateShort, formatINR } from "@/lib/utils";
import type { GuestBreakdown } from "@/types";

export interface HostBookingLineItem {
  title: string;
  subtitle: string;
  metaLabel?: string;
  quantity: number;
  unitPrice: number;
  checkIn?: string;
  checkOut?: string;
  date?: string;
  timeSlot?: string;
  guests?: number;
  guestBreakdown?: GuestBreakdown;
}

export interface HostBookingRecord {
  id: string;
  referenceCode: string;
  createdAt: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  hostSubtotal: number;
  commissionDeducted?: number;
  hostNetEarnings?: number;
  notes?: string | null;
  items: HostBookingLineItem[];
}

type CalendarViewMode = "month" | "week" | "day";

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getBookingActiveDates(booking: HostBookingRecord): string[] {
  const keys = new Set<string>();
  for (const item of booking.items) {
    if (item.checkIn && item.checkOut && item.checkOut > item.checkIn) {
      let cur = parseDateKey(item.checkIn);
      const end = parseDateKey(item.checkOut);
      let guard = 0;
      while (cur < end && guard < 60) {
        keys.add(toDateKey(cur));
        cur = addDays(cur, 1);
        guard += 1;
      }
    } else if (item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
      keys.add(item.date);
    }
  }
  if (keys.size === 0 && booking.createdAt) {
    keys.add(toDateKey(new Date(booking.createdAt)));
  }
  return Array.from(keys);
}

export function getStatusColor(status: string): string {
  const s = status.toLowerCase();
  if (s === "confirmed") return "bg-[#23865A]/15 text-[#23865A] border-[#23865A]/30";
  if (s === "upcoming") return "bg-[#EAF4FB] text-[#056CB9] border-[#056CB9]/30";
  if (s === "pending") return "bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40";
  return "bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]";
}

function BookingFullDetailCard({
  booking,
  onOpenModal,
}: {
  booking: HostBookingRecord;
  onOpenModal?: (b: HostBookingRecord) => void;
}) {
  return (
    <div className="rounded-[16px] border border-[#E8E7E2] bg-[#FAF9F5] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E7E2] pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{booking.referenceCode}</Badge>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                getStatusColor(booking.status)
              )}
            >
              {booking.status}
            </span>
            <span className="text-[12px] text-[#666666]">
              Booked on {formatDateShort(booking.createdAt)}
            </span>
          </div>
          <h4 className="text-[18px] font-bold text-[#171717]">
            {booking.customerName}
          </h4>
        </div>

        <div className="text-right">
          <span className="text-[18px] font-bold text-[#23865A]">
            Net: {formatINR(booking.hostNetEarnings ?? booking.hostSubtotal)}
          </span>
          <p className="text-[11px] text-[#666666]">
            Gross {formatINR(booking.hostSubtotal)} − Commission{" "}
            {formatINR(booking.commissionDeducted ?? 0)}
          </p>
        </div>
      </div>

      {/* Customer Personal & Contact Details */}
      <div className="rounded-[12px] border border-[#E8E7E2] bg-white p-4 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
          Customer Contact &amp; Personal Details
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-[13px]">
          <div className="flex items-center gap-2 font-semibold text-[#171717]">
            <User className="h-4 w-4 text-[#056CB9] shrink-0" />
            <span>{booking.customerName}</span>
          </div>
          <a
            href={`mailto:${booking.customerEmail}`}
            className="flex items-center gap-2 text-[#056CB9] hover:underline truncate"
          >
            <Mail className="h-4 w-4 shrink-0" />
            <span className="truncate">{booking.customerEmail}</span>
          </a>
          <a
            href={`tel:${booking.customerPhone}`}
            className="flex items-center gap-2 text-[#056CB9] hover:underline"
          >
            <Phone className="h-4 w-4 shrink-0" />
            <span>{booking.customerPhone}</span>
          </a>
        </div>
        {booking.notes && (
          <p className="pt-1 text-[13px] text-[#444444]">
            <span className="font-semibold text-[#171717]">Guest Notes / Preferences: </span>
            {booking.notes}
          </p>
        )}
      </div>

      {/* Calendar Dates & Booked Listings */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
          Reservation Calendar &amp; Guest Details
        </p>
        {booking.items.map((item, idx) => (
          <div
            key={`${booking.id}-detail-${idx}`}
            className="rounded-[12px] border border-[#E8E7E2] bg-white p-3.5 space-y-1.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[14px] font-bold text-[#171717]">
                  {item.title}
                </p>
                <p className="text-[12px] text-[#666666]">{item.subtitle}</p>
              </div>
              <span className="text-[14px] font-bold text-[#056CB9] shrink-0">
                {formatINR(item.unitPrice * item.quantity)}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-1 text-[12px] text-[#444444]">
              {item.checkIn && item.checkOut && (
                <span className="inline-flex items-center gap-1 font-medium">
                  <CalendarIcon className="h-3.5 w-3.5 text-[#056CB9]" />
                  Check-in: {item.checkIn} · Check-out: {item.checkOut}
                </span>
              )}
              {item.date && (
                <span className="inline-flex items-center gap-1 font-medium">
                  <CalendarIcon className="h-3.5 w-3.5 text-[#056CB9]" />
                  Date: {item.date}
                </span>
              )}
              {item.timeSlot && (
                <span className="inline-flex items-center gap-1 font-medium">
                  <Clock className="h-3.5 w-3.5 text-[#056CB9]" />
                  {item.timeSlot}
                </span>
              )}
              {item.guestBreakdown && (
                <span className="inline-flex items-center gap-1 font-medium">
                  <Users className="h-3.5 w-3.5 text-[#056CB9]" />
                  {item.guestBreakdown.adults} Adults
                  {item.guestBreakdown.children > 0
                    ? `, ${item.guestBreakdown.children} Children`
                    : ""}
                  {item.guestBreakdown.infants > 0
                    ? `, ${item.guestBreakdown.infants} Infants (Free)`
                    : ""}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {onOpenModal && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenModal(booking)}
          >
            Open Full Summary Modal
          </Button>
        </div>
      )}
    </div>
  );
}

export function BookingDetailsModal({
  booking,
  onClose,
  onUpdateStatus,
  updatingStatus = false,
}: {
  booking: HostBookingRecord | null;
  onClose: () => void;
  onUpdateStatus?: (
    bookingId: string,
    status: "Upcoming" | "Completed"
  ) => Promise<void>;
  updatingStatus?: boolean;
}) {
  if (!booking) return null;

  const canMarkUpcoming = booking.status === "Confirmed";
  const canMarkCompleted =
    booking.status === "Confirmed" || booking.status === "Upcoming";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[20px] border border-[#E8E7E2] bg-white p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E7E2] pb-4">
          <div>
            <Badge tone="blue">Booking &amp; Customer Details</Badge>
            <h3 className="mt-1 text-[20px] font-bold text-[#171717]">
              Reservation {booking.referenceCode}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking details"
            className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E8E7E2] text-[#666666] hover:bg-[#FAF9F5] hover:text-[#171717] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <BookingFullDetailCard booking={booking} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {onUpdateStatus && canMarkUpcoming && (
              <Button
                variant="outline"
                size="sm"
                disabled={updatingStatus}
                onClick={() => onUpdateStatus(booking.id, "Upcoming")}
              >
                {updatingStatus ? "Updating..." : "Mark Upcoming"}
              </Button>
            )}
            {onUpdateStatus && canMarkCompleted && (
              <Button
                variant="primary"
                size="sm"
                disabled={updatingStatus}
                onClick={() => onUpdateStatus(booking.id, "Completed")}
              >
                {updatingStatus ? "Updating..." : "Mark Completed"}
              </Button>
            )}
          </div>
          <Button variant="secondary" size="md" onClick={onClose}>
            Close Details
          </Button>
        </div>
      </div>
    </div>
  );
}

export function HostBookingCalendar({
  bookings,
  onSelectBooking,
}: {
  bookings: HostBookingRecord[];
  onSelectBooking: (booking: HostBookingRecord) => void;
}) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const dateBookingsMap = useMemo(() => {
    const map = new Map<string, HostBookingRecord[]>();
    for (const bk of bookings) {
      const dates = getBookingActiveDates(bk);
      for (const key of dates) {
        const list = map.get(key) || [];
        list.push(bk);
        map.set(key, list);
      }
    }
    return map;
  }, [bookings]);

  const modifiers = useMemo(() => {
    const confirmed: Date[] = [];
    const upcoming: Date[] = [];
    const pending: Date[] = [];
    const completed: Date[] = [];

    for (const [key, list] of dateBookingsMap.entries()) {
      const d = parseDateKey(key);
      const statuses = new Set(list.map((b) => b.status.toLowerCase()));
      if (statuses.has("confirmed")) confirmed.push(d);
      if (statuses.has("upcoming")) upcoming.push(d);
      if (statuses.has("pending")) pending.push(d);
      if (statuses.has("completed")) completed.push(d);
    }

    return { confirmed, upcoming, pending, completed };
  }, [dateBookingsMap]);

  const selectedKey = toDateKey(selectedDate);
  const selectedDayBookings = dateBookingsMap.get(selectedKey) || [];

  const weekStart = useMemo(() => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - d.getDay());
    return d;
  }, [selectedDate]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  return (
    <div className="space-y-5">
      {/* Header + View Mode Switcher */}
      <div className="flex flex-col gap-3 rounded-[16px] border border-[#E8E7E2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] font-bold text-[#171717]">
            Host Booking Calendar
          </h2>
          <p className="text-[13px] text-[#666666]">
            Click any date or booking pill to view full reservation dates, customer contact details, and payout breakdown.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-1">
          {(["month", "week", "day"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={cn(
                "rounded-[8px] px-3.5 py-1.5 text-[13px] font-semibold capitalize transition-colors cursor-pointer",
                viewMode === mode
                  ? "bg-[#056CB9] text-white"
                  : "text-[#666666] hover:text-[#171717]"
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[12px]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#23865A]/30 bg-[#23865A]/15 px-3 py-1 font-medium text-[#23865A]">
          <span className="h-2 w-2 rounded-full bg-[#23865A]" />
          Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#056CB9]/30 bg-[#EAF4FB] px-3 py-1 font-medium text-[#056CB9]">
          <span className="h-2 w-2 rounded-full bg-[#056CB9]" />
          Upcoming
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#FEF3C7] px-3 py-1 font-medium text-[#92400E]">
          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
          Pending
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-[#F3F4F6] px-3 py-1 font-medium text-[#4B5563]">
          <span className="h-2 w-2 rounded-full bg-[#6B7280]" />
          Completed
        </span>
      </div>

      {/* BIG FULL-WIDTH MONTH VIEW */}
      {viewMode === "month" && (
        <div className="space-y-6">
          <div className="w-full rounded-[18px] border border-[#E8E7E2] bg-white p-4 sm:p-6 shadow-xs overflow-x-auto">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => d && setSelectedDate(d)}
              modifiers={modifiers}
              className="w-full p-0"
              classNames={{
                months: "w-full relative",
                month: "w-full space-y-4",
                month_caption: "flex justify-center relative items-center h-10",
                caption_label: "text-[18px] font-bold text-[#171717]",
                nav: "flex items-center justify-between absolute inset-x-0 top-0 z-10",
                month_grid: "w-full min-w-[640px] border-collapse",
                weekdays: "grid grid-cols-7 gap-2 border-b border-[#E8E7E2] pb-2",
                weekday:
                  "text-center text-[12px] font-bold uppercase tracking-wider text-[#666666] py-1",
                weeks: "mt-2 space-y-2",
                week: "grid grid-cols-7 gap-2 w-full",
                day: "min-h-[96px] sm:min-h-[116px] p-0 relative",
                selected:
                  "[&>button]:border-[#056CB9] [&>button]:bg-[#EAF4FB]/60 [&>button]:ring-2 [&>button]:ring-[#056CB9]",
                today: "[&>button]:bg-[#FAF9F5]",
              }}
              components={{
                DayButton: ({ day, modifiers: dayMods, className, ...btnProps }) => {
                  const key = toDateKey(day.date);
                  const dayList = dateBookingsMap.get(key) || [];
                  const isSelected = key === selectedKey;

                  return (
                    <button
                      {...btnProps}
                      type="button"
                      className={cn(
                        className,
                        "flex h-full min-h-[96px] sm:min-h-[116px] w-full flex-col items-stretch justify-start rounded-[12px] border border-[#E8E7E2] bg-white p-2 text-left transition-all hover:border-[#056CB9] hover:bg-[#FAF9F5] cursor-pointer",
                        dayMods.outside && "opacity-45 bg-[#FAF9F5]/50",
                        isSelected &&
                          "border-[#056CB9] bg-[#EAF4FB]/50 ring-2 ring-[#056CB9]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-bold",
                            isSelected
                              ? "bg-[#056CB9] text-white"
                              : dayMods.today
                              ? "bg-[#EAF4FB] text-[#056CB9]"
                              : "text-[#171717]"
                          )}
                        >
                          {day.date.getDate()}
                        </span>
                        {dayList.length > 0 && (
                          <span className="rounded-full bg-[#056CB9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {dayList.length}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 space-y-1 overflow-hidden">
                        {dayList.slice(0, 2).map((bk) => (
                          <div
                            key={`${key}-${bk.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDate(day.date);
                              onSelectBooking(bk);
                            }}
                            className={cn(
                              "truncate rounded-[6px] border px-1.5 py-0.5 text-[11px] font-semibold",
                              getStatusColor(bk.status)
                            )}
                            title={`${bk.customerName} (${bk.referenceCode})`}
                          >
                            {bk.customerName}
                          </div>
                        ))}
                        {dayList.length > 2 && (
                          <span className="block px-1 text-[10px] font-semibold text-[#056CB9]">
                            +{dayList.length - 2} more
                          </span>
                        )}
                      </div>
                    </button>
                  );
                },
              }}
            />
          </div>

          {/* Full Selected Date + Customer Details Panel */}
          <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E7E2] pb-3">
              <div>
                <h3 className="text-[18px] font-bold text-[#171717]">
                  Reservations &amp; Customer Details —{" "}
                  {selectedDate.toLocaleDateString("en-IN", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </h3>
                <p className="text-[13px] text-[#666666]">
                  {selectedDayBookings.length} booking(s) scheduled on this date
                </p>
              </div>
              <Badge tone="blue">{selectedDayBookings.length} Bookings</Badge>
            </div>

            {selectedDayBookings.length === 0 ? (
              <p className="py-8 text-center text-[14px] text-[#666666]">
                No bookings scheduled on this date. Click any highlighted date with bookings above to view full customer contact and reservation details.
              </p>
            ) : (
              <div className="space-y-4">
                {selectedDayBookings.map((bk) => (
                  <BookingFullDetailCard
                    key={bk.id}
                    booking={bk}
                    onOpenModal={onSelectBooking}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {viewMode === "week" && (
        <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-bold text-[#171717]">
              Week of {weekStart.toDateString()}
            </h3>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDate(addDays(selectedDate, -7))}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev Week
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDate(addDays(selectedDate, 7))}
              >
                Next Week
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {weekDays.map((day) => {
              const key = toDateKey(day);
              const list = dateBookingsMap.get(key) || [];
              const isSelected = key === selectedKey;
              return (
                <div
                  key={key}
                  onClick={() => setSelectedDate(day)}
                  className={cn(
                    "min-h-[160px] rounded-[12px] border p-3 space-y-2 cursor-pointer transition-colors",
                    isSelected
                      ? "border-[#056CB9] bg-[#EAF4FB]/30"
                      : "border-[#E8E7E2] bg-[#FAF9F5]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[#171717]">
                      {day.toLocaleDateString("en-IN", {
                        weekday: "short",
                        day: "numeric",
                      })}
                    </span>
                    {list.length > 0 && (
                      <span className="rounded-full bg-[#056CB9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {list.length}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {list.map((bk) => (
                      <button
                        key={bk.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDate(day);
                          onSelectBooking(bk);
                        }}
                        className={cn(
                          "w-full rounded-[8px] border px-2 py-1.5 text-left text-[11px] font-semibold truncate cursor-pointer",
                          getStatusColor(bk.status)
                        )}
                      >
                        {bk.customerName}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DAY VIEW */}
      {viewMode === "day" && (
        <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E7E2] pb-3">
            <div>
              <h3 className="text-[18px] font-bold text-[#171717]">
                {selectedDate.toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </h3>
              <p className="text-[12px] text-[#666666]">
                {selectedDayBookings.length} booking(s) on this day
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev Day
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              >
                Next Day
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {selectedDayBookings.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[#666666]">
              No reservations on this date.
            </p>
          ) : (
            <div className="space-y-4">
              {selectedDayBookings.map((bk) => (
                <BookingFullDetailCard
                  key={bk.id}
                  booking={bk}
                  onOpenModal={onSelectBooking}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
