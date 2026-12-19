import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CALENDAR_COLORS,
  CalendarColor,
  CalendarEvent,
  formatDateCs,
  formatMonthYearCs,
  formatShortDateCs,
  getCalendarColorMeta,
  getEventsForDate,
  getMonthGrid,
  getTodayIsoDate,
  getUpcomingEvents,
  loadCalendarEvents,
  saveCalendarEvents,
} from '../../core/calendarStore';
import {
  deleteCalendarEventFromCloud,
  loadCalendarFromCloud,
  mergeByIdLatest,
  saveCalendarEventToCloud,
} from '../../core/cloudSync';

const WEEKDAY_HEADERS = ['PO', 'ÚT', 'ST', 'ČT', 'PÁ', 'SO', 'NE'];

interface RavenCalendarAppProps {
  authUser?: User | null;
}

interface EventFormState {
  id: string | null;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  color: CalendarColor;
  location: string;
  notes: string;
}

function createEmptyForm(date: string): EventFormState {
  return {
    id: null,
    title: '',
    date,
    startTime: '09:00',
    endTime: '10:00',
    allDay: false,
    color: 'indigo',
    location: '',
    notes: '',
  };
}

export const RavenCalendarApp: React.FC<RavenCalendarAppProps> = ({ authUser }) => {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const now = useMemo(() => new Date(), []);

  const [events, setEvents] = useState<CalendarEvent[]>(() => loadCalendarEvents());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<EventFormState>(() => createEmptyForm(todayIso));
  const [cloudSynced, setCloudSynced] = useState(false);

  useEffect(() => {
    saveCalendarEvents(events);
  }, [events]);

  // Hydrate & merge calendar events from Firestore when signed in
  useEffect(() => {
    if (!authUser) {
      setCloudSynced(false);
      return;
    }
    let cancelled = false;
    loadCalendarFromCloud(authUser.uid)
      .then((cloudEvents) => {
        if (cancelled) return;
        setEvents((prev) => mergeByIdLatest(prev, cloudEvents));
        setCloudSynced(true);
      })
      .catch(() => {
        if (!cancelled) setCloudSynced(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        (ev.location && ev.location.toLowerCase().includes(q)) ||
        (ev.notes && ev.notes.toLowerCase().includes(q))
    );
  }, [events, searchQuery]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [filteredEvents]);

  const gridCells = useMemo(
    () => getMonthGrid(viewYear, viewMonth, todayIso),
    [viewYear, viewMonth, todayIso]
  );

  const selectedDayEvents = useMemo(
    () => getEventsForDate(filteredEvents, selectedDate),
    [filteredEvents, selectedDate]
  );

  const upcomingEvents = useMemo(
    () => getUpcomingEvents(filteredEvents, todayIso, 10),
    [filteredEvents, todayIso]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(getTodayIsoDate(d));
  };

  const openCreateModal = (isoDate: string = selectedDate) => {
    setForm(createEmptyForm(isoDate));
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setForm({
      id: ev.id,
      title: ev.title,
      date: ev.date,
      startTime: ev.startTime || '09:00',
      endTime: ev.endTime || '10:00',
      allDay: Boolean(ev.allDay),
      color: ev.color,
      location: ev.location || '',
      notes: ev.notes || '',
    });
    setModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title || !form.date) return;

    let savedEvent: CalendarEvent;
    if (form.id) {
      const existing = events.find((ev) => ev.id === form.id);
      savedEvent = {
        id: form.id,
        title,
        date: form.date,
        startTime: form.allDay ? undefined : form.startTime,
        endTime: form.allDay ? undefined : form.endTime,
        allDay: form.allDay,
        color: form.color,
        location: form.location.trim() || undefined,
        notes: form.notes.trim() || undefined,
        createdAt: existing?.createdAt ?? Date.now(),
      };
      setEvents((prev) => prev.map((ev) => (ev.id === form.id ? savedEvent : ev)));
    } else {
      savedEvent = {
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        date: form.date,
        startTime: form.allDay ? undefined : form.startTime,
        endTime: form.allDay ? undefined : form.endTime,
        allDay: form.allDay,
        color: form.color,
        location: form.location.trim() || undefined,
        notes: form.notes.trim() || undefined,
        createdAt: Date.now(),
      };
      setEvents((prev) => [...prev, savedEvent]);
    }

    if (authUser && authUser.emailVerified) {
      saveCalendarEventToCloud(authUser.uid, savedEvent).catch(() => {});
    }

    setSelectedDate(form.date);
    const [y, m] = form.date.split('-').map(Number);
    if (!Number.isNaN(y) && !Number.isNaN(m)) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setModalOpen(false);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    if (authUser && authUser.emailVerified) {
      deleteCalendarEventFromCloud(authUser.uid, id).catch(() => {});
    }
  };

  return (
    <div className="min-h-full bg-[#F8F9FA] dark:bg-[#1B1C1D] text-[#202124] dark:text-[#E8EAED] flex flex-col">
      {/* Google Calendar Top Bar */}
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-[#DADCE0] dark:border-[#303134] bg-white dark:bg-[#202124] shrink-0">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1A73E8] text-white flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <h1 className="text-[20px] font-normal tracking-[-0.015em] hidden sm:block">Kalendář</h1>
          </div>

          <button
            type="button"
            onClick={goToday}
            className="h-9 px-4 rounded-full border border-[#DADCE0] dark:border-[#3C4043] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] text-[13.5px] font-medium transition cursor-pointer"
          >
            Dnes
          </button>

          <div className="flex items-center">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Předchozí měsíc"
              className="w-8 h-8 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] inline-flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Další měsíc"
              className="w-8 h-8 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] inline-flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-[19px] sm:text-[21px] font-normal">
            {formatMonthYearCs(viewYear, viewMonth)}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {authUser && cloudSynced && (
            <span className="hidden lg:inline-flex items-center gap-1.5 text-[12px] text-[#5F6368] dark:text-[#9AA0A6]">
              <Cloud className="w-3.5 h-3.5 text-emerald-500" />
              Synchronizováno
            </span>
          )}
          <div className="relative hidden sm:block">
            <Search className="w-4 h-4 text-[#5F6368] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hledat události"
              className="w-48 lg:w-60 h-9 pl-9 pr-3 rounded-full bg-[#F1F3F4] dark:bg-[#303134] text-sm placeholder:text-[#5F6368] focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
            />
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Left Sidebar: Material 3 Create Button + Mini Month + Upcoming Agenda */}
        <aside className="hidden lg:flex w-[264px] shrink-0 flex-col p-4 bg-white dark:bg-[#202124] border-r border-[#E8EAED] dark:border-[#303134] gap-5">
          <button
            type="button"
            onClick={() => openCreateModal(selectedDate)}
            className="w-fit inline-flex items-center gap-2.5 h-12 px-5 rounded-2xl bg-white dark:bg-[#303134] hover:bg-[#F8F9FA] dark:hover:bg-[#3C4043] border border-[#DADCE0] dark:border-transparent shadow-md text-[14px] font-medium transition active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-5 h-5 text-[#1A73E8] dark:text-[#8AB4F8]" />
            Vytvořit
          </button>

          {/* Mini Month */}
          <div>
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[13px] font-medium">{formatMonthYearCs(viewYear, viewMonth)}</span>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  className="p-1 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  className="p-1 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 text-center text-[10px] font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1">
              {WEEKDAY_HEADERS.map((d) => (
                <span key={d} className="py-1">{d.slice(0, 1)}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-0.5 text-center">
              {gridCells.map((cell) => {
                const isSelected = cell.isoDate === selectedDate;
                return (
                  <button
                    key={`mini-${cell.isoDate}`}
                    type="button"
                    onClick={() => setSelectedDate(cell.isoDate)}
                    className={`w-7 h-7 mx-auto rounded-full text-[11px] flex items-center justify-center transition cursor-pointer ${
                      cell.isToday
                        ? 'bg-[#1A73E8] text-white font-semibold'
                        : isSelected
                          ? 'bg-[#D2E3FC] text-[#174EA6] dark:bg-[#004A77] dark:text-[#C2E7FF] font-semibold'
                          : cell.isCurrentMonth
                            ? 'text-[#202124] dark:text-[#E8EAED] hover:bg-[#F1F3F4] dark:hover:bg-[#303134]'
                            : 'text-[#9AA0A6] dark:text-[#5F6368]'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upcoming Agenda */}
          <div className="flex-1 min-h-0 flex flex-col">
            <h3 className="text-[12.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] px-1 mb-2">
              Nadcházející ({upcomingEvents.length})
            </h3>
            {upcomingEvents.length === 0 ? (
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] px-1">
                Zatím žádné naplánované události.
              </p>
            ) : (
              <div className="space-y-1 overflow-y-auto pr-1">
                {upcomingEvents.map((ev) => {
                  const meta = getCalendarColorMeta(ev.color);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setSelectedDate(ev.date);
                        const [y, m] = ev.date.split('-').map(Number);
                        if (!Number.isNaN(y) && !Number.isNaN(m)) {
                          setViewYear(y);
                          setViewMonth(m - 1);
                        }
                      }}
                      className="w-full text-left flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#F1F3F4] dark:hover:bg-[#303134] transition cursor-pointer"
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-medium truncate">{ev.title}</div>
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                          {formatShortDateCs(ev.date)}
                          {ev.allDay ? ' · Celý den' : ev.startTime ? ` · ${ev.startTime}` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Main Google Calendar Hairline Month Grid */}
        <section className="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#1B1C1D]">
          <div className="grid grid-cols-7 border-b border-[#E8EAED] dark:border-[#303134]">
            {WEEKDAY_HEADERS.map((dayName) => (
              <div
                key={dayName}
                className="text-center text-[11px] font-medium tracking-wider text-[#5F6368] dark:text-[#9AA0A6] py-2 border-r last:border-r-0 border-[#E8EAED] dark:border-[#303134]"
              >
                {dayName}
              </div>
            ))}
          </div>

          <div className="flex-1 grid grid-cols-7 auto-rows-fr">
            {gridCells.map((cell) => {
              const dayEvents = eventsByDate.get(cell.isoDate) ?? [];
              const isSelected = cell.isoDate === selectedDate;

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => setSelectedDate(cell.isoDate)}
                  onDoubleClick={() => openCreateModal(cell.isoDate)}
                  className={`min-h-[88px] p-1.5 text-left flex flex-col border-b border-r border-[#E8EAED] dark:border-[#303134] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#E8F0FE]/60 dark:bg-[#8AB4F8]/10'
                      : 'hover:bg-[#F8F9FA] dark:hover:bg-[#242527]'
                  }`}
                >
                  <div className="flex items-center justify-center w-full mb-1">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[12px] font-medium ${
                        cell.isToday
                          ? 'bg-[#1A73E8] text-white'
                          : cell.isCurrentMonth
                            ? 'text-[#202124] dark:text-[#E8EAED]'
                            : 'text-[#9AA0A6] dark:text-[#5F6368]'
                      }`}
                    >
                      {cell.day}
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 w-full overflow-hidden">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const meta = getCalendarColorMeta(ev.color);
                      return (
                        <div
                          key={ev.id}
                          className={`truncate text-[11px] font-medium px-2 py-0.5 rounded-md ${meta.badge}`}
                        >
                          {!ev.allDay && ev.startTime ? `${ev.startTime} ` : ''}
                          {ev.title}
                        </div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <span className="text-[10.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] px-1.5">
                        +{dayEvents.length - 3} další
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Selected Day Strip */}
        <aside className="hidden xl:flex w-[280px] shrink-0 flex-col bg-white dark:bg-[#202124] border-l border-[#E8EAED] dark:border-[#303134] p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#1A73E8] dark:text-[#8AB4F8]">
                Vybraný den
              </p>
              <h3 className="text-[15px] font-medium mt-0.5">{formatDateCs(selectedDate)}</h3>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal(selectedDate)}
              className="w-8 h-8 rounded-full bg-[#E8F0FE] dark:bg-[#8AB4F8]/15 text-[#1A73E8] dark:text-[#8AB4F8] inline-flex items-center justify-center cursor-pointer"
              title="Přidat událost"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {selectedDayEvents.length === 0 ? (
            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#292A2D] p-5 text-center">
              <p className="text-[13px] text-[#5F6368] dark:text-[#9AA0A6]">
                Žádné události pro tento den.
              </p>
              <button
                type="button"
                onClick={() => openCreateModal(selectedDate)}
                className="mt-2.5 text-[12.5px] font-medium text-[#1A73E8] dark:text-[#8AB4F8] hover:underline cursor-pointer"
              >
                + Přidat událost
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto">
              {selectedDayEvents.map((ev) => {
                const meta = getCalendarColorMeta(ev.color);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-2xl bg-[#F8F9FA] dark:bg-[#292A2D] border-l-4 ${meta.border} p-3.5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-[13.5px] leading-snug">{ev.title}</h4>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          aria-label="Upravit událost"
                          className="p-1.5 rounded-full text-[#5F6368] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev.id)}
                          aria-label="Smazat událost"
                          className="p-1.5 rounded-full text-[#5F6368] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#5F6368] dark:text-[#9AA0A6]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {ev.allDay
                          ? 'Celý den'
                          : `${ev.startTime || ''}${ev.endTime ? ` – ${ev.endTime}` : ''}`}
                      </span>
                      {ev.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {ev.location}
                        </span>
                      )}
                    </div>
                    {ev.notes && (
                      <p className="mt-2 text-[12px] text-[#5F6368] dark:text-[#C4C7C5] whitespace-pre-wrap">
                        {ev.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* Floating Mobile Create Button */}
      <button
        type="button"
        onClick={() => openCreateModal(selectedDate)}
        aria-label="Nová událost"
        className="lg:hidden fixed bottom-6 right-6 w-14 h-14 rounded-2xl bg-[#1A73E8] text-white shadow-xl flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Create / Edit Event Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="w-full max-w-md rounded-3xl bg-white dark:bg-[#292A2D] shadow-2xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium">
                  {form.id ? 'Upravit událost' : 'Nová událost'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Zavřít"
                  className="p-1.5 rounded-full text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEvent} className="space-y-4">
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Přidat název"
                  className="w-full pb-2 bg-transparent border-b-2 border-[#DADCE0] dark:border-[#3C4043] focus:border-[#1A73E8] dark:focus:border-[#8AB4F8] text-lg font-normal focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1">
                      Datum
                    </label>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.allDay}
                        onChange={(e) => setForm((prev) => ({ ...prev, allDay: e.target.checked }))}
                        className="rounded accent-[#1A73E8]"
                      />
                      Celodenní
                    </label>
                  </div>
                </div>

                {!form.allDay && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1">
                        Od
                      </label>
                      <input
                        type="time"
                        value={form.startTime}
                        onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1">
                        Do
                      </label>
                      <input
                        type="time"
                        value={form.endTime}
                        onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11.5px] font-medium text-[#5F6368] dark:text-[#9AA0A6] mb-1.5">
                    Barva
                  </label>
                  <div className="flex items-center gap-2">
                    {CALENDAR_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, color: c.id }))}
                        title={c.label}
                        className={`w-7 h-7 rounded-full ${c.dot} transition-transform cursor-pointer ${
                          form.color === c.id
                            ? 'ring-2 ring-offset-2 ring-[#1A73E8] dark:ring-offset-[#292A2D] scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                  placeholder="Přidat místo"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                />

                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Přidat popis"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-1 focus:ring-[#1A73E8] resize-none"
                />

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-full text-sm font-medium text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                  >
                    Zrušit
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-full bg-[#1A73E8] hover:bg-[#1765CC] dark:bg-[#8AB4F8] dark:text-[#202124] text-white text-sm font-medium cursor-pointer"
                  >
                    Uložit
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
