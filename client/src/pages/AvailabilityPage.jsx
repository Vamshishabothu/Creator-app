import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  DollarSign,
  ExternalLink,
  Info,
  Plus,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { SidebarShell } from '../components/SidebarShell';

const TIME_OPTIONS = [
  '8:00 AM',
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '4:00 PM',
  '5:00 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
];

const WEEKDAY_HEADERS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseTimeMinutes(label) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label.trim());
  if (!match) return 0;
  let hours = Number(match[1]) % 12;
  const minutes = Number(match[2]);
  if (match[3].toUpperCase() === 'PM') hours += 12;
  return hours * 60 + minutes;
}

function isTimeInUse(slots, timeLabel, isEnd = false) {
  const mins = parseTimeMinutes(timeLabel);
  return slots.some((s) => {
    const startMins = parseTimeMinutes(s.start);
    const endMins = parseTimeMinutes(s.end);
    return isEnd ? mins > startMins && mins <= endMins : mins >= startMins && mins <= endMins;
  });
}

function formatUnavailableBadge(item) {
  const s = new Date(`${item.startDate}T00:00:00`);
  const e = new Date(`${item.endDate}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
    return { month: 'OCT', range: item.startDate };
  }
  const month = SHORT_MONTHS[s.getMonth()].toUpperCase();
  const sDay = s.getDate();
  const eDay = e.getDate();
  return {
    month,
    range: sDay === eDay && s.getMonth() === e.getMonth() ? String(sDay) : `${sDay}–${eDay}`,
  };
}

function toIsoDate(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatReadableDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${days[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function AvailabilityPage() {
  const navigate = useNavigate();
  const [availability, setAvailability] = useState(null);
  const [upcomingCalls, setUpcomingCalls] = useState([]);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [activeTab, setActiveTab] = useState('availability'); // 'availability' | 'pricing'

  // C25 inline add hours
  const [addingForDay, setAddingForDay] = useState(null);
  const [newStart, setNewStart] = useState('7:00 PM');
  const [newEnd, setNewEnd] = useState('9:00 PM');
  const [openTimeMenu, setOpenTimeMenu] = useState(null); // 'start' | 'end' | null

  // C26 / C26b copy hours popover
  const [copySourceDay, setCopySourceDay] = useState(null);
  const [copyTargets, setCopyTargets] = useState([]);

  // C27 interactive calendar unavailable days modal
  const [unavailModalOpen, setUnavailModalOpen] = useState(false);
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(9); // October 2026 (0-indexed)
  const [rangeStart, setRangeStart] = useState('2026-10-20');
  const [rangeEnd, setRangeEnd] = useState('2026-10-22');
  const [unavailNote, setUnavailNote] = useState('');

  // C41 / C42 unsaved changes guard modal
  const [pendingAction, setPendingAction] = useState(null); // { type: 'leave', path } | { type: 'tab', tab }
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest('/bookings/availability'),
      apiRequest('/bookings'),
    ]).then(([availRes, bookingsRes]) => {
      setAvailability(availRes.availability);
      setSavedSnapshot(JSON.stringify(availRes.availability));
      setUpcomingCalls(bookingsRes.upcoming || []);
    });
  }, []);

  const isDirty = Boolean(availability) && JSON.stringify(availability) !== savedSnapshot;

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  function toggleDay(dayName) {
    setAvailability((prev) => ({
      ...prev,
      weeklyHours: prev.weeklyHours.map((d) =>
        d.day === dayName
          ? {
              ...d,
              enabled: !d.enabled,
              slots:
                !d.enabled && d.slots.length === 0
                  ? [{ start: '10:00 AM', end: '4:00 PM' }]
                  : d.slots,
            }
          : d
      ),
    }));
  }

  function removeSlot(dayName, idx) {
    setAvailability((prev) => ({
      ...prev,
      weeklyHours: prev.weeklyHours.map((d) =>
        d.day === dayName ? { ...d, slots: d.slots.filter((_, i) => i !== idx) } : d
      ),
    }));
  }

  function confirmAddSlot(dayName) {
    setAvailability((prev) => ({
      ...prev,
      weeklyHours: prev.weeklyHours.map((d) =>
        d.day === dayName
          ? { ...d, enabled: true, slots: [...d.slots, { start: newStart, end: newEnd }] }
          : d
      ),
    }));
    setAddingForDay(null);
  }

  function openCopyPopover(dayObj) {
    setCopySourceDay(dayObj);
    setCopyTargets([]);
  }

  function applyCopyHours() {
    if (!copySourceDay || copyTargets.length === 0) return;
    setAvailability((prev) => ({
      ...prev,
      weeklyHours: prev.weeklyHours.map((d) =>
        copyTargets.includes(d.day)
          ? {
              ...d,
              enabled: copySourceDay.enabled,
              slots: structuredClone(copySourceDay.slots),
            }
          : d
      ),
    }));
    setCopySourceDay(null);
  }

  // Calendar helper for C27
  const calendarDays = useMemo(() => {
    const first = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calYear, calMonth]);

  function isIsoInExistingUnavailable(iso) {
    if (!availability) return false;
    return availability.unavailableDays.some(
      (u) => iso >= u.startDate && iso <= u.endDate
    );
  }

  function handleCalendarDayClick(dayNum) {
    const iso = toIsoDate(calYear, calMonth, dayNum);
    if (isIsoInExistingUnavailable(iso)) return;
    if (!rangeStart || (rangeStart && rangeEnd && rangeStart !== rangeEnd)) {
      setRangeStart(iso);
      setRangeEnd(iso);
    } else if (iso < rangeStart) {
      setRangeEnd(rangeStart);
      setRangeStart(iso);
    } else {
      setRangeEnd(iso);
    }
  }

  const selectedDayCount = useMemo(() => {
    if (!rangeStart || !rangeEnd) return 0;
    const s = new Date(`${rangeStart}T00:00:00`);
    const e = new Date(`${rangeEnd}T00:00:00`);
    return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1);
  }, [rangeStart, rangeEnd]);

  const overlappingCalls = useMemo(() => {
    if (!rangeStart || !rangeEnd) return [];
    // Match upcoming calls whose date falls in the selected October 2026 range (e.g., Wed Oct 7, Sat Oct 10)
    return upcomingCalls.filter((call) => {
      const dayNum = Number(call.dateBadgeNum);
      if (Number.isNaN(dayNum) || calMonth !== 9 || calYear !== 2026) return false;
      const callIso = toIsoDate(2026, 9, dayNum);
      return callIso >= rangeStart && callIso <= rangeEnd;
    });
  }, [upcomingCalls, rangeStart, rangeEnd, calMonth, calYear]);

  function addUnavailableRange(e) {
    e.preventDefault();
    if (!rangeStart || !rangeEnd) return;
    setAvailability((prev) => ({
      ...prev,
      unavailableDays: [
        ...prev.unavailableDays,
        {
          id: `unavail-${Date.now()}`,
          title: unavailNote.trim() || 'Unavailable',
          startDate: rangeStart,
          endDate: rangeEnd,
          allDay: true,
        },
      ],
    }));
    setUnavailNote('');
    setUnavailModalOpen(false);
  }

  function removeUnavailableRange(id) {
    setAvailability((prev) => ({
      ...prev,
      unavailableDays: prev.unavailableDays.filter((u) => u.id !== id),
    }));
  }

  async function handleSave() {
    if (!availability) return false;
    setSaving(true);
    try {
      const res = await apiRequest('/bookings/availability', {
        method: 'PUT',
        body: JSON.stringify(availability),
      });
      setAvailability(res.availability);
      setSavedSnapshot(JSON.stringify(res.availability));
      showToast('Availability saved · Your booked calls stay as they are');
      return true;
    } finally {
      setSaving(false);
    }
  }

  function guardedNavigate(targetPath) {
    if (isDirty) {
      setPendingAction({ type: 'leave', path: targetPath });
    } else {
      navigate(targetPath);
    }
  }

  function handleTabSwitch(nextTab) {
    if (nextTab === activeTab) return;
    if (activeTab === 'availability' && isDirty) {
      setPendingAction({ type: 'tab', tab: nextTab });
    } else {
      setActiveTab(nextTab);
    }
  }

  if (!availability) {
    return (
      <SidebarShell onNavigateAttempt={guardedNavigate}>
        <div className="p-10 text-[14px] text-[#5F5F69]">Loading availability...</div>
      </SidebarShell>
    );
  }

  return (
    <SidebarShell onNavigateAttempt={guardedNavigate}>
      <div className="mx-auto max-w-[1180px] px-6 py-8 lg:px-10 lg:pb-20">
        <button
          type="button"
          onClick={() => guardedNavigate('/bookings')}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5F5F69] hover:text-[#18171D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Bookings
        </button>

        {/* Header */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-semibold text-[#18171D]">
              Availability &amp; pricing
            </h1>
            <p className="mt-1 text-[14px] text-[#5F5F69]">
              Set when people can book you, and what your calls cost.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={availability.timezone}
              onChange={(e) =>
                setAvailability((prev) => ({ ...prev, timezone: e.target.value }))
              }
              className="h-[40px] rounded-[10px] border border-[#E2E0E6] bg-white px-3 text-[13px] text-[#18171D] outline-none"
            >
              <option>Asia/Kolkata (IST)</option>
              <option>America/New_York (EST)</option>
              <option>Europe/London (GMT)</option>
            </select>

            <button
              type="button"
              disabled={!isDirty || saving}
              onClick={handleSave}
              className="h-[40px] rounded-[10px] bg-[#18171D] px-4 text-[13px] font-semibold text-white transition hover:bg-[#2B2933] disabled:cursor-not-allowed disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
            >
              {saving ? 'Saving…' : 'Save availability'}
            </button>
          </div>
        </div>

        {/* Availability / Pricing Tabs (matches C27 / C41 / C42) */}
        <div className="mt-5 inline-flex items-center gap-1 rounded-[10px] border border-[#E2E0E6] bg-[#FAFAF8] p-1">
          <button
            type="button"
            onClick={() => handleTabSwitch('availability')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-[13px] font-medium transition ${
              activeTab === 'availability'
                ? 'bg-[#18171D] text-white'
                : 'text-[#5F5F69] hover:text-[#18171D]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Availability
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('pricing')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-[13px] font-medium transition ${
              activeTab === 'pricing'
                ? 'bg-[#18171D] text-white'
                : 'text-[#5F5F69] hover:text-[#18171D]'
            }`}
          >
            <DollarSign className="h-3.5 w-3.5" />
            Pricing
          </button>
        </div>

        {activeTab === 'pricing' ? (
          <div className="mt-6 rounded-[16px] border border-[#E2E0E6] bg-white p-6">
            <h2 className="text-[16px] font-semibold text-[#18171D]">Call pricing</h2>
            <p className="mt-1 text-[13px] text-[#5F5F69]">
              Your current rates for fan &amp; brand 1:1 bookings.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-[12px] border border-[#E2E0E6] p-4">
                <p className="text-[13px] font-semibold text-[#18171D]">Video call · 30 min</p>
                <p className="mt-1 text-[20px] font-semibold text-[#18171D]">₹1,500</p>
              </div>
              <div className="rounded-[12px] border border-[#E2E0E6] p-4">
                <p className="text-[13px] font-semibold text-[#18171D]">Voice call · 15 min</p>
                <p className="mt-1 text-[20px] font-semibold text-[#18171D]">₹800</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
            {/* Weekly Hours Card */}
            <div className="rounded-[16px] border border-[#E2E0E6] bg-white p-6">
              <h2 className="text-[16px] font-semibold text-[#18171D]">Weekly hours</h2>
              <p className="mt-1 text-[13px] text-[#5F5F69]">
                Set when you&apos;re free. Fans and brands book from these hours — you approve
                every request. Brand calls follow your AI agent&apos;s hours while it&apos;s on.
              </p>

              <div className="mt-5 divide-y divide-[#F0EEEB]">
                {availability.weeklyHours.map((dayObj) => {
                  const isAddingHere = addingForDay === dayObj.day;
                  const sourceJson = copySourceDay ? JSON.stringify(copySourceDay.slots) : '';
                  const matchingDayNames = copySourceDay
                    ? availability.weeklyHours
                        .filter(
                          (d) =>
                            d.day !== copySourceDay.day &&
                            d.enabled === copySourceDay.enabled &&
                            JSON.stringify(d.slots) === sourceJson
                        )
                        .map((d) => d.day.slice(0, 3))
                    : [];

                  const selectedLabel =
                    copyTargets.length === 1
                      ? copyTargets[0]
                      : `${copyTargets.length} days`;

                  return (
                    <div key={dayObj.day} className="relative py-3.5">
                      <div className="grid grid-cols-[128px_1fr_auto] items-start gap-3">
                        {/* Col 1: Checkbox + Day */}
                        <div className="flex items-center gap-3 pt-1.5">
                          <input
                            type="checkbox"
                            checked={dayObj.enabled}
                            onChange={() => toggleDay(dayObj.day)}
                            className="h-4 w-4 rounded accent-[#18171D]"
                          />
                          <span
                            className={`text-[14px] font-medium ${
                              dayObj.enabled ? 'text-[#18171D]' : 'text-[#8D8C96]'
                            }`}
                          >
                            {dayObj.day}
                          </span>
                        </div>

                        {/* Col 2: Slot Pills + C25 Inline Add Row aligned cleanly */}
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {!dayObj.enabled || dayObj.slots.length === 0 ? (
                              <span className="pt-1.5 text-[13px] text-[#8D8C96]">
                                Unavailable
                              </span>
                            ) : (
                              dayObj.slots.map((slot, idx) => (
                                <span
                                  key={`${slot.start}-${slot.end}-${idx}`}
                                  className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] border border-[#E2E0E6] bg-white px-3 text-[12px] font-medium text-[#18171D]"
                                >
                                  {slot.start} – {slot.end}
                                  <button
                                    type="button"
                                    onClick={() => removeSlot(dayObj.day, idx)}
                                    className="text-[#8D8C96] hover:text-[#18171D]"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))
                            )}

                            {!isAddingHere && (
                              <button
                                type="button"
                                onClick={() => {
                                  const firstFree =
                                    TIME_OPTIONS.find((t) => !isTimeInUse(dayObj.slots, t)) ||
                                    '7:00 PM';
                                  const startIdx = TIME_OPTIONS.indexOf(firstFree);
                                  const nextEnd =
                                    TIME_OPTIONS[Math.min(TIME_OPTIONS.length - 1, startIdx + 2)] ||
                                    '9:00 PM';
                                  setNewStart(firstFree);
                                  setNewEnd(nextEnd);
                                  setOpenTimeMenu('start');
                                  setAddingForDay(dayObj.day);
                                }}
                                title="Add hours"
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] border border-[#E2E0E6] text-[#5F5F69] hover:bg-[#FAFAF8] hover:text-[#18171D]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          {/* C25 Inline Add Hours Editor matching Figma */}
                          {isAddingHere && (
                            <div className="relative flex flex-wrap items-center gap-2">
                              {/* Custom Start Time Dropdown */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenTimeMenu(openTimeMenu === 'start' ? null : 'start')
                                  }
                                  className={`flex h-[34px] min-w-[104px] items-center justify-between gap-2 rounded-[8px] border bg-white px-3 text-[12px] font-medium text-[#18171D] ${
                                    openTimeMenu === 'start'
                                      ? 'border-[#18171D]'
                                      : 'border-[#E2E0E6]'
                                  }`}
                                >
                                  <span>{newStart}</span>
                                  <ChevronDown className="h-3.5 w-3.5 text-[#5F5F69]" />
                                </button>

                                {openTimeMenu === 'start' && (
                                  <div className="absolute left-0 top-10 z-30 w-[205px] overflow-hidden rounded-[12px] border border-[#E2E0E6] bg-white shadow-elevation-md">
                                    <div className="max-h-[210px] overflow-y-auto py-1">
                                      {TIME_OPTIONS.slice(0, -1).map((t) => {
                                        const inUse = isTimeInUse(dayObj.slots, t, false);
                                        const selected = newStart === t;
                                        return (
                                          <button
                                            key={t}
                                            type="button"
                                            disabled={inUse}
                                            onClick={() => {
                                              setNewStart(t);
                                              if (
                                                parseTimeMinutes(newEnd) <= parseTimeMinutes(t)
                                              ) {
                                                const nextOpt = TIME_OPTIONS.find(
                                                  (opt) =>
                                                    parseTimeMinutes(opt) > parseTimeMinutes(t)
                                                );
                                                if (nextOpt) setNewEnd(nextOpt);
                                              }
                                              setOpenTimeMenu(null);
                                            }}
                                            className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[12px] ${
                                              inUse
                                                ? 'cursor-not-allowed text-[#B5B4BE]'
                                                : selected
                                                  ? 'bg-[#F5F4F6] font-medium text-[#18171D]'
                                                  : 'text-[#18171D] hover:bg-[#FAFAF8]'
                                            }`}
                                          >
                                            <span>{t}</span>
                                            {inUse ? (
                                              <span className="text-[11px] text-[#B5B4BE]">
                                                In use
                                              </span>
                                            ) : selected ? (
                                              <Check className="h-3.5 w-3.5 text-[#18171D]" />
                                            ) : null}
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <div className="border-t border-[#F0EEEB] bg-white px-3.5 py-2 text-[11px] leading-snug text-[#8D8C96]">
                                      Times already in your hours are greyed out.
                                    </div>
                                  </div>
                                )}
                              </div>

                              <span className="text-[12px] text-[#5F5F69]">–</span>

                              {/* Custom End Time Dropdown */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenTimeMenu(openTimeMenu === 'end' ? null : 'end')
                                  }
                                  className={`flex h-[34px] min-w-[104px] items-center justify-between gap-2 rounded-[8px] border bg-white px-3 text-[12px] font-medium text-[#18171D] ${
                                    openTimeMenu === 'end'
                                      ? 'border-[#18171D]'
                                      : 'border-[#E2E0E6]'
                                  }`}
                                >
                                  <span>{newEnd}</span>
                                  <ChevronDown className="h-3.5 w-3.5 text-[#5F5F69]" />
                                </button>

                                {openTimeMenu === 'end' && (
                                  <div className="absolute left-0 top-10 z-30 w-[205px] overflow-hidden rounded-[12px] border border-[#E2E0E6] bg-white shadow-elevation-md">
                                    <div className="max-h-[210px] overflow-y-auto py-1">
                                      {TIME_OPTIONS.filter(
                                        (t) => parseTimeMinutes(t) > parseTimeMinutes(newStart)
                                      ).map((t) => {
                                        const selected = newEnd === t;
                                        return (
                                          <button
                                            key={t}
                                            type="button"
                                            onClick={() => {
                                              setNewEnd(t);
                                              setOpenTimeMenu(null);
                                            }}
                                            className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[12px] ${
                                              selected
                                                ? 'bg-[#F5F4F6] font-medium text-[#18171D]'
                                                : 'text-[#18171D] hover:bg-[#FAFAF8]'
                                            }`}
                                          >
                                            <span>{t}</span>
                                            {selected && (
                                              <Check className="h-3.5 w-3.5 text-[#18171D]" />
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                aria-label="Confirm hours"
                                onClick={() => {
                                  setOpenTimeMenu(null);
                                  confirmAddSlot(dayObj.day);
                                }}
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] bg-[#18171D] text-white"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Cancel add hours"
                                onClick={() => {
                                  setOpenTimeMenu(null);
                                  setAddingForDay(null);
                                }}
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] border border-[#E2E0E6] text-[#5F5F69] hover:text-[#18171D]"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Col 3: Copy link */}
                        <button
                          type="button"
                          onClick={() => openCopyPopover(dayObj)}
                          className="shrink-0 pt-2 text-[12px] font-medium text-[#5F5F69] hover:text-[#18171D]"
                        >
                          Copy
                        </button>
                      </div>

                      {/* C26 / C26b Copy Hours Popover */}
                      {copySourceDay?.day === dayObj.day && (
                        <div className="absolute right-0 top-12 z-20 w-[290px] rounded-[14px] border border-[#E2E0E6] bg-white p-4 shadow-elevation-md">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[13px] font-semibold text-[#18171D]">
                                Copy {dayObj.day}&apos;s hours to
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#5F5F69]">
                                {dayObj.slots.length > 0
                                  ? dayObj.slots.map((s) => `${s.start} – ${s.end}`).join(', ')
                                  : 'Unavailable'}
                              </p>
                            </div>
                            <button type="button" onClick={() => setCopySourceDay(null)}>
                              <X className="h-3.5 w-3.5 text-[#5F5F69]" />
                            </button>
                          </div>

                          {matchingDayNames.length > 0 && (
                            <div className="mt-2.5 rounded-[8px] bg-[#F5F6F9] px-2.5 py-2 text-[11px] text-[#5F5F69]">
                              {matchingDayNames.join(', ')} already have these hours — nothing to
                              copy there.
                            </div>
                          )}

                          <div className="mt-3 space-y-2">
                            {availability.weeklyHours
                              .filter((d) => d.day !== dayObj.day)
                              .map((d) => {
                                const isSame =
                                  d.enabled === copySourceDay.enabled &&
                                  JSON.stringify(d.slots) === sourceJson;
                                return (
                                  <label
                                    key={d.day}
                                    className={`flex items-center justify-between text-[12px] ${
                                      isSame
                                        ? 'cursor-not-allowed text-[#9B9AA4]'
                                        : 'cursor-pointer text-[#18171D]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        disabled={isSame}
                                        checked={isSame || copyTargets.includes(d.day)}
                                        onChange={(e) => {
                                          setCopyTargets((prev) =>
                                            e.target.checked
                                              ? [...prev, d.day]
                                              : prev.filter((item) => item !== d.day)
                                          );
                                        }}
                                        className="accent-[#18171D]"
                                      />
                                      <span>{d.day}</span>
                                    </span>
                                    {isSame ? (
                                      <span className="text-[10px] text-[#9B9AA4]">Same hours</span>
                                    ) : !d.enabled ? (
                                      <span className="text-[10px] text-[#9B9AA4]">Turns it on</span>
                                    ) : null}
                                  </label>
                                );
                              })}
                          </div>

                          <p className="mt-3 text-[11px] text-[#8D8C96]">
                            Replaces the hours on the days you pick.
                          </p>

                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setCopySourceDay(null)}
                              className="rounded-[8px] border border-[#E2E0E6] px-3 py-1.5 text-[12px] font-medium text-[#18171D]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={copyTargets.length === 0}
                              onClick={applyCopyHours}
                              className="rounded-[8px] bg-[#18171D] px-3 py-1.5 text-[12px] font-semibold text-white disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
                            >
                              {copyTargets.length > 0 ? `Copy to ${selectedLabel}` : 'Copy'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-[12px] bg-[#F5F6F9] p-3.5 text-[12px] text-[#5F5F69]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5F5F69]" />
                <span>
                  Changes to your hours only apply to new bookings — calls already booked
                  won&apos;t change. Every request needs your approval, and unanswered requests
                  expire after 48h or 2h before the call.
                </span>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Unavailable Days */}
              <div className="rounded-[16px] border border-[#E2E0E6] bg-white p-5">
                <h3 className="text-[15px] font-semibold text-[#18171D]">Unavailable days</h3>
                <p className="mt-1 text-[12px] text-[#5F5F69]">
                  No one can book you on these days. If your AI agent is on, it still takes brand
                  calls.
                </p>

                <div className="mt-4 space-y-2">
                  {availability.unavailableDays.map((item) => {
                    const badge = formatUnavailableBadge(item);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-[10px] border border-[#E2E0E6] bg-[#FAFAF8] px-3 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="text-center">
                            <p className="text-[9px] font-semibold uppercase text-[#7A7984]">
                              {badge.month}
                            </p>
                            <p className="text-[13px] font-semibold text-[#18171D]">
                              {badge.range}
                            </p>
                          </div>
                          <div>
                            <p className="text-[13px] font-semibold text-[#18171D]">{item.title}</p>
                            <p className="text-[11px] text-[#5F5F69]">Unavailable all day</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeUnavailableRange(item.id)}
                          className="text-[#8D8C96] hover:text-[#18171D]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setUnavailModalOpen(true)}
                  className="mt-3 w-full rounded-[10px] border border-[#E2E0E6] bg-white py-2.5 text-[13px] font-semibold text-[#18171D] hover:bg-[#FAFAF8]"
                >
                  Add unavailable days
                </button>
              </div>

              {/* Booking Rules */}
              <div className="rounded-[16px] border border-[#E2E0E6] bg-white p-5">
                <h3 className="text-[15px] font-semibold text-[#18171D]">Booking rules</h3>
                <p className="mt-0.5 text-[12px] text-[#5F5F69]">
                  Recommended settings — most creators keep these.
                </p>

                <div className="mt-4 space-y-3 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#353241]">Break between calls</span>
                    <select
                      value={availability.bookingRules.breakMinutes}
                      onChange={(e) =>
                        setAvailability((prev) => ({
                          ...prev,
                          bookingRules: {
                            ...prev.bookingRules,
                            breakMinutes: Number(e.target.value),
                          },
                        }))
                      }
                      className="rounded-lg border border-[#E2E0E6] px-2.5 py-1 text-[12px] font-medium"
                    >
                      <option value={10}>10 min</option>
                      <option value={15}>15 min</option>
                      <option value={30}>30 min</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#353241]">Notice before a booking</span>
                    <select
                      value={availability.bookingRules.noticeHours}
                      onChange={(e) =>
                        setAvailability((prev) => ({
                          ...prev,
                          bookingRules: {
                            ...prev.bookingRules,
                            noticeHours: Number(e.target.value),
                          },
                        }))
                      }
                      className="rounded-lg border border-[#E2E0E6] px-2.5 py-1 text-[12px] font-medium"
                    >
                      <option value={12}>12 hours</option>
                      <option value={24}>24 hours</option>
                      <option value={48}>48 hours</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#353241]">Book up to</span>
                    <select
                      value={availability.bookingRules.bookUpToDays}
                      onChange={(e) =>
                        setAvailability((prev) => ({
                          ...prev,
                          bookingRules: {
                            ...prev.bookingRules,
                            bookUpToDays: Number(e.target.value),
                          },
                        }))
                      }
                      className="rounded-lg border border-[#E2E0E6] px-2.5 py-1 text-[12px] font-medium"
                    >
                      <option value={14}>14 days ahead</option>
                      <option value={30}>30 days ahead</option>
                      <option value={60}>60 days ahead</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setAvailability((prev) => ({
                      ...prev,
                      bookingRules: { breakMinutes: 15, noticeHours: 24, bookUpToDays: 30 },
                    }))
                  }
                  className="mt-4 text-[12px] font-semibold text-[#18171D] hover:underline"
                >
                  Reset to recommended
                </button>
              </div>

              {/* Barter Collaborations */}
              <div className="rounded-[16px] border border-[#E2E0E6] bg-white p-5">
                <h3 className="text-[15px] font-semibold text-[#18171D]">Barter collaborations</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#5F5F69]">
                  Whether brands can offer you a product-exchange deal instead of a paid one —
                  based on your Instagram follower count.
                </p>
                <p className="mt-2.5 text-[12px] font-semibold text-[#18171D]">
                  ● Available to you — under 10,000 Instagram followers
                </p>
                <p className="mt-1 text-[12px] text-[#5F5F69]">
                  AI never takes a barter call, even if your AI agent is on. You&apos;ll handle
                  those yourself.
                </p>
              </div>

              {/* Booking Page Pill */}
              <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[#E2E0E6] bg-white px-4 py-3 shadow-xs">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#5F5F69]">Your booking page</p>
                  <p className="truncate text-[12px] font-semibold text-[#18171D]">
                    {availability.bookingSlug}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`https://${availability.bookingSlug}`);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[#E2E0E6] px-2.5 py-1.5 text-[12px] font-semibold"
                  >
                    {copiedLink ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedLink ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => guardedNavigate('/preview')}
                    className="inline-flex items-center gap-1 rounded-[8px] bg-[#18171D] px-3 py-1.5 text-[12px] font-semibold text-white"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* C27 Add Unavailable Days Interactive Calendar Modal */}
      {unavailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={addUnavailableRange}
            className="w-full max-w-[440px] rounded-[20px] bg-white p-6 shadow-elevation-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-[18px] font-semibold text-[#18171D]">Add unavailable days</h3>
                <p className="mt-0.5 text-[12px] text-[#5F5F69]">
                  Pick the days you&apos;re not available. No one can book you on these days.
                </p>
              </div>
              <button type="button" onClick={() => setUnavailModalOpen(false)}>
                <X className="h-4 w-4 text-[#5F5F69]" />
              </button>
            </div>

            {/* Calendar Box */}
            <div className="mt-4 rounded-[14px] border border-[#E2E0E6] p-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (calMonth === 0) {
                      setCalYear((y) => y - 1);
                      setCalMonth(11);
                    } else {
                      setCalMonth((m) => m - 1);
                    }
                  }}
                  className="rounded-md p-1 text-[#5F5F69] hover:bg-[#F5F6F9]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-[13px] font-semibold text-[#18171D]">
                  {FULL_MONTHS[calMonth]} {calYear}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (calMonth === 11) {
                      setCalYear((y) => y + 1);
                      setCalMonth(0);
                    } else {
                      setCalMonth((m) => m + 1);
                    }
                  }}
                  className="rounded-md p-1 text-[#5F5F69] hover:bg-[#F5F6F9]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-medium text-[#7A7984]">
                {WEEKDAY_HEADERS.map((h) => (
                  <span key={h} className="py-1">
                    {h}
                  </span>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-y-1 text-center text-[12px]">
                {calendarDays.map((dayNum, idx) => {
                  if (!dayNum) return <span key={`empty-${idx}`} />;
                  const iso = toIsoDate(calYear, calMonth, dayNum);
                  const blocked = isIsoInExistingUnavailable(iso);
                  const isEdge = iso === rangeStart || iso === rangeEnd;
                  const isBetween = rangeStart && rangeEnd && iso > rangeStart && iso < rangeEnd;

                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={blocked}
                      onClick={() => handleCalendarDayClick(dayNum)}
                      className={`mx-auto flex h-8 w-full items-center justify-center rounded-md font-medium transition ${
                        blocked
                          ? 'cursor-not-allowed text-[#C5C4CC]'
                          : isEdge
                            ? 'bg-[#18171D] text-white'
                            : isBetween
                              ? 'bg-[#E5E4EA] text-[#18171D]'
                              : 'text-[#18171D] hover:bg-[#F5F6F9]'
                      }`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>

              {availability.unavailableDays.length > 0 && (
                <p className="mt-3 border-t border-[#F0EEEB] pt-2.5 text-[11px] text-[#8D8C96]">
                  {formatUnavailableBadge(availability.unavailableDays[0]).month}{' '}
                  {formatUnavailableBadge(availability.unavailableDays[0]).range} is already
                  unavailable ({availability.unavailableDays[0].title})
                </p>
              )}
            </div>

            {/* Selected Range Pill */}
            <div className="mt-3 flex items-center gap-2 rounded-[10px] bg-[#F5F6F9] px-3 py-2 text-[12px] font-medium text-[#18171D]">
              <Calendar className="h-3.5 w-3.5 text-[#5F5F69]" />
              <span>
                {formatReadableDate(rangeStart)} – {formatReadableDate(rangeEnd)} ·{' '}
                {selectedDayCount} {selectedDayCount === 1 ? 'day' : 'days'} unavailable
              </span>
            </div>

            {/* Note for yourself (optional) */}
            <div className="mt-3">
              <label className="mb-1 block text-[12px] font-semibold text-[#18171D]">
                Note for yourself <span className="font-normal text-[#7A7984]">(optional)</span>
              </label>
              <input
                type="text"
                value={unavailNote}
                onChange={(e) => setUnavailNote(e.target.value)}
                placeholder="Goa shoot"
                className="h-[40px] w-full rounded-[10px] border border-[#E2E0E6] px-3 text-[13px] outline-none focus:border-[#18171D]"
              />
            </div>

            {/* Conflict Warning if upcoming calls fall inside range */}
            {overlappingCalls.length > 0 && (
              <div className="mt-3 rounded-[10px] bg-[#FFF4E5] p-3 text-[11px] text-[#7A4B11]">
                <p className="flex items-center gap-1.5 font-semibold text-[#B06810]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {overlappingCalls.length} booked{' '}
                  {overlappingCalls.length === 1 ? 'call falls' : 'calls fall'} on these days
                </p>
                <div className="mt-1.5 space-y-0.5 text-[#5F4118]">
                  {overlappingCalls.map((c) => (
                    <p key={c.id}>
                      <span className="font-semibold">{c.fanName}</span> · {c.dateLabel} ·{' '}
                      {c.timeLabel} · {c.callType}
                    </p>
                  ))}
                </div>
                <p className="mt-1.5 text-[#9A5B13]">
                  Those calls stay booked. If you can&apos;t make one, cancel it from Upcoming —
                  they&apos;ll get your booking link to pick another time.
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnavailModalOpen(false)}
                className="rounded-[10px] border border-[#E2E0E6] px-4 py-2 text-[13px] font-semibold text-[#18171D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[10px] bg-[#18171D] px-4 py-2 text-[13px] font-semibold text-white"
              >
                Add unavailable days
              </button>
            </div>
          </form>
        </div>
      )}

      {/* C41 / C42 Unsaved Changes Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[400px] rounded-[20px] bg-white p-6 text-center shadow-elevation-md">
            <h3 className="text-[17px] font-semibold text-[#18171D]">
              Save changes to availability?
            </h3>
            <p className="mt-1.5 text-[13px] text-[#5F5F69]">
              {pendingAction.type === 'tab'
                ? "You changed your weekly hours. Save them before you switch to Pricing, or they'll be lost."
                : "You changed your weekly hours. If you leave now, these changes won't be saved."}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const act = pendingAction;
                  setPendingAction(null);
                  setAvailability(JSON.parse(savedSnapshot));
                  if (act.type === 'tab') {
                    setActiveTab(act.tab);
                  } else {
                    navigate(act.path);
                  }
                }}
                className="rounded-[10px] border border-[#E2E0E6] py-2.5 text-[13px] font-semibold text-[#18171D] hover:bg-[#FAFAF8]"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={async () => {
                  const act = pendingAction;
                  const ok = await handleSave();
                  if (ok) {
                    setPendingAction(null);
                    if (act.type === 'tab') {
                      setActiveTab(act.tab);
                    } else {
                      navigate(act.path);
                    }
                  }
                }}
                className="rounded-[10px] bg-[#18171D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#2B2933]"
              >
                {pendingAction.type === 'tab' ? 'Save availability' : 'Save and leave'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="mt-3 text-[12px] font-semibold text-[#18171D] hover:underline"
            >
              {pendingAction.type === 'tab' ? 'Stay on Availability' : 'Keep editing'}
            </button>
          </div>
        </div>
      )}

      {/* C40b Green Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#3E9660] px-5 py-2.5 text-[13px] font-medium text-white shadow-elevation-md">
          <Check className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}
    </SidebarShell>
  );
}
