import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import Student from '@/models/Student';
import Teacher from '@/models/Teacher';
import Class from '@/models/Class';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  await connectDB();

  const body = await req.json();
  const { rows } = body as {
    rows: Array<{
      name: string;
      email: string;
      role: string;
      department?: string;
      rollNo?: string;
      classId?: string;
      className?: string;
      employeeId?: string;
      semester?: string;
      subjects?: string;
    }>;
  };

  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json({ error: 'No rows provided' }, { status: 400 });
  }

  const allClasses = (await Class.find({}).lean()) as Array<{ _id: mongoose.Types.ObjectId; name: string }>;
  const classNameMap: Record<string, string> = {};
  allClasses.forEach(c => { classNameMap[c.name.toLowerCase()] = c._id.toString(); });

  const results = { created: 0, skipped: 0, errors: [] as string[] };
  const touchedClassIds = new Set<string>();

  for (const row of rows) {
    try {
      const email = row.email?.trim().toLowerCase();
      if (!email || !row.name) {
        results.errors.push(`Row missing name or email`);
        continue;
      }

      const existing = await User.findOne({ email });
      if (existing) { results.skipped++; continue; }

      let resolvedClassId = row.classId?.trim();
      if (row.role === 'student') {
        if (resolvedClassId && !mongoose.Types.ObjectId.isValid(resolvedClassId)) {
          resolvedClassId = classNameMap[resolvedClassId.toLowerCase()];
        } else if (!resolvedClassId && row.className) {
          resolvedClassId = classNameMap[row.className.trim().toLowerCase()];
        }
        if (!resolvedClassId) {
          results.errors.push(`${email}: Class "${row.classId || row.className || ''}" not found`);
          continue;
        }
      }

      const hash = await bcrypt.hash('demo123', 10);
      const user = await User.create({
        name: row.name.trim(),
        email,
        password: hash,
        role: row.role,
        isActive: true,
      });

      if (row.role === 'student') {
        const stu = await Student.create({
          userId: user._id,
          rollNo: row.rollNo?.trim(),
          department: row.department?.trim() || 'General',
          classId: resolvedClassId,
          semester: Number(row.semester) || 1,
          trustScore: 100,
        });
        await Class.findByIdAndUpdate(resolvedClassId, {
          $addToSet: { students: stu._id },
        });
        touchedClassIds.add(resolvedClassId!);
      } else if (row.role === 'teacher') {
        const subjects = row.subjects
          ? row.subjects.split(/[;|,]/).map(s => s.trim()).filter(Boolean)
          : [];
        await Teacher.create({
          userId: user._id,
          employeeId: row.employeeId?.trim() || undefined,
          department: row.department?.trim() || 'General',
          subjects,
        });
      }
      results.created++;
    } catch (e) {
      results.errors.push(`${row.email}: ${(e as Error).message}`);
    }
  }

  // Recompute totalStudents for modified classes
  for (const cid of touchedClassIds) {
    const cls = await Class.findById(cid);
    if (cls) {
      cls.totalStudents = cls.students.length;
      await cls.save();
    }
  }

  return NextResponse.json({ success: true, ...results });
}
