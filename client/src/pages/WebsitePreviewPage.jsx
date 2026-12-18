import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Image as ImageIcon, Link2, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const COLOR_OPTIONS = [
  { id: 'purple', label: 'Purple', hex: '#5B3DF5' },
  { id: 'charcoal', label: 'Charcoal', hex: '#111114' },
  { id: 'orange', label: 'Orange', hex: '#F05A28' },
  { id: 'red', label: 'Red', hex: '#E13B2B' },
];

const FONT_OPTIONS = [
  { id: 'Geist', label: 'Geist', className: 'font-geist' },
  { id: 'Figtree', label: 'Figtree', className: 'font-figtree' },
  { id: 'DM Sans', label: 'DM Sans', className: 'font-dm-sans' },
  { id: 'Urbanist', label: 'Urbanist', className: 'font-urbanist' },
];

export function WebsitePreviewPage() {
  const navigate = useNavigate();
  const { user, updateSessionUser } = useAuth();
  const [selectedColor, setSelectedColor] = useState(user?.websiteTheme?.color || 'purple');
  const [selectedFont, setSelectedFont] = useState(user?.websiteTheme?.font || 'Geist');
  const [saving, setSaving] = useState(false);

  const activeColor = COLOR_OPTIONS.find((c) => c.id === selectedColor) || COLOR_OPTIONS[0];
  const activeFont = FONT_OPTIONS.find((f) => f.id === selectedFont) || FONT_OPTIONS[0];
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Maya Chen';
  const username = user?.username || 'aanya';

  async function handleFinish(skip = false) {
    setSaving(true);
    try {
      const res = await apiRequest('/creator/website', {
        method: 'PUT',
        body: JSON.stringify({
          color: skip ? user?.websiteTheme?.color || 'purple' : selectedColor,
          font: skip ? user?.websiteTheme?.font || 'Geist' : selectedFont,
        }),
      });
      updateSessionUser(res.user);
      navigate('/bookings');
    } catch {
      navigate('/bookings');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-white px-6 py-12 text-[#18171D]">
      <div className="mx-auto max-w-[1220px]">
        <div className="text-center">
          <h1 className="text-[28px] font-semibold tracking-tight text-[#18171D]">
            Here&apos;s your website
          </h1>
          <p className="mt-1.5 text-[14px] text-[#5F5F69]">
            Preview and customize the look — you can always change this later.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1.55fr_1fr]">
          {/* Browser Preview Frame */}
          <div className="overflow-hidden rounded-[20px] border border-[#E2E0E6] bg-white shadow-elevation-md">
            {/* Browser Top Chrome */}
            <div className="flex items-center gap-3 border-b border-[#F0EEEB] bg-[#FAFAF8] px-4 py-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D9D8DF]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#D9D8DF]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#D9D8DF]" />
              </div>
              <div className="rounded-full border border-[#E2E0E6] bg-white px-4 py-1 text-[12px] text-[#5F5F69]">
                creators.app/{username}
              </div>
            </div>

            {/* Live Preview Content */}
            <div className={`p-6 ${activeFont.className}`}>
              <div className="flex items-center justify-between border-b border-[#F0EEEB] pb-4">
                <div className="flex items-center gap-5 text-[13px] font-medium">
                  <span className="border-b-2 border-[#18171D] pb-1 text-[#18171D]">Home</span>
                  <span className="text-[#5F5F69]">Exclusive</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-medium text-[#5F5F69]">Log In</span>
                  <span
                    style={{ backgroundColor: activeColor.hex }}
                    className="rounded-lg px-3.5 py-1.5 text-[12px] font-semibold text-white"
                  >
                    Join
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[200px_1fr_175px]">
                {/* Creator Profile Card */}
                <div>
                  <div className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#F3D1BD] via-[#B49A8E] to-[#34303B] p-4 pt-20 text-white">
                    {user?.avatarUrl && (
                      <img
                        src={user.avatarUrl}
                        alt={displayName}
                        className="mx-auto mb-2 h-14 w-14 rounded-full border-2 border-white object-cover"
                      />
                    )}
                  </div>
                  <h3 className="mt-3 text-center text-[15px] font-semibold text-[#18171D]">
                    {displayName}
                  </h3>
                  <p className="mt-1 text-center text-[11px] leading-relaxed text-[#5F5F69]">
                    Yoga teacher &amp; wellness coach · slow living advocate. Sharing what&apos;s
                    helping me build a life that feels good.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      style={{ backgroundColor: activeColor.hex }}
                      className="flex-1 rounded-lg py-2 text-[11px] font-semibold text-white"
                    >
                      Send Enquiry
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-[#E2E0E6] px-2.5 py-2 text-[11px] font-medium text-[#18171D]"
                    >
                      Connect
                    </button>
                  </div>
                  <div className="mt-4 rounded-[12px] border border-[#F0EEEB] bg-[#FAFAF8] p-3">
                    <p className="text-[11px] font-semibold text-[#18171D]">Highlights</p>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {['Yoga', 'Routine', 'Studio', 'Q&A'].map((item) => (
                        <div key={item} className="text-center">
                          <div className="mx-auto h-7 w-7 rounded-md bg-[#E5E4EA]" />
                          <span className="mt-1 block text-[9px] text-[#5F5F69]">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recent Feed Column */}
                <div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-full bg-[#18171D] px-2.5 py-1 font-medium text-white">
                      All
                    </span>
                    <span className="rounded-full border border-[#E2E0E6] px-2.5 py-1 text-[#5F5F69]">
                      Members Only
                    </span>
                    <span className="rounded-full border border-[#E2E0E6] px-2.5 py-1 text-[#5F5F69]">
                      Public
                    </span>
                  </div>
                  <p className="mt-3 text-[12px] font-semibold text-[#18171D]">Recent</p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    <div className="col-span-2 row-span-2 flex h-36 items-center justify-center rounded-lg bg-[#D5D5DA] text-[#8E8D98]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                    <div className="h-[69px] rounded-lg bg-[#DFDFE4]" />
                    <div className="h-[69px] rounded-lg bg-[#DFDFE4]" />
                    <div className="h-[69px] rounded-lg bg-[#DFDFE4]" />
                    <div className="flex h-[69px] items-center justify-center rounded-lg bg-[#2B2933] text-[12px] font-semibold text-white">
                      +3
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] font-medium text-[#18171D]">
                    Sunday market haul + what&apos;s in my studio bag this week
                  </p>
                  <p className="mt-1 text-[11px] text-[#5F5F69]">
                    Three things I wish someone told me before my first year of teaching...
                  </p>
                </div>

                {/* Right Promo & Subscriptions */}
                <div className="space-y-3">
                  <div
                    style={{
                      background: `linear-gradient(145deg, ${activeColor.hex}, #18171D)`,
                    }}
                    className="rounded-[14px] p-3.5 text-white"
                  >
                    <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase">
                      Upcoming Event
                    </span>
                    <p className="mt-4 text-[12px] font-semibold leading-snug">
                      Live Q&amp;A: Building a Slow Morning Routine
                    </p>
                    <span className="mt-2 inline-block rounded bg-white px-2.5 py-1 text-[10px] font-semibold text-[#18171D]">
                      Set Reminder
                    </span>
                  </div>

                  <p className="text-[11px] font-semibold text-[#18171D]">Subscriptions</p>
                  <div className="rounded-[12px] border border-[#E2E0E6] p-3">
                    <p className="text-[11px] font-semibold">Community</p>
                    <p className="text-[14px] font-bold">
                      ₹199<span className="text-[10px] font-normal text-[#5F5F69]">/mo</span>
                    </p>
                    <button
                      type="button"
                      style={{ backgroundColor: activeColor.hex }}
                      className="mt-2 w-full rounded-lg py-1.5 text-[11px] font-semibold text-white"
                    >
                      Subscribe
                    </button>
                  </div>
                  <div className="rounded-[12px] border border-[#E2E0E6] p-3">
                    <p className="text-[11px] font-semibold">Inner Circle</p>
                    <p className="text-[14px] font-bold">
                      ₹599<span className="text-[10px] font-normal text-[#5F5F69]">/mo</span>
                    </p>
                    <button
                      type="button"
                      style={{ backgroundColor: activeColor.hex }}
                      className="mt-2 w-full rounded-lg py-1.5 text-[11px] font-semibold text-white"
                    >
                      Subscribe
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Customizer Column */}
          <div className="space-y-4">
            <div className="rounded-[18px] border border-[#E2E0E6] bg-white p-6">
              <h2 className="text-[18px] font-semibold text-[#18171D]">Make it yours</h2>
              <p className="mt-1 text-[13px] text-[#5F5F69]">
                Pick a look for your site. You can change this anytime.
              </p>

              <p className="mt-5 text-[13px] font-medium text-[#353241]">Color</p>
              <div className="mt-3 flex items-center gap-4">
                {COLOR_OPTIONS.map((c) => {
                  const active = c.id === selectedColor;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedColor(c.id)}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-full border-2 p-0.5 ${
                          active ? 'border-[#18171D]' : 'border-transparent'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: c.hex }}
                          className="h-full w-full rounded-full"
                        />
                      </span>
                      <span className="text-[11px] text-[#5F5F69]">{c.label}</span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-6 text-[13px] font-medium text-[#353241]">Font</p>
              <div className="mt-2.5 space-y-2.5">
                {FONT_OPTIONS.map((f) => {
                  const active = f.id === selectedFont;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFont(f.id)}
                      className={`flex w-full items-center gap-3 rounded-[10px] border px-4 py-3 text-left text-[14px] transition ${
                        active
                          ? 'border-[#18171D] bg-[#F5F4EF] font-semibold text-[#18171D]'
                          : 'border-[#F0EEEB] bg-[#F5F4EF]/70 text-[#353241] hover:border-[#E2E0E6]'
                      } ${f.className}`}
                    >
                      <span className="text-[15px]">Aa</span>
                      <span>{f.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 rounded-[18px] border border-[#E2E0E6] bg-white p-6 text-[13px] text-[#5F5F69]">
              <div className="flex items-center gap-3">
                <ImageIcon className="h-4 w-4 text-[#5F5F69]" />
                <span>Post exclusive content for your subscribers</span>
              </div>
              <div className="flex items-center gap-3">
                <Sparkles className="h-4 w-4 text-[#5F5F69]" />
                <span>Sell memberships &amp; one-off unlocks</span>
              </div>
              <div className="flex items-center gap-3">
                <Link2 className="h-4 w-4 text-[#5F5F69]" />
                <span>Replace every other bio link with this one</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTA Row */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(false)}
            style={{ backgroundColor: activeColor.hex }}
            className="rounded-[10px] px-6 py-3 text-[14px] font-semibold text-white transition hover:opacity-95"
          >
            {saving ? 'Saving...' : 'Complete Building the Website'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFinish(true)}
            className="rounded-[10px] border border-[#E2E0E6] bg-[#FAFAF8] px-6 py-3 text-[14px] font-medium text-[#18171D] transition hover:bg-[#F3F2EE]"
          >
            Skip to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
