import { syncAttendanceWindows } from '@/lib/attendance-sync';

let started = false;
let intervalId: ReturnType<typeof setInterval> | null = null;

export { syncAttendanceWindows };

export function startCronJobs() {
  if (started) return;
  started = true;

  void syncAttendanceWindows();

  intervalId = setInterval(() => {
    void syncAttendanceWindows();
  }, 60 * 1000);

  if (typeof intervalId.unref === 'function') {
    intervalId.unref();
  }

  console.log('[cron] Attendance window scheduler started');
}
