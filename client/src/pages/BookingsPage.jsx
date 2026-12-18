import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Info,
  MoreHorizontal,
  Phone,
  Sparkles,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { SidebarShell } from '../components/SidebarShell';

const DECLINE_REASONS = [
  "I'm not available then",
  'Not something I offer',
  'Fully booked this week',
  'Other',
];

export function BookingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const introMode = searchParams.get('intro') === '1';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Interactive panels & modals matching C23, C32, C36, C49, C51
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState(DECLINE_REASONS[0]);
  const [declineMessage, setDeclineMessage] = useState('');
  const [sendBookingLink, setSendBookingLink] = useState(true);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [confirmCancelAll, setConfirmCancelAll] = useState(false);
  const [showPastDrawer, setShowPastDrawer] = useState(false);
  const [toast, setToast] = useState(null); // { message, undoId? }
  const [liveNotification, setLiveNotification] = useState(null);
  const [joinLobbyCall, setJoinLobbyCall] = useState(null);

  async function loadBookings() {
    try {
      const res = await apiRequest('/bookings');
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  function showToast(message, undoId = null) {
    setToast({ message, undoId });
    setTimeout(() => setToast(null), 5000);
  }

  async function handleAccept(booking) {
    try {
      await apiRequest(`/bookings/${booking.id}/accept`, { method: 'POST' });
      setSelectedRequest(null);
      await loadBookings();
      showToast(`Accepted call with ${booking.fanName}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDeclineSubmit(e) {
    e.preventDefault();
    if (!declineTarget) return;
    const declinedId = declineTarget.id;
    try {
      const res = await apiRequest(`/bookings/${declinedId}/decline`, {
        method: 'POST',
        body: JSON.stringify({
          reason: declineReason,
          message: declineMessage,
          sendBookingLink,
        }),
      });
      setDeclineTarget(null);
      setSelectedRequest(null);
      setDeclineMessage('');
      await loadBookings();
      showToast(res.toast || 'Request declined and refunded', declinedId);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleUndoDecline(bookingId) {
    setToast(null);
    await apiRequest(`/bookings/${bookingId}/undo-decline`, { method: 'POST' });
    await loadBookings();
  }

  async function handleCancelAllUpcoming() {
    setConfirmCancelAll(false);
    await apiRequest('/bookings/cancel-all', { method: 'POST' });
    await loadBookings();
    showToast('All upcoming calls cancelled and refunded');
  }

  async function handleSetCallState(booking, status) {
    setOpenMenuId(null);
    await apiRequest(`/bookings/${booking.id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    await loadBookings();
    if (status === 'join_window') {
      setLiveNotification({ type: 'upcoming', ...booking });
    } else if (status === 'live') {
      setLiveNotification({ type: 'live', ...booking });
    }
  }

  const nextCall = data?.nextCall;

  return (
    <SidebarShell
      liveNotification={liveNotification}
      onDismissNotification={() => setLiveNotification(null)}
      onJoinNotification={() => {
        setJoinLobbyCall(liveNotification);
        setLiveNotification(null);
      }}
    >
      <div className="mx-auto max-w-[1180px] px-6 py-8 lg:px-10 lg:pb-12">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-semibold leading-none tracking-tight text-[#18171D]">
              Bookings
            </h1>
            <p className="mt-2 text-[14px] text-[#5F5F69]">
              {introMode
                ? 'Get booked for 1:1 calls by fans and brands.'
                : 'Manage 1:1 call requests from fans and brands, and your upcoming calls.'}
            </p>
          </div>
          {!introMode && (
            <button
              type="button"
              onClick={() => navigate('/bookings/availability')}
              className="inline-flex items-center gap-2 rounded-[10px] border border-[#E2E0E6] bg-white px-[18px] py-[11px] text-[14px] font-semibold text-[#18171D] transition hover:bg-[#FAFAF8]"
            >
              <Calendar className="h-4 w-4 text-[#18171D]" />
              Manage availability &amp; Pricing
            </button>
          )}
        </div>

        {/* C0 (alt) First-Time Intro View (Hero + Get started) */}
        {introMode ? (
          <div className="mt-7 space-y-5">
            <div className="relative overflow-hidden rounded-[18px] bg-[#18171D] p-8 text-white sm:p-10">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
                    BOOKINGS · 1:1 CALLS
                  </p>
                  <h2 className="mt-3 max-w-[440px] text-[30px] font-semibold leading-[1.18] tracking-tight text-white sm:text-[34px]">
                    Get paid for your time, and let brands come to you
                  </h2>
                  <p className="mt-3 max-w-[460px] text-[14px] leading-relaxed text-white/75">
                    Fans book paid video or voice calls with you. Brands book calls to talk collabs.
                    You set the hours and prices — and approve every request.
                  </p>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => navigate('/bookings/availability')}
                      className="inline-flex items-center gap-2 rounded-[10px] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#18171D] transition hover:bg-[#F5F6F9]"
                    >
                      Set up bookings ↗
                    </button>
                  </div>
                  <p className="mt-4 text-[11px] text-white/50">
                    Takes about 3 minutes. Nothing goes live until you share your link.
                  </p>
                </div>

                <div className="relative flex flex-col items-center justify-center py-4">
                  <div className="pointer-events-none absolute h-56 w-56 rounded-full border border-white/10" />
                  <div className="pointer-events-none absolute h-40 w-40 rounded-full border border-white/10" />
                  <div className="relative w-full max-w-[270px] -rotate-2 rounded-[14px] bg-white p-4 text-[#18171D] shadow-elevation-md">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFEFF4] text-[11px] font-semibold">
                          P
                        </span>
                        <div>
                          <p className="text-[12px] font-semibold">Priya Sharma</p>
                          <p className="text-[10px] text-[#5F5F69]">Video · 30 min · Thu 4:00 PM</p>
                        </div>
                      </div>
                      <span className="text-[12px] font-semibold">₹1,500</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <span className="flex-1 rounded-[8px] border border-[#E2E0E6] py-1.5 text-center text-[11px] font-semibold text-[#18171D]">
                        Decline
                      </span>
                      <span className="flex-1 rounded-[8px] bg-[#18171D] py-1.5 text-center text-[11px] font-semibold text-white">
                        Accept
                      </span>
                    </div>
                  </div>
                  <div className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-[#18171D] shadow-elevation-md">
                    <Sparkles className="h-3 w-3 text-[#5F5F69]" />
                    Nike wants a collab call
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-[16px] border border-[#E2E0E6] bg-white">
              <div className="flex items-center justify-between border-b border-[#F0EEEB] px-5 py-3.5 text-[11px]">
                <span className="font-semibold uppercase tracking-[0.08em] text-[#5F5F69]">
                  GET STARTED · 2 STEPS · 2 + OPTIONAL
                </span>
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="font-medium text-[#7A7984] hover:text-[#18171D]"
                >
                  — — 0 of 2 done
                </button>
              </div>

              <div className="grid grid-cols-1 divide-y divide-[#F0EEEB] md:grid-cols-2 md:divide-x md:divide-y-0">
                <div className="p-6">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F5F6F9] text-[12px] font-semibold text-[#5F5F69]">
                    1
                  </span>
                  <h3 className="mt-3 text-[15px] font-semibold text-[#18171D]">
                    Set your hours &amp; prices
                  </h3>
                  <p className="mt-1 text-[13px] text-[#5F5F69]">
                    Pick when people can book you and what each call costs — all on one page.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/bookings/availability')}
                    className="mt-4 inline-flex items-center gap-2 rounded-[10px] bg-[#18171D] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#2B2933]"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Set hours &amp; prices
                  </button>
                </div>

                <div className="p-6">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F5F6F9] text-[12px] font-semibold text-[#5F5F69]">
                    2
                  </span>
                  <div className="mt-3 flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[#18171D]">
                      Let AI take brand calls
                    </h3>
                    <span className="rounded-full border border-[#E2E0E6] px-2 py-0.5 text-[10px] font-medium text-[#5F5F69]">
                      Optional
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#5F5F69]">
                    Your AI agent talks in your voice, finds out budget and timeline, and sends
                    you a summary.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* KPI Row matching Figma 134px height, 7px radius, #EDEDED border */}
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {(data?.kpis || []).map((kpi) => (
                <div
                  key={kpi.label}
                  className="flex h-[134px] flex-col justify-between rounded-[7px] border border-[#EDEDED] bg-white px-[10px] pb-5 pt-[10px]"
                >
                  <div className="rounded-[4px] bg-[#F5F5F5] p-[6px]">
                    <div className="flex items-center gap-1.5 text-[12px] text-[#5F5F69]">
                      <span className="flex h-[19px] w-[19px] items-center justify-center rounded-[4px] bg-[#E5DEEB]">
                        <Video className="h-3 w-3 text-[#655280]" />
                      </span>
                      <span>{kpi.label}</span>
                    </div>
                    <p className="mt-1.5 text-[18px] font-semibold text-[#18171D]">{kpi.value}</p>
                  </div>
                  <div className="flex items-center gap-1.5 px-1 text-[12px] text-[#358255]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>{kpi.delta}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Past calls link aligned right above body */}
            <div className="mt-7 flex justify-end lg:pr-[364px]">
              <button
                type="button"
                onClick={() => setShowPastDrawer(true)}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#353241] hover:underline"
              >
                Past calls
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Body Grid: Left 736px + Right 340px Column */}
            <div className="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
              {/* Left Column */}
              <div className="space-y-6">
                {/* Needs Your Response */}
                <section>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5F5F69]">
                        NEEDS YOUR RESPONSE
                      </span>
                      <span className="rounded bg-[#F5F6F9] px-1.5 py-0.5 text-[11px] font-semibold text-[#18171D]">
                        {data?.needsResponse?.length || 0}
                      </span>
                    </div>
                    <span className="text-[12px] text-[#7A7984]">
                      Unanswered requests expire after 48h, or 2h before the call
                    </span>
                  </div>

                  {loading ? (
                    <div className="rounded-[14px] border border-[#E2E0E6] p-6 text-[14px] text-[#5F5F69]">
                      Loading bookings...
                    </div>
                  ) : data?.needsResponse?.length === 0 ? (
                    <div className="rounded-[14px] border border-[#E2E0E6] bg-white p-6 text-[14px] text-[#5F5F69]">
                      All caught up! No pending requests right now.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {data.needsResponse.map((req) => (
                        <div
                          key={req.id}
                          className="rounded-[14px] border border-[#E2E0E6] bg-white p-5"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFEFF4] text-[13px] font-semibold text-[#353241]">
                                {req.fanName
                                  .split(' ')
                                  .map((p) => p[0])
                                  .join('')}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[15px] font-semibold text-[#18171D]">
                                    {req.fanName}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[12px] text-[#5F5F69]">
                                    {req.callType === 'Video' ? (
                                      <Video className="h-3.5 w-3.5" />
                                    ) : (
                                      <Phone className="h-3.5 w-3.5" />
                                    )}
                                    {req.callType} · {req.durationMin} min
                                  </span>
                                </div>
                                <p className="text-[12px] text-[#7A7984]">
                                  {req.fanHandle} · {req.fanTag}
                                </p>
                              </div>
                            </div>

                            <div className="text-right">
                              <p className="text-[15px] font-semibold text-[#18171D]">
                                ₹{req.amount.toLocaleString('en-IN')}
                              </p>
                              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FFF4E5] px-2.5 py-1 text-[11px] font-medium text-[#B06810]">
                                <Clock className="h-3 w-3" />
                                {req.expiresLabel}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3.5 space-y-2">
                            <p className="flex items-center gap-2 text-[13px] text-[#353241]">
                              <Calendar className="h-3.5 w-3.5 text-[#5F5F69]" />
                              {req.dateLabel} · {req.timeLabel}
                            </p>
                            {req.conflictHint && (
                              <p className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F5F6F9] px-2.5 py-1 text-[12px] text-[#5F5F69]">
                                <Info className="h-3.5 w-3.5" />
                                {req.conflictHint}
                              </p>
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setSelectedRequest(req)}
                              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#353241] hover:underline"
                            >
                              View details
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>

                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => setDeclineTarget(req)}
                                className="rounded-[10px] border border-[#E2E0E6] bg-white px-[14px] py-2 text-[13px] font-semibold text-[#18171D] transition hover:bg-[#FAFAF8]"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAccept(req)}
                                className="rounded-[10px] bg-[#18171D] px-[14px] py-2 text-[13px] font-semibold text-white transition hover:bg-[#2B2933]"
                              >
                                Accept
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Upcoming Section */}
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5F5F69]">
                      UPCOMING
                    </span>
                    <span className="rounded bg-[#F5F6F9] px-1.5 py-0.5 text-[11px] font-semibold text-[#18171D]">
                      {data?.upcoming?.length || 0}
                    </span>
                  </div>

                  <div className="divide-y divide-[#F0EEEB] rounded-[14px] border border-[#E2E0E6] bg-white">
                    {(data?.upcoming || []).length === 0 ? (
                      <div className="p-5 text-[13px] text-[#5F5F69]">No upcoming calls.</div>
                    ) : (
                      data.upcoming.map((call, idx) => {
                        const isFirst = idx === 0;
                        const isJoinWindow = call.status === 'join_window';
                        const isLive = call.status === 'live';

                        return (
                          <div
                            key={call.id}
                            className="relative flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={`flex h-[54px] w-[54px] flex-col items-center justify-center rounded-[10px] ${
                                  isFirst
                                    ? 'bg-[#18171D] text-white'
                                    : 'bg-[#F5F6F9] text-[#18171D]'
                                }`}
                              >
                                <span className="text-[9px] font-semibold uppercase tracking-wider opacity-80">
                                  {call.dateBadgeDay}
                                </span>
                                <span className="text-[18px] font-semibold leading-tight">
                                  {call.dateBadgeNum}
                                </span>
                              </div>

                              <div>
                                <p className="text-[14px] font-semibold text-[#18171D]">
                                  {call.fanName}
                                </p>
                                <p className="mt-0.5 text-[12px] text-[#5F5F69]">
                                  {call.timeLabel} · {call.callType} · {call.durationMin} min · ₹
                                  {call.amount.toLocaleString('en-IN')}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              {isLive ? (
                                <>
                                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDECEC] px-2.5 py-1 text-[11px] font-semibold text-[#D64B3E]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#D64B3E]" />
                                    Live
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setJoinLobbyCall(call)}
                                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#D64B3E] px-[14px] py-2 text-[13px] font-semibold text-white"
                                  >
                                    <Video className="h-3.5 w-3.5" />
                                    Join now
                                  </button>
                                </>
                              ) : isJoinWindow ? (
                                <>
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF7EF] px-2.5 py-1 text-[11px] font-medium text-[#227A4B]">
                                    <Clock className="h-3 w-3" />
                                    Starts in 8 min
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setJoinLobbyCall(call)}
                                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#18171D] px-[14px] py-2 text-[13px] font-semibold text-white"
                                  >
                                    <Video className="h-3.5 w-3.5" />
                                    Join
                                  </button>
                                </>
                              ) : (
                                <>
                                  {call.expiresLabel && (
                                    <span className="inline-flex items-center gap-1 text-[12px] text-[#5F5F69]">
                                      <Clock className="h-3.5 w-3.5" />
                                      {call.expiresLabel}
                                    </span>
                                  )}
                                  {!isFirst && (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedRequest(call)}
                                      className="rounded-[10px] border border-[#E2E0E6] bg-white px-[14px] py-2 text-[13px] font-semibold text-[#18171D] hover:bg-[#FAFAF8]"
                                    >
                                      Details
                                    </button>
                                  )}
                                </>
                              )}

                              {/* C49 More Menu */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMenuId(openMenuId === call.id ? null : call.id)
                                  }
                                  className="rounded-lg p-1.5 text-[#5F5F69] hover:bg-[#F5F6F9]"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                                {openMenuId === call.id && (
                                  <div className="absolute right-0 top-9 z-20 w-52 rounded-[12px] border border-[#E2E0E6] bg-white p-1.5 shadow-elevation-md">
                                    <button
                                      type="button"
                                      onClick={() => handleSetCallState(call, 'join_window')}
                                      className="block w-full rounded-lg px-3 py-2 text-left text-[12px] text-[#18171D] hover:bg-[#F5F6F9]"
                                    >
                                      Starts in 10 min (C48 / C51)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetCallState(call, 'live')}
                                      className="block w-full rounded-lg px-3 py-2 text-left text-[12px] text-[#18171D] hover:bg-[#F5F6F9]"
                                    >
                                      Call started (C50 / C51b)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetCallState(call, 'upcoming')}
                                      className="block w-full rounded-lg px-3 py-2 text-left text-[12px] text-[#5F5F69] hover:bg-[#F5F6F9]"
                                    >
                                      Reset to scheduled
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setDeclineTarget(call);
                                      }}
                                      className="block w-full rounded-lg px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50"
                                    >
                                      Cancel &amp; refund
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* C49 Universal Cancel all upcoming calls button */}
                  {(data?.upcoming?.length || 0) > 0 && (
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setConfirmCancelAll(true)}
                        className="rounded-[10px] bg-[#D64B3E] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#C13E32]"
                      >
                        Cancel all upcoming calls
                      </button>
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column — exact 2 cards matching C1 / C48 / C50 */}
              <div className="space-y-4">
                {nextCall && (
                  <div className="rounded-[16px] bg-[#18171D] p-5 text-white">
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          nextCall.status === 'live'
                            ? 'bg-[#D64B3E] text-white'
                            : 'bg-white/10 text-white/80'
                        }`}
                      >
                        {nextCall.status === 'live' ? 'Live now' : 'Next call'}
                      </span>
                      <span className="text-[12px] text-white/70">
                        {nextCall.status === 'live'
                          ? 'Started 2 min ago'
                          : nextCall.status === 'join_window'
                            ? 'in 8 min'
                            : 'in 2h 15m'}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[13px] font-semibold">
                        {nextCall.fanName[0]}
                      </span>
                      <div>
                        <p className="text-[15px] font-semibold">{nextCall.fanName}</p>
                        <p className="text-[12px] text-white/70">
                          {nextCall.dateLabel} · {nextCall.timeLabel} · {nextCall.callType} ·{' '}
                          {nextCall.durationMin} min
                        </p>
                      </div>
                    </div>

                    {nextCall.status === 'live' ? (
                      <button
                        type="button"
                        onClick={() => setJoinLobbyCall(nextCall)}
                        className="mt-4 h-[40px] w-full rounded-[10px] bg-[#D64B3E] text-[13px] font-semibold text-white"
                      >
                        Join now
                      </button>
                    ) : nextCall.status === 'join_window' ? (
                      <button
                        type="button"
                        onClick={() => setJoinLobbyCall(nextCall)}
                        className="mt-4 h-[40px] w-full rounded-[10px] bg-white text-[13px] font-semibold text-[#18171D]"
                      >
                        Join call
                      </button>
                    ) : (
                      <div className="mt-4 flex h-[40px] items-center justify-center rounded-[10px] bg-white/10 text-[13px] font-medium text-white/85">
                        Opens at 3:50 PM
                      </div>
                    )}

                    <p className="mt-3 text-[11px] text-white/55">
                      {nextCall.status === 'live'
                        ? `${nextCall.fanName.split(' ')[0]} is waiting for you.`
                        : nextCall.status === 'join_window'
                          ? 'Check your camera and mic in the lobby before joining.'
                          : 'You can join 10 minutes before the call.'}
                    </p>
                  </div>
                )}

                {/* AI Agent Banner */}
                <div className="flex items-center justify-between gap-3 rounded-[14px] border border-[#E2E0E6] bg-white px-4 py-3.5">
                  <div className="flex items-center gap-2.5 text-[12px] text-[#353241]">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#5F5F69]" />
                    <span>{data?.aiAgentSummary}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPastDrawer(true)}
                    className="shrink-0 text-[12px] font-semibold text-[#18171D] hover:underline"
                  >
                    View all &gt;
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* C23 Fan Request Side Panel */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35">
          <div className="flex h-full w-full max-w-[420px] flex-col justify-between bg-white p-6 shadow-elevation-md">
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EFEFF4] text-[14px] font-semibold text-[#353241]">
                    {selectedRequest.fanName
                      .split(' ')
                      .map((p) => p[0])
                      .join('')}
                  </div>
                  <div>
                    <h2 className="text-[16px] font-semibold text-[#18171D]">
                      {selectedRequest.fanName}
                    </h2>
                    <p className="text-[12px] text-[#5F5F69]">
                      {selectedRequest.fanHandle} · Fan since Aug 2026
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#F5F6F9] px-2.5 py-0.5 text-[11px] font-medium text-[#353241]">
                        {selectedRequest.fanTag}
                      </span>
                      {selectedRequest.expiresLabel && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4E5] px-2.5 py-0.5 text-[11px] font-medium text-[#B06810]">
                          <Clock className="h-3 w-3" />
                          {selectedRequest.expiresLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="rounded-lg p-1 text-[#5F5F69] hover:bg-[#F5F6F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 space-y-4 border-t border-[#F0EEEB] pt-5 text-[13px]">
                <div className="flex items-start gap-3">
                  <Video className="mt-0.5 h-4 w-4 text-[#5F5F69]" />
                  <div>
                    <p className="text-[11px] text-[#7A7984]">Call</p>
                    <p className="font-semibold text-[#18171D]">
                      {selectedRequest.callType} call · {selectedRequest.durationMin} min
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-4 w-4 text-[#5F5F69]" />
                  <div>
                    <p className="text-[11px] text-[#7A7984]">When</p>
                    <p className="font-semibold text-[#18171D]">
                      {selectedRequest.dateLabel} · {selectedRequest.timeLabel} IST
                    </p>
                    {selectedRequest.conflictHint && (
                      <p className="mt-0.5 text-[11px] text-[#7A7984]">
                        {selectedRequest.conflictHint}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Check className="mt-0.5 h-4 w-4 text-[#5F5F69]" />
                  <div>
                    <p className="text-[11px] text-[#7A7984]">Payment</p>
                    <p className="font-semibold text-[#18171D]">
                      ₹{selectedRequest.amount.toLocaleString('en-IN')} paid
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#7A7984]">
                      Held safely until you accept. Refunded to{' '}
                      {selectedRequest.fanName.split(' ')[0]} automatically if you decline.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-[12px] bg-[#F5F6F9] p-4">
                <p className="text-[11px] font-medium text-[#7A7984]">
                  Message from {selectedRequest.fanName.split(' ')[0]}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#18171D]">
                  &ldquo;{selectedRequest.note || 'Looking forward to the call!'}&rdquo;
                </p>
              </div>
            </div>

            {selectedRequest.status === 'pending' && (
              <div className="flex justify-end gap-2.5 border-t border-[#F0EEEB] pt-4">
                <button
                  type="button"
                  onClick={() => setDeclineTarget(selectedRequest)}
                  className="rounded-[10px] border border-[#F0D5D2] px-5 py-2.5 text-[13px] font-semibold text-[#D64B3E] hover:bg-red-50"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => handleAccept(selectedRequest)}
                  className="rounded-[10px] bg-[#18171D] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#2B2933]"
                >
                  Accept
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* C36 Decline Request Modal */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleDeclineSubmit}
            className="w-full max-w-[500px] rounded-[20px] bg-white p-6 shadow-elevation-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#18171D]">
                  Decline {declineTarget.fanName.split(' ')[0]}&apos;s request?
                </h2>
                <p className="mt-0.5 text-[12px] text-[#5F5F69]">
                  {declineTarget.dateLabel} · {declineTarget.timeLabel} · {declineTarget.callType} ·{' '}
                  {declineTarget.durationMin} min · ₹{declineTarget.amount.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="text-[#5F5F69]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-5 text-[13px] font-semibold text-[#18171D]">Reason</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {DECLINE_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setDeclineReason(reason)}
                  className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition ${
                    declineReason === reason
                      ? 'border-[#18171D] bg-[#18171D] text-white'
                      : 'border-[#E2E0E6] bg-white text-[#353241]'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>

            <div className="mt-5">
              <label className="block text-[13px] font-semibold text-[#18171D]">
                Message for {declineTarget.fanName.split(' ')[0]}{' '}
                <span className="font-normal text-[#7A7984]">(optional)</span>
              </label>
              <p className="text-[12px] text-[#5F5F69]">
                {declineTarget.fanName.split(' ')[0]} will see this. A short note on why helps.
              </p>
              <textarea
                maxLength={300}
                rows={3}
                value={declineMessage}
                onChange={(e) => setDeclineMessage(e.target.value)}
                placeholder={`e.g. "So sorry ${declineTarget.fanName.split(' ')[0]}, I'm travelling that day — would love to chat another time!"`}
                className="mt-2 w-full rounded-[10px] border border-[#E2E0E6] p-3 text-[13px] outline-none focus:border-[#18171D]"
              />
              <p className="text-right text-[11px] text-[#7A7984]">{declineMessage.length} / 300</p>
            </div>

            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[13px]">
              <input
                type="checkbox"
                checked={sendBookingLink}
                onChange={(e) => setSendBookingLink(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#18171D]"
              />
              <span>
                <span className="font-semibold text-[#18171D]">
                  Send my booking link so {declineTarget.fanName.split(' ')[0]} can pick another time
                </span>
                <span className="block text-[12px] text-[#5F5F69]">
                  They&apos;ll see your open times for the next 30 days.
                </span>
              </span>
            </label>

            <div className="mt-4 rounded-[10px] bg-[#F5F6F9] px-3.5 py-2.5 text-[12px] text-[#5F5F69]">
              {declineTarget.fanName.split(' ')[0]} gets her ₹
              {declineTarget.amount.toLocaleString('en-IN')} back automatically. The slot opens up
              for others.
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="rounded-[10px] border border-[#E2E0E6] px-4 py-2 text-[13px] font-semibold text-[#18171D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[10px] bg-[#D64B3E] px-4 py-2 text-[13px] font-semibold text-white"
              >
                Decline request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* C49 Confirm Cancel All Upcoming Calls */}
      {confirmCancelAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[420px] rounded-[20px] bg-white p-6 shadow-elevation-md">
            <h3 className="text-[18px] font-semibold text-[#18171D]">
              Cancel all upcoming calls?
            </h3>
            <p className="mt-1.5 text-[13px] text-[#5F5F69]">
              All {data?.upcoming?.length || 0} scheduled calls will be cancelled and callers will
              be refunded automatically.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancelAll(false)}
                className="rounded-[10px] border border-[#E2E0E6] px-4 py-2 text-[13px] font-semibold text-[#18171D]"
              >
                Keep calls
              </button>
              <button
                type="button"
                onClick={handleCancelAllUpcoming}
                className="rounded-[10px] bg-[#D64B3E] px-4 py-2 text-[13px] font-semibold text-white"
              >
                Cancel all upcoming calls
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Past / Refunded Calls Drawer */}
      {showPastDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35">
          <div className="h-full w-full max-w-[420px] bg-white p-6 shadow-elevation-md">
            <div className="flex items-center justify-between border-b border-[#F0EEEB] pb-4">
              <h2 className="text-[17px] font-semibold text-[#18171D]">Past calls</h2>
              <button type="button" onClick={() => setShowPastDrawer(false)}>
                <X className="h-4 w-4 text-[#5F5F69]" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {(data?.past || []).length === 0 ? (
                <p className="text-[13px] text-[#5F5F69]">No past or declined calls yet.</p>
              ) : (
                data.past.map((p) => (
                  <div key={p.id} className="rounded-[12px] border border-[#E2E0E6] p-4">
                    <div className="flex justify-between">
                      <span className="text-[14px] font-semibold text-[#18171D]">{p.fanName}</span>
                      <span className="rounded-full bg-[#F5F6F9] px-2 py-0.5 text-[11px] font-medium capitalize text-[#5F5F69]">
                        {p.status} {p.refunded ? '· Refunded' : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#5F5F69]">
                      {p.dateLabel} · {p.timeLabel} · ₹{p.amount.toLocaleString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Call Lobby Modal (C48 / C50) */}
      {joinLobbyCall && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[460px] rounded-[20px] bg-[#18171D] p-6 text-white shadow-elevation-md">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold">Call Room · {joinLobbyCall.fanName}</h3>
              <button type="button" onClick={() => setJoinLobbyCall(null)}>
                <X className="h-4 w-4 text-white/70" />
              </button>
            </div>
            <div className="mt-4 flex h-44 items-center justify-center rounded-[14px] bg-white/10 text-[13px] text-white/75">
              Camera &amp; microphone ready · {joinLobbyCall.callType} ({joinLobbyCall.durationMin}{' '}
              min)
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setJoinLobbyCall(null)}
                className="rounded-[10px] bg-[#D64B3E] px-4 py-2 text-[13px] font-semibold text-white"
              >
                Leave Room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* C32 Green Refund / Action Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[#3E9660] px-5 py-2.5 text-[13px] font-medium text-white shadow-elevation-md">
          <Check className="h-4 w-4" />
          <span>{toast.message}</span>
          {toast.undoId && (
            <button
              type="button"
              onClick={() => handleUndoDecline(toast.undoId)}
              className="ml-1 font-semibold underline"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </SidebarShell>
  );
}
