import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getUsersCollection } from '../db/mongo.js';
import { User, UserResponse, AuthTokens, toUserResponse } from './user.model.js';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'test') {
      return 'test-secret-for-testing-only';
    }
    throw new Error('JWT_SECRET environment variable is required but not set');
  }
  return secret;
}

const JWT_EXPIRES_IN = '7d';
const BCRYPT_COST = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(user: User): AuthTokens {
  const payload = { userId: user._id?.toString() ?? '', email: user.email };
  const accessToken = jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
  return { accessToken, expiresIn: 7 * 24 * 60 * 60 }; // 7 days in seconds
}

export function verifyToken(token: string): { userId: string; email: string } | null {
  try {
    return jwt.verify(token, getJwtSecret()) as { userId: string; email: string };
  } catch {
    return null;
  }
}

function usersCollection() {
  return getUsersCollection();
}

export async function registerUser(
  email: string,
  password: string
): Promise<{ user: UserResponse; tokens: AuthTokens }> {
  const normalizedEmail = email.toLowerCase().trim();
  const users = usersCollection();

  const existing = await users.findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error('Email already registered');
  }

  const passwordHash = await hashPassword(password);
  const now = new Date();

  const user: User = {
    email: normalizedEmail,
    passwordHash,
    createdAt: now,
    updatedAt: now,
  };

  const result = await users.insertOne(user);
  user._id = result.insertedId;

  const tokens = generateToken(user);
  return { user: toUserResponse(user), tokens };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ user: UserResponse; tokens: AuthTokens }> {
  const normalizedEmail = email.toLowerCase().trim();
  const users = getUsersCollection();

  const user = await users.findOne({ email: normalizedEmail });
  if (!user) {
    throw new Error('Invalid credentials');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new Error('Invalid credentials');
  }

  const tokens = generateToken(user);
  return { user: toUserResponse(user), tokens };
}

export async function getUserById(userId: string): Promise<UserResponse | null> {
  const users = getUsersCollection();
  const { ObjectId } = await import('mongodb');
  const user = await users.findOne({ _id: new ObjectId(userId) });
  return user ? toUserResponse(user) : null;
}
