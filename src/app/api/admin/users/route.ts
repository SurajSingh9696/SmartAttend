import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import Student from '@/models/Student';
import Teacher from '@/models/Teacher';
import Class from '@/models/Class';
import bcrypt from 'bcryptjs';

export async function GET() {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await connectDB();

  const [users, students, teachers, classes] = await Promise.all([
    User.find({ role: { $in: ['student', 'teacher'] } }).select('-password').sort({ createdAt: -1 }).lean(),
    Student.find({}).lean(),
    Teacher.find({}).lean(),
    Class.find({}).select('name').lean(),
  ]);

  interface UserDoc { _id: { toString(): string }; name: string; email: string; role: string; isActive: boolean; createdAt: Date }
  interface StuDoc { userId: { toString(): string }; rollNo?: string; department?: string; semester?: number; classId?: { toString(): string }; trustScore?: number }
  interface TchDoc { _id: { toString(): string }; userId: { toString(): string }; employeeId?: string; department?: string; subjects?: string[] }
  interface ClsDoc { _id: { toString(): string }; name: string }

  const classMap: Record<string, string> = {};
  (classes as unknown as ClsDoc[]).forEach((c) => { classMap[c._id.toString()] = c.name; });

  const studentByUser: Record<string, StuDoc> = {};
  (students as unknown as StuDoc[]).forEach((s) => { studentByUser[s.userId.toString()] = s; });

  const teacherByUser: Record<string, TchDoc> = {};
  (teachers as unknown as TchDoc[]).forEach((t) => { teacherByUser[t.userId.toString()] = t; });

  const userList = users as unknown as UserDoc[];
  const enrichedUsers = userList.map((u) => {
    const uid = u._id.toString();
    const stu = studentByUser[uid];
    const tch = teacherByUser[uid];
    return {
      _id: uid,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt,
      rollNo: stu?.rollNo,
      department: stu?.department || tch?.department,
      semester: stu?.semester,
      classId: stu?.classId?.toString(),
      className: stu?.classId ? classMap[stu.classId.toString()] : undefined,
      trustScore: stu?.trustScore,
      teacherId: tch?._id?.toString(),
      employeeId: tch?.employeeId,
      subjects: tch?.subjects || [],
    };
  });

  const teacherOptions = (teachers as unknown as TchDoc[])
    .map((t) => {
      const u = userList.find((usr) => usr._id.toString() === t.userId.toString());
      return u
        ? {
            teacherId: t._id.toString(),
            userId: u._id.toString(),
            name: u.name,
            email: u.email,
            employeeId: t.employeeId,
            department: t.department,
          }
        : null;
    })
    .filter(Boolean);

  return NextResponse.json({ users: enrichedUsers, teachers: teacherOptions });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  await connectDB();
  const body = await req.json();
  const { name, email, password, role, rollNo, department, semester, classId, employeeId, subjects } = body;

  if (!name || !email || !role || !['student', 'teacher'].includes(role)) {
    return NextResponse.json({ error: 'Name, email, and valid role are required' }, { status: 400 });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) return NextResponse.json({ error: 'Email already exists' }, { status: 409 });

  if (role === 'student') {
    if (!rollNo || !classId || !department) {
      return NextResponse.json({ error: 'Roll number, class, and department are required for students' }, { status: 400 });
    }
    const dupRoll = await Student.findOne({ rollNo: rollNo.trim() });
    if (dupRoll) return NextResponse.json({ error: 'Roll number already exists' }, { status: 409 });
  }

  const hashed = await bcrypt.hash(password || 'demo123', 10);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashed,
    role,
    isActive: true,
  });

  if (role === 'student') {
    const stu = await Student.create({
      userId: user._id,
      rollNo: rollNo.trim(),
      classId,
      department: department.trim(),
      semester: Number(semester) || 1,
      trustScore: 100,
    });
    await Class.findByIdAndUpdate(classId, {
      $addToSet: { students: stu._id },
    });
    const cls = await Class.findById(classId);
    if (cls) {
      cls.totalStudents = cls.students.length;
      await cls.save();
    }
  } else if (role === 'teacher') {
    const subjectList = Array.isArray(subjects)
      ? subjects
      : typeof subjects === 'string'
      ? subjects.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];
    await Teacher.create({
      userId: user._id,
      employeeId: employeeId?.trim() || undefined,
      department: department?.trim() || 'General',
      subjects: subjectList,
      classIds: [],
      assignedClasses: [],
    });
  }

  return NextResponse.json({ success: true, userId: user._id }, { status: 201 });
}
