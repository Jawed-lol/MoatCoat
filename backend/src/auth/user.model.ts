import { ObjectId } from 'mongodb';

export interface User {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserResponse {
  id: string;
  email: string;
  createdAt: Date;
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number; // seconds
}

export function toUserResponse(user: User): UserResponse {
  return {
    id: user._id?.toString() ?? '',
    email: user.email,
    createdAt: user.createdAt,
  };
}
