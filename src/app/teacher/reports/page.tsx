import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import TeacherReportsView from '@/components/teacher/TeacherReportsView';

export default async function TeacherReports() {
  const session = await auth();
  if (!session) redirect('/login');
  if (session.user.role !== 'teacher') redirect('/');

  return (
    <div className="layout-with-sidebar">
      <Sidebar role="teacher" userName={session.user.name || 'Teacher'} />
      <TeacherReportsView />
    </div>
  );
}
