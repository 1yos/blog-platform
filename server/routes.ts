import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import {
  registerUserSchema,
  loginUserSchema,
  insertBlogSchema,
  updateBlogSchema,
  insertCommentSchema,
  updateCommentSchema,
  insertRatingSchema,
  updateUserSchema,
  type User,
} from "@shared/schema";
import { z } from "zod";

const JWT_SECRET = process.env.SESSION_SECRET || "blog-platform-secret-key";
const COOKIE_NAME = "auth_token";

interface JWTPayload {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string };
    }
  }
}

function generateToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: "7d" });
}

function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

function stripPassword<T extends { password?: string }>(user: T): Omit<T, "password"> {
  const { password, ...rest } = user;
  return rest;
}

function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
  });
}

function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies?.[COOKIE_NAME] || 
                req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid token" });
  }

  req.user = { id: payload.userId, email: payload.email };
  next();
};

const optionalAuthMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies?.[COOKIE_NAME] || 
                req.headers.authorization?.replace("Bearer ", "");

  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.user = { id: payload.userId, email: payload.email };
    }
  }
  next();
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Cookie parser middleware
  app.use(cookieParser());

  // Auth Routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerUserSchema.parse(req.body);

      const existingEmail = await storage.getUserByEmail(data.email);
      if (existingEmail) {
        return res.status(400).json({ error: "Email already in use" });
      }

      const existingUsername = await storage.getUserByUsername(data.username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await storage.createUser({
        ...data,
        password: hashedPassword,
      });

      const token = generateToken(user.id, user.email);
      setAuthCookie(res, token);

      res.status(201).json({ user: stripPassword(user), token });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Register error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginUserSchema.parse(req.body);

      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const isValidPassword = await bcrypt.compare(data.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = generateToken(user.id, user.email);
      setAuthCookie(res, token);

      res.json({ user: stripPassword(user), token });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    clearAuthCookie(res);
    res.json({ success: true });
  });

  app.get("/api/auth/me", optionalAuthMiddleware, async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.user.id);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    res.json(stripPassword(user));
  });

  app.patch("/api/auth/profile", authMiddleware, async (req, res) => {
    try {
      const data = updateUserSchema.parse(req.body);
      const user = await storage.updateUser(req.user!.id, data);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(stripPassword(user));
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Update failed" });
    }
  });

  // User Routes
  app.get("/api/users/:username", optionalAuthMiddleware, async (req, res) => {
    const { username } = req.params;
    const user = await storage.getUserWithStats(username, req.user?.id);
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(stripPassword(user));
  });

  app.get("/api/users/:username/blogs", optionalAuthMiddleware, async (req, res) => {
    const { username } = req.params;
    const user = await storage.getUserByUsername(username);
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const blogs = await storage.getBlogsByUserId(user.id, req.user?.id);
    res.json(blogs);
  });

  app.get("/api/users/:username/followers", optionalAuthMiddleware, async (req, res) => {
    const { username } = req.params;
    const user = await storage.getUserByUsername(username);
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const followers = await storage.getFollowers(user.id, req.user?.id);
    res.json(followers.map(stripPassword));
  });

  app.get("/api/users/:username/following", optionalAuthMiddleware, async (req, res) => {
    const { username } = req.params;
    const user = await storage.getUserByUsername(username);
    
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const following = await storage.getFollowing(user.id, req.user?.id);
    res.json(following.map(stripPassword));
  });

  app.post("/api/users/:id/follow", authMiddleware, async (req, res) => {
    const { id } = req.params;
    
    if (id === req.user!.id) {
      return res.status(400).json({ error: "Cannot follow yourself" });
    }

    const targetUser = await storage.getUser(id);
    if (!targetUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const follow = await storage.followUser(req.user!.id, id);
    res.json(follow);
  });

  app.delete("/api/users/:id/follow", authMiddleware, async (req, res) => {
    const { id } = req.params;
    await storage.unfollowUser(req.user!.id, id);
    res.json({ success: true });
  });

  // Blog Routes
  app.get("/api/blogs", optionalAuthMiddleware, async (req, res) => {
    const blogs = await storage.getAllBlogs(req.user?.id);
    res.json(blogs);
  });

  app.get("/api/blogs/:id", optionalAuthMiddleware, async (req, res) => {
    const { id } = req.params;
    const blog = await storage.getBlogById(id, req.user?.id);
    
    if (!blog) {
      return res.status(404).json({ error: "Blog not found" });
    }

    res.json(blog);
  });

  app.post("/api/blogs", authMiddleware, async (req, res) => {
    try {
      const data = insertBlogSchema.parse(req.body);
      const blog = await storage.createBlog(req.user!.id, data);
      res.status(201).json(blog);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create blog error:", error);
      res.status(500).json({ error: "Failed to create blog" });
    }
  });

  app.patch("/api/blogs/:id", authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Check ownership first
      const existingBlog = await storage.getBlogById(id);
      if (!existingBlog) {
        return res.status(404).json({ error: "Blog not found" });
      }
      if (existingBlog.userId !== req.user!.id) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      const data = updateBlogSchema.parse(req.body);
      const blog = await storage.updateBlog(id, req.user!.id, data);
      
      if (!blog) {
        return res.status(404).json({ error: "Blog not found" });
      }

      res.json(blog);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Update blog error:", error);
      res.status(500).json({ error: "Failed to update blog" });
    }
  });

  app.delete("/api/blogs/:id", authMiddleware, async (req, res) => {
    const { id } = req.params;
    
    // Check ownership first
    const existingBlog = await storage.getBlogById(id);
    if (!existingBlog) {
      return res.status(404).json({ error: "Blog not found" });
    }
    if (existingBlog.userId !== req.user!.id) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    const deleted = await storage.deleteBlog(id, req.user!.id);
    
    if (!deleted) {
      return res.status(404).json({ error: "Blog not found" });
    }

    res.json({ success: true });
  });

  // Comments
  app.get("/api/blogs/:blogId/comments", async (req, res) => {
    const { blogId } = req.params;
    const comments = await storage.getCommentsByBlogId(blogId);
    res.json(comments.map(c => ({
      ...c,
      user: stripPassword(c.user),
      replies: c.replies?.map(r => ({
        ...r,
        user: stripPassword(r.user),
      })),
    })));
  });

  app.post("/api/blogs/:blogId/comments", authMiddleware, async (req, res) => {
    try {
      const { blogId } = req.params;
      const { content, parentId } = req.body;
      
      if (!content || typeof content !== 'string' || content.trim() === '') {
        return res.status(400).json({ error: "Content is required" });
      }

      const data = insertCommentSchema.parse({ blogId, content, parentId });
      
      const comment = await storage.createComment(req.user!.id, data);
      res.status(201).json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create comment error:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  app.patch("/api/comments/:id", authMiddleware, async (req, res) => {
    try {
      const { id } = req.params;
      const data = updateCommentSchema.parse(req.body);
      
      const comment = await storage.updateComment(id, req.user!.id, data.content);
      if (!comment) {
        return res.status(404).json({ error: "Comment not found or unauthorized" });
      }

      res.json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Failed to update comment" });
    }
  });

  app.delete("/api/comments/:id", authMiddleware, async (req, res) => {
    const { id } = req.params;
    const deleted = await storage.deleteComment(id, req.user!.id);
    
    if (!deleted) {
      return res.status(404).json({ error: "Comment not found or unauthorized" });
    }

    res.json({ success: true });
  });

  // Likes
  app.post("/api/blogs/:blogId/like", authMiddleware, async (req, res) => {
    const { blogId } = req.params;
    
    const blog = await storage.getBlogById(blogId);
    if (!blog) {
      return res.status(404).json({ error: "Blog not found" });
    }

    const like = await storage.likeBlog(req.user!.id, blogId);
    res.json(like);
  });

  app.delete("/api/blogs/:blogId/like", authMiddleware, async (req, res) => {
    const { blogId } = req.params;
    await storage.unlikeBlog(req.user!.id, blogId);
    res.json({ success: true });
  });

  // Ratings
  app.post("/api/blogs/:blogId/rate", authMiddleware, async (req, res) => {
    try {
      const { blogId } = req.params;
      const { ratingValue } = req.body;
      
      if (typeof ratingValue !== 'number' || ratingValue < 1 || ratingValue > 5) {
        return res.status(400).json({ error: "Rating must be between 1 and 5" });
      }

      const blog = await storage.getBlogById(blogId);
      if (!blog) {
        return res.status(404).json({ error: "Blog not found" });
      }

      const rating = await storage.rateBlog(req.user!.id, blogId, ratingValue);
      res.json(rating);
    } catch (error) {
      console.error("Rate blog error:", error);
      res.status(500).json({ error: "Failed to rate blog" });
    }
  });

  // Search
  app.get("/api/search/:query", optionalAuthMiddleware, async (req, res) => {
    const { query } = req.params;
    
    if (!query || query.trim() === '') {
      return res.json({ blogs: [], users: [] });
    }

    const [blogs, users] = await Promise.all([
      storage.searchBlogs(query, req.user?.id),
      storage.searchUsers(query, req.user?.id),
    ]);

    res.json({
      blogs,
      users: users.map(stripPassword),
    });
  });

  // Trending Tags
  app.get("/api/tags/trending", async (req, res) => {
    const tags = await storage.getTrendingTags();
    res.json(tags);
  });

  return httpServer;
}
