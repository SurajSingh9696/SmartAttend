import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import Student from '@/models/Student';
import Teacher from '@/models/Teacher';
import Class from '@/models/Class';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const { id } = await params;
  const body = await req.json();

  const user = await User.findById(id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  if (typeof body.isActive === 'boolean') {
    user.isActive = body.isActive;
  }
  if (typeof body.name === 'string' && body.name.trim()) {
    user.name = body.name.trim();
  }
  await user.save();

  return NextResponse.json({ success: true, user: { _id: user._id, isActive: user.isActive, name: user.name } });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await connectDB();
  const { id } = await params;

  const user = await User.findById(id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  await User.findByIdAndDelete(id);

  if (user.role === 'student') {
    const stu = await Student.findOneAndDelete({ userId: id });
    if (stu?.classId) {
      const cls = await Class.findByIdAndUpdate(
        stu.classId,
        { $pull: { students: stu._id } },
        { new: true }
      );
      if (cls) {
        cls.totalStudents = cls.students.length;
        await cls.save();
      }
    }
  } else if (user.role === 'teacher') {
    const tch = await Teacher.findOneAndDelete({ userId: id });
    if (tch) {
      await Class.updateMany({ teachers: tch._id }, { $pull: { teachers: tch._id } });
    }
  }

  return NextResponse.json({ success: true });
}
