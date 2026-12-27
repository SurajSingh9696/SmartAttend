import { connectDB } from '@/lib/db';
import Timetable from '@/models/Timetable';
import { getSystemSettings } from '@/models/SystemSettings';

export async function syncAttendanceWindows() {
  try {
    await connectDB();
    const settings = await getSystemSettings();
    const now = new Date();
    const dayOfWeek = now.getDay();

    const allSlots = await Timetable.find({ dayOfWeek, isActive: true });

    for (const slot of allSlots) {
      const [sh, sm] = slot.startTime.split(':').map(Number);
      const [eh, em] = slot.endTime.split(':').map(Number);

      if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) continue;

      const windowOpen = new Date(now);
      windowOpen.setHours(sh, sm - settings.windowBefore, 0, 0);

      const windowClose = new Date(now);
      windowClose.setHours(sh, sm + settings.windowAfter, 0, 0);

      const classEnd = new Date(now);
      classEnd.setHours(eh, em, 0, 0);

      const hasManualOverride =
        slot.attendanceWindowOpen &&
        slot.attendanceWindowCloseAt &&
        new Date(slot.attendanceWindowCloseAt) > windowClose &&
        now <= new Date(slot.attendanceWindowCloseAt);

      if (hasManualOverride) continue;

      const shouldBeOpen = now >= windowOpen && now <= windowClose && now <= classEnd;

      if (shouldBeOpen && !slot.attendanceWindowOpen) {
        await Timetable.findByIdAndUpdate(slot._id, {
          attendanceWindowOpen: true,
          attendanceWindowOpenAt: windowOpen,
          attendanceWindowCloseAt: windowClose,
        });
      } else if (!shouldBeOpen && slot.attendanceWindowOpen) {
        await Timetable.findByIdAndUpdate(slot._id, {
          attendanceWindowOpen: false,
        });
      }
    }
  } catch (err) {
    console.error('[sync] attendance window sync error:', err);
  }
}
