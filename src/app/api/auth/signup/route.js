import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { createSession } from '@/lib/auth';

export async function POST(request) {
  try {
    const { name, email, password, phone, ward, age } = await request.json();

    // Basic validation
    if (!name || !email || !password || !phone || !ward || !age) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    if (!phone.startsWith('+91') || phone.length !== 13) {
      return NextResponse.json({ error: 'Phone must be in +91XXXXXXXXXX format' }, { status: 400 });
    }

    // Check if email exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    // Hash password and create user
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        phone,
        ward,
        age: parseInt(age),
        role: 'citizen',
      },
    });

    await createSession(user.id);

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    }, { status: 201 });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
