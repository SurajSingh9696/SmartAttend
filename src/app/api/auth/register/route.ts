import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      email,
      password,
      collegeCode,
      collegePhone,
      collegeArea,
      collegePrograms,
    } = body;

    if (!name || !email || !password || !collegeCode || !collegePhone || !collegeArea || !Array.isArray(collegePrograms)) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    await connectDB();

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'admin', // Force role to admin for public registration
      collegeProfile: {
        code: String(collegeCode).trim(),
        contactEmail: normalizedEmail,
        contactPhone: String(collegePhone).trim(),
        area: String(collegeArea).trim(),
        programs: collegePrograms,
      },
      isActive: true,
    });

    return NextResponse.json({ message: 'College registered successfully' }, { status: 201 });
  } catch (error: unknown) {
    console.error('Registration Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
