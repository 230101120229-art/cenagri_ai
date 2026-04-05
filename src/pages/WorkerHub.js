import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import {
  acceptLaborJob,
  bookLocalWorker,
  createLaborJob,
  getLaborDashboard,
  getLaborJobMessages,
  getLaborPayoutSummary,
  getLaborReminderSettings,
  getMyPostedLaborJobs,
  getLocalWorkers,
  sendLaborJobMessage,
  updateLaborReminderSettings,
  updateLaborJobStatus,
} from '../services/api';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { normalizeRole } from '../utils/roleRouting';

const parseLaborDashboardPayload = (payload) => {
  if (!payload) return null;
  if (payload?.data?.overview) return payload.data;
  if (payload?.overview) return payload;
  return null;
};

const WorkerHub = () => {
  const { user } = useContext(AuthContext);
  const role = normalizeRole(user?.role);
  const [location, setLocation] = useState('');
  const [skill, setSkill] = useState('all');
  const [workers, setWorkers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [postedLaborJobs, setPostedLaborJobs] = useState([]);
  const [laborDashboard, setLaborDashboard] = useState(null);
  const [allAvailableJobs, setAllAvailableJobs] = useState([]);
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [jobPostForm, setJobPostForm] = useState({
    workType: 'Harvesting',
    location: 'Village A',
    wagePerDay: 500,
    scheduledDate: '',
    notes: '',
    days: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusText, setStatusText] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [dailyTargetInput, setDailyTargetInput] = useState('800');
  const [dailyTarget, setDailyTarget] = useState(800);
  const [attendanceDates, setAttendanceDates] = useState([]);
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [autoReminderEnabled, setAutoReminderEnabled] = useState(false);
  const [reminderTimeInput, setReminderTimeInput] = useState('07:00');
  const [autoReminderLog, setAutoReminderLog] = useState({});
  const [jobReminderTimes, setJobReminderTimes] = useState({});
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Chat modal state
  const [chatJobId, setChatJobId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatEvents, setChatEvents] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const normalizePhone = (value) => String(value || '').replace(/[^\d+]/g, '');

  const waLink = (phone, msg) => {
    const digits = String(phone || '').replace(/[^\d]/g, '');
    if (!digits) return null;
    return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
  };

  const openChat = async (jobId) => {
    setChatJobId(jobId);
    setChatMessages([]);
    setChatEvents([]);
    setChatLoading(true);
    try {
      const res = await getLaborJobMessages(jobId);
      setChatMessages(res?.data?.messages || []);
      setChatEvents(res?.data?.events || []);
    } catch (_err) { /* silent */ }
    setChatLoading(false);
  };

  const sendChat = async () => {
    const text = chatInput.trim();
    if (!text || !chatJobId) return;
    setChatInput('');
    try {
      await sendLaborJobMessage(chatJobId, text);
      const res = await getLaborJobMessages(chatJobId);
      setChatMessages(res?.data?.messages || []);
      setChatEvents(res?.data?.events || []);
    } catch (_err) { /* silent */ }
  };

  const fmtTs = (ts) => {
    if (!ts) return '';
    const d = new Date(Number(ts) * 1000);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const todayDate = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const getJobExpectedPay = (job) => {
    const wage = Number(job?.wage_per_day || 0);
    const days = Number(job?.days || 1);
    const pay = Number(job?.payment_amount || wage * days);
    return Number.isFinite(pay) ? Math.max(0, pay) : 0;
  };

  const getDistanceLabel = (job) => {
    const rawDistance = Number(job?.distance_km);
    if (Number.isFinite(rawDistance) && rawDistance >= 0) {
      return `${rawDistance} km`;
    }
    return 'Distance update soon';
  };

  const dayDiffFromToday = useCallback((dateValue) => {
    const raw = String(dateValue || '').trim();
    if (!raw || raw.length < 10) return null;
    const start = new Date(`${todayDate}T00:00:00`);
    const target = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(target.getTime())) return null;
    const diffMs = target.getTime() - start.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  }, [todayDate]);

  const getReminderLabel = (scheduledDate) => {
    const diff = dayDiffFromToday(scheduledDate);
    if (diff === 0) return 'Aaj shift hai';
    if (diff === 1) return 'Kal shift hai';
    if (typeof diff === 'number' && diff > 1) return `${diff} din baad shift`;
    return 'Date check karo';
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'available-jobs', label: 'Available Jobs' },
    { id: 'my-jobs', label: 'My Jobs' },
    { id: 'calendar', label: 'Work Calendar' },
    { id: 'earnings', label: 'Earnings' },
    { id: 'job-history', label: 'Job History' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'profile', label: 'Profile' },
    { id: 'settings', label: 'Settings' },
  ];

  const applyReminderSettings = useCallback((settings) => {
    if (!settings || typeof settings !== 'object') return;
    const defaultTime = String(settings?.default_time || '').trim();
    if (/^([01]\d|2[0-3]):([0-5]\d)$/.test(defaultTime)) {
      setReminderTimeInput(defaultTime);
    }
    setAutoReminderEnabled(Boolean(settings?.auto_enabled));
    if (settings?.job_times && typeof settings.job_times === 'object') {
      setJobReminderTimes(settings.job_times);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadWorkerFinder = async () => {
      try {
        setLoading(true);
        setError('');
        const [workersResponse, postedResponse] = await Promise.all([
          getLocalWorkers({ location, skill }),
          getMyPostedLaborJobs(),
        ]);
        if (!mounted) return;
        setWorkers(workersResponse?.data?.workers || []);
        setBookings(workersResponse?.data?.bookings || []);
        setPostedLaborJobs(postedResponse?.data?.jobs || []);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.detail || 'Unable to load worker data.');
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    const loadLaborData = async () => {
      try {
        setLoading(true);
        setError('');
        const [filteredResponse, allResponse] = await Promise.all([
          getLaborDashboard({ location }),
          getLaborDashboard({ location: '' }),
        ]);
        if (!mounted) return;
        const filteredDashboard = parseLaborDashboardPayload(filteredResponse);
        const allDashboard = parseLaborDashboardPayload(allResponse);
        setLaborDashboard(filteredDashboard || allDashboard || null);
        setAllAvailableJobs(allDashboard?.available_jobs || []);
        applyReminderSettings(filteredDashboard?.reminder_settings || allDashboard?.reminder_settings || null);
        setLastSyncedAt(new Date());

        if (
          location.trim() &&
          (filteredDashboard?.available_jobs || []).length === 0 &&
          (allDashboard?.available_jobs || []).length > 0
        ) {
          setStatusText('Aapke area me abhi job nahi hai. Neeche suggested locations try karo.');
        }
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.detail || 'Unable to load labor dashboard.');
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    if (role === 'worker') {
      loadLaborData();
    } else {
      loadWorkerFinder();
    }

    return () => {
      mounted = false;
    };
  }, [applyReminderSettings, location, role, skill]);

  const handleBook = async (worker) => {
    try {
      setError('');
      const requesterName = user?.name || user?.email || 'Farmer';
      await bookLocalWorker({ workerId: worker.id, requesterName, days: 1 });
      const response = await getLocalWorkers({ location, skill });
      setWorkers(response?.data?.workers || []);
      setBookings(response?.data?.bookings || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to book worker.');
    }
  };

  const reloadLaborDashboard = async () => {
    setError('');
    const [filteredResponse, allResponse] = await Promise.all([
      getLaborDashboard({ location }),
      getLaborDashboard({ location: '' }),
    ]);
    const filteredDashboard = parseLaborDashboardPayload(filteredResponse);
    const allDashboard = parseLaborDashboardPayload(allResponse);
    setLaborDashboard(filteredDashboard || allDashboard || null);
    setAllAvailableJobs(allDashboard?.available_jobs || []);
    applyReminderSettings(filteredDashboard?.reminder_settings || allDashboard?.reminder_settings || null);
    setLastSyncedAt(new Date());
    setStatusText('Dashboard refresh ho gaya.');
  };

  const reloadPostedLaborJobs = async () => {
    const response = await getMyPostedLaborJobs();
    setPostedLaborJobs(response?.data?.jobs || []);
  };

  const handleAcceptJob = async (jobId) => {
    try {
      setError('');
      setStatusText('Accepting job...');
      await acceptLaborJob(jobId);
      await reloadLaborDashboard();
      setStatusText('Job accepted successfully.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to accept job.');
    }
  };

  const handleAdvanceStatus = async (job) => {
    const current = String(job?.status || '').toLowerCase();
    const nextStatus =
      current === 'accepted' ? 'In Progress' : current === 'in progress' ? 'Completed' : null;
    if (!nextStatus) return;

    try {
      setError('');
      setStatusText(`Updating status to ${nextStatus}...`);
      await updateLaborJobStatus(job.id, nextStatus);
      await reloadLaborDashboard();
      setStatusText(`Status updated to ${nextStatus}.`);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to update status.');
    }
  };

  const handlePostLaborJob = async () => {
    try {
      setError('');
      setStatusText('Posting labor job...');
      await createLaborJob(jobPostForm);
      await reloadPostedLaborJobs();
      setStatusText('Labor job posted successfully.');
      setJobPostForm((prev) => ({ ...prev, notes: '' }));
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to post labor job.');
    }
  };

  const overview = useMemo(
    () => laborDashboard?.overview || {
      available_jobs: 0,
      active_jobs: 0,
      completed_jobs: 0,
      total_earnings: 0,
      weekly_earnings: 0,
    },
    [laborDashboard]
  );

  const availableJobs = useMemo(() => laborDashboard?.available_jobs || [], [laborDashboard]);
  const myJobs = useMemo(() => laborDashboard?.my_jobs || [], [laborDashboard]);
  const calendar = useMemo(() => laborDashboard?.calendar || [], [laborDashboard]);
  const earnings = useMemo(() => laborDashboard?.earnings || [], [laborDashboard]);
  const jobHistory = useMemo(() => laborDashboard?.job_history || [], [laborDashboard]);
  const notifications = useMemo(() => laborDashboard?.notifications || [], [laborDashboard]);
  const weeklyAnalytics = useMemo(() => laborDashboard?.weekly_analytics || [], [laborDashboard]);
  const payoutSummary = useMemo(
    () => laborDashboard?.payout_summary || {
      total_paid: 0,
      completed_jobs: 0,
      average_per_job: 0,
      last_payment_date: '',
      records: [],
    },
    [laborDashboard]
  );

  const suggestedLocationJobs = useMemo(() => {
    if (!location.trim() || availableJobs.length) return [];
    return allAvailableJobs.slice(0, 4);
  }, [allAvailableJobs, availableJobs, location]);

  const locationSuggestions = useMemo(() => {
    const unique = [];
    allAvailableJobs.forEach((job) => {
      const loc = String(job?.location || '').trim();
      if (loc && !unique.includes(loc)) unique.push(loc);
    });
    return unique.slice(0, 6);
  }, [allAvailableJobs]);

  const workerIdentityKey = useMemo(
    () => String(user?.email || user?.id || user?.name || 'worker').trim().toLowerCase(),
    [user?.email, user?.id, user?.name]
  );

  const targetStorageKey = useMemo(() => `worker_daily_target_${workerIdentityKey}`, [workerIdentityKey]);
  const attendanceStorageKey = useMemo(() => `worker_attendance_${workerIdentityKey}`, [workerIdentityKey]);
  const reminderLogKey = useMemo(() => `worker_reminder_log_${workerIdentityKey}`, [workerIdentityKey]);

  useEffect(() => {
    if (role !== 'worker' || typeof window === 'undefined') return;

    const storedTarget = Number(window.localStorage.getItem(targetStorageKey) || 800);
    const normalizedTarget = Number.isFinite(storedTarget) && storedTarget > 0 ? storedTarget : 800;
    setDailyTarget(normalizedTarget);
    setDailyTargetInput(String(normalizedTarget));

    const rawAttendance = window.localStorage.getItem(attendanceStorageKey);
    if (!rawAttendance) {
      setAttendanceDates([]);
      return;
    }

    try {
      const parsed = JSON.parse(rawAttendance);
      if (Array.isArray(parsed)) {
        setAttendanceDates(parsed.filter((item) => typeof item === 'string'));
      } else {
        setAttendanceDates([]);
      }
    } catch (_err) {
      setAttendanceDates([]);
    }

    const rawReminderLog = window.localStorage.getItem(reminderLogKey);
    if (rawReminderLog) {
      try {
        const parsed = JSON.parse(rawReminderLog);
        if (parsed && typeof parsed === 'object') {
          setAutoReminderLog(parsed);
        }
      } catch (_err) {
        setAutoReminderLog({});
      }
    }
  }, [attendanceStorageKey, reminderLogKey, role, targetStorageKey]);

  useEffect(() => {
    if (role !== 'worker') return;
    let active = true;

    const loadSyncedReminderSettings = async () => {
      try {
        const response = await getLaborReminderSettings();
        if (!active) return;
        applyReminderSettings(response?.data || response);
      } catch (_err) {
        // Silent fallback to dashboard payload/local defaults
      }
    };

    loadSyncedReminderSettings();
    return () => {
      active = false;
    };
  }, [applyReminderSettings, role]);

  const todayEarnings = useMemo(() => {
    return myJobs
      .filter((job) => String(job?.status || '').toLowerCase() === 'completed')
      .filter((job) => String(job?.completed_date || job?.scheduled_date || '') === todayDate)
      .reduce((sum, job) => {
        const amount = Number(job?.payment_amount || Number(job?.wage_per_day || 0) * Number(job?.days || 1));
        return sum + (Number.isFinite(amount) ? amount : 0);
      }, 0);
  }, [myJobs, todayDate]);

  const targetProgressPct = useMemo(() => {
    if (!dailyTarget) return 0;
    const pct = Math.round((todayEarnings / dailyTarget) * 100);
    return Math.max(0, Math.min(100, pct));
  }, [dailyTarget, todayEarnings]);

  const isAttendanceMarkedToday = useMemo(() => attendanceDates.includes(todayDate), [attendanceDates, todayDate]);

  const attendanceStreak = useMemo(() => {
    const allDates = new Set(attendanceDates);
    let streak = 0;
    const pointer = new Date(todayDate);
    while (true) {
      const y = pointer.getFullYear();
      const m = String(pointer.getMonth() + 1).padStart(2, '0');
      const d = String(pointer.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      if (!allDates.has(key)) break;
      streak += 1;
      pointer.setDate(pointer.getDate() - 1);
    }
    return streak;
  }, [attendanceDates, todayDate]);

  const saveDailyTarget = () => {
    const parsed = Number(dailyTargetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Daily target valid number me daalo.');
      return;
    }
    const normalized = Math.round(parsed);
    setDailyTarget(normalized);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(targetStorageKey, String(normalized));
    }
    setStatusText('Daily earning target save ho gaya.');
    setError('');
  };

  const askNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setStatusText('Browser notifications is device par supported nahi hain.');
      return;
    }
    const permission = await window.Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === 'granted') {
      setStatusText('Shift reminder notifications enable ho gaye.');
    } else {
      setStatusText('Notification permission allow nahi hua.');
    }
  };

  const saveReminderTime = async () => {
    const raw = String(reminderTimeInput || '').trim();
    const valid = /^([01]\d|2[0-3]):([0-5]\d)$/.test(raw);
    if (!valid) {
      setError('Reminder time HH:MM format me daalo. Example: 07:00');
      return;
    }

    try {
      const res = await updateLaborReminderSettings({
        defaultTime: raw,
        autoEnabled: autoReminderEnabled,
        jobTimes: jobReminderTimes,
      });
      applyReminderSettings(res?.data || res);
      setStatusText(`Reminder time ${raw} par set ho gaya.`);
      setError('');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Reminder time save nahi ho paya.');
    }
  };

  const getJobReminderTime = useCallback((job) => {
    const key = String(job?.id || '');
    return jobReminderTimes[key] || reminderTimeInput || '07:00';
  }, [jobReminderTimes, reminderTimeInput]);

  const setJobReminderTime = async (jobId, value) => {
    const valid = /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(value || ''));
    if (!valid) {
      setError('Job reminder time HH:MM format me set karo.');
      return;
    }

    const key = String(jobId);
    const updated = { ...jobReminderTimes, [key]: value };

    try {
      const res = await updateLaborReminderSettings({
        defaultTime: reminderTimeInput,
        autoEnabled: autoReminderEnabled,
        jobTimes: updated,
      });
      applyReminderSettings(res?.data || res);
      setStatusText(`Job #${jobId} reminder time ${value} set ho gaya.`);
      setError('');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Job reminder time sync nahi hua.');
    }
  };

  const toggleAutoReminders = async () => {
    const next = !autoReminderEnabled;
    if (next && notificationPermission !== 'granted') {
      await askNotificationPermission();
      if (typeof window !== 'undefined' && window.Notification?.permission !== 'granted') {
        setAutoReminderEnabled(false);
        return;
      }
    }

    try {
      const res = await updateLaborReminderSettings({
        defaultTime: reminderTimeInput,
        autoEnabled: next,
        jobTimes: jobReminderTimes,
      });
      applyReminderSettings(res?.data || res);
      setStatusText(next ? 'Auto shift reminders ON ho gaye.' : 'Auto shift reminders OFF ho gaye.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Auto reminder setting update nahi ho paya.');
    }
  };

  const downloadTextAsFile = (content, fileName, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const handleExportPayoutCsv = async () => {
    try {
      setExportingCsv(true);
      const csvText = await getLaborPayoutSummary({ format: 'csv' });
      const content = String(csvText || '');
      downloadTextAsFile(content, `worker-payout-summary-${Date.now()}.csv`, 'text/csv;charset=utf-8');
      setStatusText('Payout CSV export download ho gaya.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'CSV export fail ho gaya.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportPayoutPdf = async () => {
    try {
      setExportingPdf(true);
      const summaryResponse = await getLaborPayoutSummary({ format: 'json' });
      const summary = summaryResponse?.data || summaryResponse || payoutSummary;
      const records = summary?.records || [];

      const container = document.createElement('div');
      container.style.padding = '16px';
      container.style.fontFamily = 'Arial, sans-serif';
      container.style.color = '#0f172a';

      const rowsHtml = records
        .slice(0, 30)
        .map(
          (row) => `<tr>
            <td style="border:1px solid #cbd5e1;padding:6px;">${row.job_id || ''}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;">${row.date || ''}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;">${row.work_type || ''}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;">Rs${row.amount || 0}</td>
          </tr>`
        )
        .join('');

      container.innerHTML = `
        <h2 style="margin:0 0 10px 0;">Worker Payout Summary</h2>
        <p style="margin:0 0 6px 0;">Total Paid: Rs${summary?.total_paid || 0}</p>
        <p style="margin:0 0 6px 0;">Completed Jobs: ${summary?.completed_jobs || 0}</p>
        <p style="margin:0 0 12px 0;">Average Per Job: Rs${summary?.average_per_job || 0}</p>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr>
              <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Job ID</th>
              <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Date</th>
              <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Work</th>
              <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Amount</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="4" style="padding:8px;">No payout records</td></tr>'}</tbody>
        </table>
      `;

      document.body.appendChild(container);
      try {
        const { default: html2pdf } = await import('html2pdf.js/dist/html2pdf.bundle.min.js');
        await html2pdf()
          .set({
            margin: [10, 10, 10, 10],
            filename: `worker-payout-summary-${Date.now()}.pdf`,
            image: { type: 'jpeg', quality: 0.95 },
            html2canvas: { scale: 2, useCORS: true, allowTaint: false },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          })
          .from(container)
          .save();
      } finally {
        document.body.removeChild(container);
      }
      setStatusText('Payout PDF export download ho gaya.');
    } catch (err) {
      setError(err?.response?.data?.detail || 'PDF export fail ho gaya.');
    } finally {
      setExportingPdf(false);
    }
  };

  const pushShiftReminder = (job) => {
    if (!job) {
      setStatusText('Abhi koi upcoming shift nahi mili.');
      return;
    }

    const reminderText = `${job.work_type} | ${job.location} | ${job.scheduled_date || 'TBD'}`;
    if (typeof window !== 'undefined' && 'Notification' in window && notificationPermission === 'granted') {
      const notif = new window.Notification('Shift Reminder', {
        body: reminderText,
      });
      notif.onclick = () => {
        window.focus();
      };
      setStatusText(`Reminder bhej diya: Job #${job.id}`);
      return;
    }

    setStatusText(`Reminder: Job #${job.id} - ${reminderText}`);
  };

  const markAttendanceToday = () => {
    if (isAttendanceMarkedToday) {
      setStatusText('Aaj ki hajri pehle se lagi hui hai.');
      return;
    }

    const updated = [...attendanceDates, todayDate].sort();
    setAttendanceDates(updated);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(attendanceStorageKey, JSON.stringify(updated));
    }
    setStatusText('Aaj ki hajri lag gayi. Shabash!');
  };

  const activeJobs = useMemo(
    () => myJobs.filter((job) => ['accepted', 'in progress'].includes(String(job.status || '').toLowerCase())),
    [myJobs]
  );

  const getCalendarShiftTime = useCallback((item) => {
    const matched = myJobs.find(
      (job) =>
        String(job?.scheduled_date || '') === String(item?.date || '') &&
        String(job?.work_type || '').toLowerCase() === String(item?.job || '').toLowerCase()
    );
    if (!matched) return reminderTimeInput || '07:00';
    return getJobReminderTime(matched);
  }, [getJobReminderTime, myJobs, reminderTimeInput]);

  const shiftReminders = useMemo(() => {
    return activeJobs
      .filter((job) => {
        const diff = dayDiffFromToday(job?.scheduled_date);
        return typeof diff === 'number' && diff >= 0 && diff <= 2;
      })
      .sort((a, b) => String(a?.scheduled_date || '').localeCompare(String(b?.scheduled_date || '')))
      .slice(0, 4);
  }, [activeJobs, dayDiffFromToday]);

  const workerAlertCount = notifications.length + shiftReminders.length;

  useEffect(() => {
    if (role !== 'worker' || typeof window === 'undefined' || !('Notification' in window)) return;
    setNotificationPermission(window.Notification.permission || 'default');
  }, [role]);

  useEffect(() => {
    if (role !== 'worker' || typeof window === 'undefined' || !autoReminderEnabled) return;
    if (!('Notification' in window) || notificationPermission !== 'granted') return;

    const tick = () => {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      shiftReminders.forEach((job) => {
        const diff = dayDiffFromToday(job?.scheduled_date);
        if (typeof diff !== 'number' || diff < 0 || diff > 2) return;

        const customTime = getJobReminderTime(job);
        const [hRaw, mRaw] = String(customTime || '07:00').split(':');
        const reminderMinutes = Number(hRaw) * 60 + Number(mRaw);
        if (!Number.isFinite(reminderMinutes) || currentMinutes < reminderMinutes) return;

        const logKey = `${todayDate}_${job.id}_${customTime}`;
        if (autoReminderLog[logKey]) return;

        const body = `${job.work_type} | ${job.location} | ${job.scheduled_date || 'TBD'}`;
        const notif = new window.Notification('Auto Shift Reminder', { body });
        notif.onclick = () => window.focus();

        const updatedLog = { ...autoReminderLog, [logKey]: true };
        setAutoReminderLog(updatedLog);
        window.localStorage.setItem(reminderLogKey, JSON.stringify(updatedLog));
      });
    };

    tick();
    const timer = window.setInterval(tick, 60 * 1000);
    return () => window.clearInterval(timer);
  }, [
    autoReminderEnabled,
    autoReminderLog,
    dayDiffFromToday,
    getJobReminderTime,
    jobReminderTimes,
    notificationPermission,
    reminderLogKey,
    reminderTimeInput,
    role,
    shiftReminders,
    todayDate,
  ]);

  const renderWorkerSection = () => {
    if (activeMenu === 'available-jobs') {
      return (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Kaam Ke Mauke (Available Jobs)</h2>
          <div className="space-y-3">
            {availableJobs.map((job) => (
              <article key={job.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="grid grid-cols-1 md:grid-cols-6 gap-2 text-sm">
                  <p><span className="font-semibold">Job ID:</span> #{job.id}</p>
                  <p><span className="font-semibold">Farmer:</span> {job.farmer_name}</p>
                  <p><span className="font-semibold">Work:</span> {job.work_type}</p>
                  <p><span className="font-semibold">Location:</span> {job.location}</p>
                  <p><span className="font-semibold">Wage:</span> Rs{job.wage_per_day}/day</p>
                  <p><span className="font-semibold">Date:</span> {job.scheduled_date || 'TBD'}</p>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-1 font-semibold">
                    Total Pay: Rs{getJobExpectedPay(job)}
                  </span>
                  <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-1 font-semibold">
                    {getDistanceLabel(job)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleAcceptJob(job.id)}
                    className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800"
                  >
                    Turant Apply
                  </button>
                  {normalizePhone(job.farmer_phone) && (
                    <a href={`tel:${normalizePhone(job.farmer_phone)}`}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                      Call Farmer
                    </a>
                  )}
                  {waLink(job.farmer_phone, `Namaste! Job #${job.id} (${job.work_type}) ke liye interested hoon.`) && (
                    <a href={waLink(job.farmer_phone, `Namaste! Job #${job.id} (${job.work_type}) ke liye interested hoon.`)}
                      target="_blank" rel="noreferrer"
                      className="rounded-lg border border-green-400 bg-green-50 px-4 py-2 text-sm font-semibold text-green-800">
                      WhatsApp Farmer
                    </a>
                  )}
                  <button type="button" onClick={() => openChat(job.id)}
                    className="rounded-lg border border-teal-400 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800">
                    Chat
                  </button>
                </div>
              </article>
            ))}
            {!availableJobs.length && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                <p className="text-sm font-semibold text-amber-900">Abhi is area me job nahi mili.</p>
                <p className="text-sm text-amber-800">Location change karke turant nearby jobs dekh sakte ho.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setLocation('')}
                    className="rounded-lg bg-amber-700 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    Filter Hatao (Sab Jobs)
                  </button>
                  {locationSuggestions.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocation(loc)}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900"
                    >
                      {loc}
                    </button>
                  ))}
                </div>

                {suggestedLocationJobs.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-amber-900">Suggested jobs:</p>
                    {suggestedLocationJobs.map((job) => (
                      <div key={job.id} className="rounded-lg border border-amber-200 bg-white p-2 text-xs flex items-center justify-between gap-2">
                        <p>#{job.id} | {job.work_type} | {job.location} | Rs{job.wage_per_day}/day</p>
                        <button
                          type="button"
                          onClick={() => setLocation(job.location || '')}
                          className="rounded bg-amber-700 text-white px-2 py-1 font-semibold"
                        >
                          Is Location Ko Chuno
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (activeMenu === 'my-jobs') {
      return (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Mere Jobs</h2>
          {myJobs.map((job) => (
            <article key={job.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-sm">
                <p><span className="font-semibold">Job ID:</span> #{job.id}</p>
                <p><span className="font-semibold">Farmer:</span> {job.farmer_name}</p>
                <p><span className="font-semibold">Work:</span> {job.work_type}</p>
                <p><span className="font-semibold">Status:</span> {job.status}</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-1 font-semibold">
                  Expected Payment: Rs{getJobExpectedPay(job)}
                </span>
                <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-1 font-semibold">
                  {getReminderLabel(job.scheduled_date)}
                </span>
                <span className="rounded-full bg-cyan-50 text-cyan-800 px-2.5 py-1 font-semibold">
                  Shift Time: {getJobReminderTime(job)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="time"
                  value={getJobReminderTime(job)}
                  onChange={(e) => setJobReminderTime(job.id, e.target.value)}
                  className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
                />
                <p className="text-xs text-slate-500">Is job ka exact shift reminder time</p>
              </div>
              {['Accepted', 'In Progress'].includes(job.status) && (
                <button
                  type="button"
                  onClick={() => handleAdvanceStatus(job)}
                  className="mt-3 rounded-lg bg-slate-800 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700"
                >
                  {job.status === 'Accepted' ? 'Start Work' : 'Mark Completed'}
                </button>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {normalizePhone(job.farmer_phone) && (
                  <a href={`tel:${normalizePhone(job.farmer_phone)}`}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                    Call Farmer
                  </a>
                )}
                {waLink(job.farmer_phone, `Namaste! Job #${job.id} (${job.work_type}) — update bhej raha hoon.`) && (
                  <a href={waLink(job.farmer_phone, `Namaste! Job #${job.id} (${job.work_type}) — update bhej raha hoon.`)}
                    target="_blank" rel="noreferrer"
                    className="rounded-lg border border-green-400 bg-green-50 px-4 py-2 text-sm font-semibold text-green-800">
                    WhatsApp Update
                  </a>
                )}
                <button type="button" onClick={() => openChat(job.id)}
                  className="rounded-lg border border-teal-400 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800">
                  Chat
                </button>
              </div>
            </article>
          ))}
          {!myJobs.length && <p className="text-sm text-slate-600">Abhi tak aapne koi job accept nahi kiya.</p>}
        </section>
      );
    }

    if (activeMenu === 'calendar') {
      return (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Kaam Calendar</h2>
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            {calendar.map((item, index) => (
              <div key={`${item.date}-${index}`} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
                <p>{item.weekday} - {item.job} ({getCalendarShiftTime(item)})</p>
                <p className="text-slate-600">{item.date || 'TBD'} | {item.location}</p>
              </div>
            ))}
            {!calendar.length && <p className="text-sm text-slate-600">Abhi koi scheduled kaam nahi hai.</p>}
          </div>
        </section>
      );
    }

    if (activeMenu === 'earnings') {
      return (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Kamai (Earnings)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-500">Total Kamai</p>
              <p className="text-2xl font-bold text-emerald-700">Rs{overview.total_earnings}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-500">Hafta Ki Kamai</p>
              <p className="text-2xl font-bold text-teal-700">Rs{overview.weekly_earnings}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900 mb-2">Payment History</h3>
            <div className="space-y-2 text-sm">
              {earnings.map((row) => (
                <div key={`${row.job_id}-${row.date}`} className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <p>{row.date_label || row.date} - {row.job}</p>
                  <p className="font-semibold text-emerald-700">Rs{row.amount}</p>
                </div>
              ))}
              {!earnings.length && <p className="text-slate-600">Abhi tak kamai record nahi hai.</p>}
            </div>
          </div>
        </section>
      );
    }

    if (activeMenu === 'job-history') {
      return (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Purane Jobs</h2>
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-sm">
            {jobHistory.map((job) => (
              <div key={job.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p>{job.work_type} | {job.farmer_name} | {job.completed_date || job.scheduled_date}</p>
                <p className="font-semibold text-emerald-700">Rs{job.payment_amount || job.wage_per_day}</p>
              </div>
            ))}
            {!jobHistory.length && <p className="text-slate-600">Abhi completed jobs ka history nahi hai.</p>}
          </div>
        </section>
      );
    }

    if (activeMenu === 'notifications') {
      return (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Soochna (Notifications)</h2>
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-sm">
            {notifications.map((item, index) => (
              <div key={`${item.type}-${index}`} className="rounded-lg border border-slate-200 p-3">
                <p className="font-semibold text-slate-900">{item.title}</p>
                <p className="text-slate-600 mt-1">{item.message}</p>
              </div>
            ))}
            {!notifications.length && <p className="text-slate-600">Abhi koi nayi soochna nahi hai.</p>}
          </div>
        </section>
      );
    }

    if (activeMenu === 'profile') {
      return (
        <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-sm">
          <h2 className="text-xl font-bold text-slate-900">Mera Profile</h2>
          <p><span className="font-semibold">Name:</span> {user?.name || 'Worker'}</p>
          <p><span className="font-semibold">Email:</span> {user?.email || '-'}</p>
          <p><span className="font-semibold">Role:</span> Worker</p>
        </section>
      );
    }

    if (activeMenu === 'settings') {
      return (
        <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-sm">
          <h2 className="text-xl font-bold text-slate-900">Settings</h2>
          <p>Current location filter ke hisab se jobs dikh rahe hain.</p>
          <p>Notifications tab me nayi job aur payment updates milenge.</p>
        </section>
      );
    }

    return (
      <section className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <article className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Khule Jobs</p>
            <p className="text-2xl font-bold text-slate-900">{overview.available_jobs}</p>
          </article>
          <article className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Chalu Jobs</p>
            <p className="text-2xl font-bold text-slate-900">{overview.active_jobs}</p>
          </article>
          <article className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Poore Jobs</p>
            <p className="text-2xl font-bold text-slate-900">{overview.completed_jobs}</p>
          </article>
          <article className="rounded-xl bg-white border border-slate-200 p-4">
            <p className="text-sm text-slate-500">Total Kamai</p>
            <p className="text-2xl font-bold text-emerald-700">Rs{overview.total_earnings}</p>
          </article>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <article className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <p className="text-sm text-slate-500">Aaj Ki Hajri</p>
            <p className="text-lg font-bold text-slate-900">{isAttendanceMarkedToday ? 'Marked' : 'Pending'}</p>
            <p className="text-xs text-slate-600">Streak: {attendanceStreak} din</p>
            <button
              type="button"
              onClick={markAttendanceToday}
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                isAttendanceMarkedToday ? 'bg-emerald-100 text-emerald-700' : 'bg-teal-700 text-white'
              }`}
            >
              {isAttendanceMarkedToday ? 'Hajri Lag Chuki' : 'Aaj Ki Hajri Lagao'}
            </button>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <p className="text-sm text-slate-500">Daily Kamai Target</p>
            <div className="flex items-center gap-2">
              <span className="text-slate-700 text-sm">Rs</span>
              <input
                type="number"
                min="1"
                value={dailyTargetInput}
                onChange={(e) => setDailyTargetInput(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={saveDailyTarget}
              className="rounded-lg bg-slate-800 text-white px-3 py-2 text-xs font-semibold"
            >
              Target Save Karo
            </button>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <p className="text-sm text-slate-500">Aaj Ki Progress</p>
            <p className="text-lg font-bold text-emerald-700">Rs{todayEarnings} / Rs{dailyTarget}</p>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${targetProgressPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-600">{targetProgressPct}% target complete</p>
          </article>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <article className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-semibold text-slate-900">Weekly Kamai Analytics</h3>
              <p className="text-xs text-slate-500">Last 7 din ka trend</p>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyAnalytics} margin={{ top: 4, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [`Rs${value}`, 'Kamai']} />
                  <Bar dataKey="earnings" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <h3 className="font-semibold text-slate-900">Payout Snapshot</h3>
            <p className="text-sm text-slate-600">Total Paid: <span className="font-semibold text-emerald-700">Rs{payoutSummary.total_paid}</span></p>
            <p className="text-sm text-slate-600">Completed Jobs: <span className="font-semibold">{payoutSummary.completed_jobs}</span></p>
            <p className="text-sm text-slate-600">Avg / Job: <span className="font-semibold">Rs{payoutSummary.average_per_job}</span></p>
            <p className="text-xs text-slate-500">Last Payment: {payoutSummary.last_payment_date || 'N/A'}</p>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleExportPayoutCsv}
                disabled={exportingCsv}
                className="rounded-lg bg-slate-800 text-white px-3 py-2 text-xs font-semibold disabled:opacity-60"
              >
                {exportingCsv ? 'CSV ban raha hai...' : 'Export CSV'}
              </button>
              <button
                type="button"
                onClick={handleExportPayoutPdf}
                disabled={exportingPdf}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60"
              >
                {exportingPdf ? 'PDF ban raha hai...' : 'Export PDF'}
              </button>
            </div>
          </article>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-900">Shift Reminder</h3>
            {notificationPermission !== 'granted' && (
              <button
                type="button"
                onClick={askNotificationPermission}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Enable Notifications
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
            <input
              type="time"
              value={reminderTimeInput}
              onChange={(e) => setReminderTimeInput(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={saveReminderTime}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              Time Save Karo
            </button>
            <button
              type="button"
              onClick={toggleAutoReminders}
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                autoReminderEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-800 text-white'
              }`}
            >
              {autoReminderEnabled ? 'Auto Reminder ON' : 'Auto Reminder OFF'}
            </button>
          </div>

          <div className="space-y-2">
            {shiftReminders.map((job) => (
              <div key={`reminder-${job.id}`} className="rounded-lg border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                <p>
                  #{job.id} | {job.work_type} | {job.location} | {getReminderLabel(job.scheduled_date)} | {getJobReminderTime(job)}
                </p>
                <button
                  type="button"
                  onClick={() => pushShiftReminder(job)}
                  className="rounded-lg bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold"
                >
                  Remind Me
                </button>
              </div>
            ))}
            {!shiftReminders.length && <p className="text-sm text-slate-600">Agle 2 din me koi active shift nahi hai.</p>}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900 mb-2">Aaj Ke Available Jobs</h3>
          <div className="space-y-2 text-sm">
            {availableJobs.slice(0, 4).map((job) => (
              <div key={job.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p>#{job.id} | {job.farmer_name} | {job.work_type} | {job.location} | Rs{getJobExpectedPay(job)}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAcceptJob(job.id)}
                    className="rounded-lg bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    1-Tap Apply
                  </button>
                  {normalizePhone(job.farmer_phone) && (
                    <a
                      href={`tel:${normalizePhone(job.farmer_phone)}`}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      Call
                    </a>
                  )}
                </div>
              </div>
            ))}
            {!availableJobs.length && (
              <div className="space-y-2">
                <p className="text-slate-600">Abhi nearby job nahi mili.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setLocation('')}
                    className="rounded-lg bg-teal-700 text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    Sab Jobs Dikhao
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMenu('available-jobs')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    Full Job List Kholiye
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold text-slate-900 mb-2">Mere Active Jobs</h3>
          <div className="space-y-2 text-sm">
            {activeJobs.map((job) => (
              <div key={job.id} className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p>#{job.id} | {job.farmer_name} | {job.work_type} | {job.status} | Rs{getJobExpectedPay(job)}</p>
                <button
                  type="button"
                  onClick={() => handleAdvanceStatus(job)}
                  className="rounded-lg bg-slate-800 text-white px-3 py-1.5 text-xs font-semibold"
                >
                  {job.status === 'Accepted' ? 'Start' : 'Complete'}
                </button>
              </div>
            ))}
            {!activeJobs.length && <p className="text-slate-600">Abhi aapke paas koi active job nahi hai.</p>}
          </div>
        </section>
      </section>
    );
  };

  if (role === 'worker') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        <section className="rounded-2xl bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-5 sm:p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Agricultural Labor Dashboard</h1>
              <p className="text-cyan-100 mt-1">Kaam dhoondo, job accept karo, aur apni kamai track karo.</p>
            </div>
            <div className="text-sm bg-white/15 rounded-xl px-3 py-2">
              <p>{user?.name || 'Worker'}</p>
              <p className="text-cyan-100">Notifications: {workerAlertCount}</p>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-3">
          <div className="flex flex-wrap gap-2 overflow-x-auto">
            {menuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveMenu(item.id)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap ${
                  activeMenu === item.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-xl border border-slate-200 p-3 h-fit">
            <nav className="space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full text-left rounded-lg px-3 py-2 text-sm font-semibold ${
                    activeMenu === item.id
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </aside>

          <main className="lg:col-span-9 space-y-4">
            <section className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Apna area likho (blank chhodo to sab jobs dikhenge)"
                className="border border-slate-300 rounded-lg px-3 py-2"
              />
              <button
                type="button"
                onClick={reloadLaborDashboard}
                className="rounded-lg bg-slate-800 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700"
              >
                Refresh Dashboard
              </button>
              {locationSuggestions.length > 0 && (
                <div className="md:col-span-2 flex flex-wrap gap-2">
                  <span className="text-xs text-slate-500 self-center">Quick locations:</span>
                  {locationSuggestions.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocation(loc)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {loading && <p className="text-sm text-slate-600">Loading dashboard...</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {statusText && <p className="text-sm text-emerald-700">{statusText}</p>}
            {lastSyncedAt && (
              <p className="text-xs text-slate-500">Last synced: {lastSyncedAt.toLocaleTimeString()}</p>
            )}

            {renderWorkerSection()}
          </main>
        </div>

        {chatJobId !== null && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 px-2 py-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl flex flex-col max-h-[80vh]">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
                <h3 className="font-bold text-slate-900">Job #{chatJobId} - Chat</h3>
                <button type="button" onClick={() => setChatJobId(null)}
                  className="text-slate-500 hover:text-slate-800 text-xl font-bold leading-none">&times;</button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                {chatLoading && <p className="text-sm text-slate-500">Loading...</p>}

                {chatEvents.length > 0 && (
                  <div className="space-y-1 mb-3">
                    {chatEvents.map((ev, i) => (
                      <div key={i} className="text-xs text-center text-slate-400">
                        <span className="inline-block bg-slate-100 rounded-full px-2 py-0.5">{ev.message}</span>
                      </div>
                    ))}
                  </div>
                )}

                {chatMessages.map((msg) => {
                  const isMe = msg.sender_email === (user?.email || '');
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-xl px-3 py-2 text-sm ${
                        isMe ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-900'
                      }`}>
                        {!isMe && <p className="text-xs font-semibold mb-0.5 text-slate-500">{msg.sender_name}</p>}
                        <p>{msg.text}</p>
                        <p className={`text-xs mt-0.5 ${isMe ? 'text-teal-200' : 'text-slate-400'}`}>{fmtTs(msg.timestamp)}</p>
                      </div>
                    </div>
                  );
                })}

                {!chatLoading && chatMessages.length === 0 && chatEvents.length === 0 && (
                  <p className="text-sm text-slate-500 text-center">Koi message nahi abhi tak. Shuru karein!</p>
                )}
              </div>

              <div className="border-t border-slate-200 px-3 py-3 flex gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                  placeholder="Type a message..."
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <button type="button" onClick={sendChat}
                  className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800">
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6 sm:p-8 shadow-2xl">
        <h1 className="text-3xl sm:text-4xl font-bold">Local Worker Finder</h1>
        <p className="mt-2 text-cyan-100">Kisan nearby farm workers ko location-based filter karke hire kar sakta hai.</p>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location e.g. Pune"
          className="border border-slate-300 rounded-lg px-3 py-2"
        />
        <select value={skill} onChange={(e) => setSkill(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-2">
          <option value="all">All Skills</option>
          <option value="harvesting">Harvesting</option>
          <option value="irrigation">Irrigation</option>
          <option value="crop care">Crop Care</option>
          <option value="land">Land Preparation</option>
        </select>
        <div className="text-sm text-slate-600 flex items-center">Results: {workers.length} workers</div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-xl font-bold text-slate-900">Post Labor Job (Farmer Workflow)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            value={jobPostForm.workType}
            onChange={(e) => setJobPostForm((prev) => ({ ...prev, workType: e.target.value }))}
            placeholder="Work Type"
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            value={jobPostForm.location}
            onChange={(e) => setJobPostForm((prev) => ({ ...prev, location: e.target.value }))}
            placeholder="Location"
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            type="number"
            value={jobPostForm.wagePerDay}
            onChange={(e) => setJobPostForm((prev) => ({ ...prev, wagePerDay: Number(e.target.value || 0) }))}
            placeholder="Wage per day"
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            type="date"
            value={jobPostForm.scheduledDate}
            onChange={(e) => setJobPostForm((prev) => ({ ...prev, scheduledDate: e.target.value }))}
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            type="number"
            value={jobPostForm.days}
            onChange={(e) => setJobPostForm((prev) => ({ ...prev, days: Number(e.target.value || 1) }))}
            placeholder="Days"
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            value={jobPostForm.notes}
            onChange={(e) => setJobPostForm((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Notes"
            className="border border-slate-300 rounded-lg px-3 py-2"
          />
        </div>
        <button
          type="button"
          onClick={handlePostLaborJob}
          className="rounded-lg bg-slate-800 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-700"
        >
          Post Job
        </button>
      </section>

      {loading && <p className="text-sm text-slate-600">Loading workers...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {statusText && <p className="text-sm text-emerald-700">{statusText}</p>}

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workers.map((worker) => (
          <article key={worker.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">{worker.name}</h3>
            <p className="text-sm text-slate-600 mt-1">{worker.skill} • {worker.location}</p>
            <p className="text-sm text-slate-700 mt-2">₹{worker.rate_per_day}/day • ⭐ {worker.rating}</p>
            <button
              type="button"
              onClick={() => handleBook(worker)}
              className="mt-4 rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800"
            >
              Book Worker
            </button>
          </article>
        ))}
      </section>

      {bookings.length > 0 && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-xl font-bold text-slate-900 mb-3">My Worker Requests</h2>
          <div className="space-y-2">
            {bookings.map((booking) => (
              <div key={booking.id} className="rounded-lg border border-slate-200 p-3 text-sm text-slate-700">
                {booking.worker_name} • {booking.skill} • {booking.location} • ₹{booking.rate_per_day}/day • {booking.status}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="text-xl font-bold text-slate-900 mb-3">My Posted Labor Jobs</h2>
        <div className="space-y-3">
          {postedLaborJobs.map((job) => (
            <article key={job.id} className="rounded-lg border border-slate-200 p-3 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                <p><span className="font-semibold">Job:</span> #{job.id}</p>
                <p><span className="font-semibold">Work:</span> {job.work_type}</p>
                <p><span className="font-semibold">Location:</span> {job.location}</p>
                <p><span className="font-semibold">Status:</span>
                  <span className={`ml-1 font-semibold ${
                    job.status === 'Completed' ? 'text-emerald-700' :
                    job.status === 'In Progress' ? 'text-teal-700' :
                    job.status === 'Accepted' ? 'text-blue-700' : 'text-slate-500'
                  }`}>{job.status}</span>
                </p>
                <p><span className="font-semibold">Worker:</span> {job.assigned_worker_name || 'Not assigned'}</p>
              </div>

              {/* Activity event log */}
              {(job.events || []).length > 0 && (
                <div className="mt-3 rounded-lg bg-slate-50 border border-slate-100 p-2 space-y-1">
                  {(job.events || []).map((ev, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                        ev.type === 'created' ? 'bg-slate-400' :
                        ev.type === 'accepted' ? 'bg-blue-500' :
                        ev.type === 'started' ? 'bg-teal-500' :
                        ev.type === 'completed' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`} />
                      <span>{ev.message}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {normalizePhone(job.assigned_worker_phone) && (
                  <a href={`tel:${normalizePhone(job.assigned_worker_phone)}`}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                    Call Worker
                  </a>
                )}
                {waLink(job.assigned_worker_phone, `Namaste! Job #${job.id} (${job.work_type}) regarding baat karni thi.`) && (
                  <a href={waLink(job.assigned_worker_phone, `Namaste! Job #${job.id} (${job.work_type}) regarding baat karni thi.`)}
                    target="_blank" rel="noreferrer"
                    className="rounded-lg border border-green-400 bg-green-50 px-4 py-2 text-sm font-semibold text-green-800">
                    WhatsApp Worker
                  </a>
                )}
                {job.assigned_worker_email && (
                  <button type="button" onClick={() => openChat(job.id)}
                    className="rounded-lg border border-teal-400 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800">
                    Chat
                  </button>
                )}
              </div>
            </article>
          ))}
          {!postedLaborJobs.length && (
            <p className="text-sm text-slate-600">Aapne abhi tak koi labor job post nahi ki hai.</p>
          )}
        </div>
      </section>

      {/* ── Chat Modal ── */}
      {chatJobId !== null && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 px-2 py-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">Job #{chatJobId} — Chat</h3>
              <button type="button" onClick={() => setChatJobId(null)}
                className="text-slate-500 hover:text-slate-800 text-xl font-bold leading-none">&times;</button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
              {chatLoading && <p className="text-sm text-slate-500">Loading...</p>}

              {/* Event timeline at top */}
              {chatEvents.length > 0 && (
                <div className="space-y-1 mb-3">
                  {chatEvents.map((ev, i) => (
                    <div key={i} className="text-xs text-center text-slate-400">
                      <span className="inline-block bg-slate-100 rounded-full px-2 py-0.5">{ev.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Messages */}
              {chatMessages.map((msg) => {
                const isMe = msg.sender_email === (user?.email || '');
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[75%] rounded-xl px-3 py-2 text-sm ${
                      isMe ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-900'
                    }`}>
                      {!isMe && <p className="text-xs font-semibold mb-0.5 text-slate-500">{msg.sender_name}</p>}
                      <p>{msg.text}</p>
                      <p className={`text-xs mt-0.5 ${isMe ? 'text-teal-200' : 'text-slate-400'}`}>{fmtTs(msg.timestamp)}</p>
                    </div>
                  </div>
                );
              })}

              {!chatLoading && chatMessages.length === 0 && chatEvents.length === 0 && (
                <p className="text-sm text-slate-500 text-center">Koi message nahi abhi tak. Shuru karein!</p>
              )}
            </div>

            <div className="border-t border-slate-200 px-3 py-3 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder="Type a message..."
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <button type="button" onClick={sendChat}
                className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-semibold hover:bg-teal-800">
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerHub;
