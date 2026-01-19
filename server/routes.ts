import type { Express } from "express";
import type { Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

import passport from "passport";

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Set up authentication first
  setupAuth(app);

  // === Auth ===
  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    res.json(req.user);
  });

  // === Users ===
  app.get(api.users.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    // Only admin can list users, or maybe manager? For now simple role check
    // if (req.user.role !== 'admin') return res.status(403).send();
    
    const users = await storage.getAllUsers();
    res.json(users);
  });

  app.post(api.users.create.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user!.role !== 'admin') return res.status(401).send();
    
    try {
      const { sendEmail, ...userData } = api.users.create.input.parse(req.body);
      
      const existingUser = await storage.getUserByUsername(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      // Generate random password if not provided (though schema requires it, typically admin provides initial)
      // For this flow, we assume admin provides it or we generate it. 
      // The schema currently expects 'password'.
      
      const hashedPassword = await hashPassword(userData.password);
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      if (sendEmail) {
        // Mock email sending
        console.log(`[EMAIL MOCK] To: ${userData.email}, Subject: Welcome! Credentials: ${userData.email} / ${userData.password}`);
        await storage.createAuditLog({
          userId: req.user!.id,
          action: "EMAIL_SENT",
          details: `Sent welcome email to ${userData.email}`
        });
      }

      await storage.createAuditLog({
        userId: req.user!.id,
        action: "USER_CREATED",
        details: `Created user ${userData.email} (${userData.role})`
      });

      res.status(201).json(user);
    } catch (e) {
      if (e instanceof z.ZodError) {
        return res.status(400).json(e.errors);
      }
      throw e;
    }
  });

  app.patch(api.users.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const id = parseInt(req.params.id);
    
    // Only admin or self can update
    if (req.user!.role !== 'admin' && req.user!.id !== id) {
      return res.status(403).send();
    }

    try {
      const updates = api.users.update.input.parse(req.body);
      
      if (updates.password) {
        updates.password = await hashPassword(updates.password);
      }

      const user = await storage.updateUser(id, updates);
      
      await storage.createAuditLog({
        userId: req.user!.id,
        action: "USER_UPDATED",
        details: `Updated user ${id}`
      });

      res.json(user);
    } catch (e) {
      res.status(400).json(e);
    }
  });

  // === Availability ===
  app.get(api.availability.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const userId = parseInt(req.params.userId);
    
    // Admin, manager, or self
    if (req.user!.role !== 'admin' && req.user!.id !== userId) return res.status(403).send();

    const avail = await storage.getAvailability(userId);
    res.json(avail);
  });

  app.post(api.availability.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    const userId = parseInt(req.params.userId);
    
    if (req.user!.role !== 'admin' && req.user!.id !== userId) return res.status(403).send();

    const data = api.availability.update.input.parse(req.body);
    const avail = await storage.setAvailability(userId, data);
    res.json(avail);
  });

  // === Shifts ===
  app.get(api.shifts.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).send();
    
    // Admins see all, users see theirs
    const filters: any = {};
    if (req.user!.role !== 'admin') {
      filters.userId = req.user!.id;
    } else if (req.query.userId) {
      filters.userId = parseInt(req.query.userId as string);
    }

    if (req.query.start) filters.start = new Date(req.query.start as string);
    if (req.query.end) filters.end = new Date(req.query.end as string);

    const shifts = await storage.getShifts(filters);
    res.json(shifts);
  });

  app.post(api.shifts.create.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user!.role !== 'admin') return res.status(403).send();

    const data = api.shifts.create.input.parse(req.body);
    const shift = await storage.createShift(data);
    res.status(201).json(shift);
  });

  app.patch(api.shifts.update.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user!.role !== 'admin') return res.status(403).send();
    const id = parseInt(req.params.id);
    const data = api.shifts.update.input.parse(req.body);
    const shift = await storage.updateShift(id, data);
    res.json(shift);
  });

  app.delete(api.shifts.delete.path, async (req, res) => {
    if (!req.isAuthenticated() || req.user!.role !== 'admin') return res.status(403).send();
    const id = parseInt(req.params.id);
    await storage.deleteShift(id);
    res.status(204).send();
  });

  // Seed default admin
  // Only runs if no users exist
  const existingUsers = await storage.getAllUsers();
  if (existingUsers.length === 0) {
    const adminPassword = await hashPassword("admin@entreprise");
    await storage.createUser({
      email: "admin@entreprise.com",
      password: adminPassword,
      role: "admin",
      name: "System Admin",
      isActive: true,
      title: "Administrator",
      hourlyRate: "0",
      managerId: null
    });
    console.log("Seeded default admin account");
  }

  return httpServer;
}
