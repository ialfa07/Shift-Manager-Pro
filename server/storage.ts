import { 
  users, availability, shifts, auditLogs,
  type User, type InsertUser, type Availability, type InsertAvailability, 
  type Shift, type InsertShift, type AuditLog, type InsertAuditLog 
} from "@shared/schema";
import { db, pool } from "./db";
import { eq, and, gte, lte } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  sessionStore: session.Store;
  
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  getAllUsers(): Promise<User[]>;

  // Availability
  getAvailability(userId: number): Promise<Availability[]>;
  setAvailability(userId: number, availabilities: Omit<InsertAvailability, "userId">[]): Promise<Availability[]>;

  // Shifts
  getShifts(filters?: { userId?: number, start?: Date, end?: Date }): Promise<Shift[]>;
  createShift(shift: InsertShift): Promise<Shift>;
  updateShift(id: number, shift: Partial<InsertShift>): Promise<Shift>;
  deleteShift(id: number): Promise<void>;

  // Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(): Promise<AuditLog[]>;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, updateUser: Partial<InsertUser>): Promise<User> {
    const [user] = await db.update(users).set(updateUser).where(eq(users.id, id)).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getAvailability(userId: number): Promise<Availability[]> {
    return await db.select().from(availability).where(eq(availability.userId, userId));
  }

  async setAvailability(userId: number, availabilities: Omit<InsertAvailability, "userId">[]): Promise<Availability[]> {
    // Transactional replace
    return await db.transaction(async (tx) => {
      await tx.delete(availability).where(eq(availability.userId, userId));
      
      if (availabilities.length === 0) return [];

      const toInsert = availabilities.map(a => ({ ...a, userId }));
      return await tx.insert(availability).values(toInsert).returning();
    });
  }

  async getShifts(filters?: { userId?: number, start?: Date, end?: Date }): Promise<Shift[]> {
    let query = db.select().from(shifts).$dynamic();
    
    const conditions = [];
    if (filters?.userId) conditions.push(eq(shifts.userId, filters.userId));
    if (filters?.start) conditions.push(gte(shifts.endTime, filters.start));
    if (filters?.end) conditions.push(lte(shifts.startTime, filters.end));

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    return await query;
  }

  async createShift(insertShift: InsertShift): Promise<Shift> {
    const [shift] = await db.insert(shifts).values(insertShift).returning();
    return shift;
  }

  async updateShift(id: number, updateShift: Partial<InsertShift>): Promise<Shift> {
    const [shift] = await db.update(shifts).set(updateShift).where(eq(shifts.id, id)).returning();
    return shift;
  }

  async deleteShift(id: number): Promise<void> {
    await db.delete(shifts).where(eq(shifts.id, id));
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [entry] = await db.insert(auditLogs).values(log).returning();
    return entry;
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    return await db.select().from(auditLogs);
  }
}

export const storage = new DatabaseStorage();
