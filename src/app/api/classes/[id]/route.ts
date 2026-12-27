import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import Class from '@/models/Class';
import Timetable from '@/models/Timetable';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const { id } = await params;
  const body = await req.json();

  const update: Record<string, unknown> = {};
  if (typeof body.name === 'string' && body.name.trim()) update.name = body.name.trim();
  if (typeof body.department === 'string' && body.department.trim()) update.department = body.department.trim();
  if (body.semester !== undefined) update.semester = Number(body.semester);
  if (Array.isArray(body.teachers)) update.teachers = body.teachers;

  const updated = await Class.findByIdAndUpdate(id, update, { new: true });
  if (!updated) return NextResponse.json({ error: 'Class not found' }, { status: 404 });

  return NextResponse.json({ class: updated });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const { id } = await params;

  await Class.findByIdAndDelete(id);
  await Timetable.deleteMany({ classId: id });

  return NextResponse.json({ success: true });
}
