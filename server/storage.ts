import {
  users,
  blogs,
  blogRatings,
  comments,
  likes,
  follows,
  type User,
  type InsertUser,
  type Blog,
  type InsertBlog,
  type UpdateBlog,
  type Comment,
  type InsertComment,
  type BlogRating,
  type InsertRating,
  type Like,
  type Follow,
  type BlogWithAuthor,
  type CommentWithUser,
  type UserWithStats,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, ilike, desc, sql, count } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  getUserWithStats(username: string, currentUserId?: string): Promise<UserWithStats | undefined>;
  searchUsers(query: string, currentUserId?: string): Promise<UserWithStats[]>;

  // Blogs
  getAllBlogs(currentUserId?: string): Promise<BlogWithAuthor[]>;
  getBlogById(id: string, currentUserId?: string): Promise<BlogWithAuthor | undefined>;
  getBlogsByUserId(userId: string, currentUserId?: string): Promise<BlogWithAuthor[]>;
  createBlog(userId: string, data: InsertBlog): Promise<Blog>;
  updateBlog(id: string, userId: string, data: UpdateBlog): Promise<Blog | undefined>;
  deleteBlog(id: string, userId: string): Promise<boolean>;
  searchBlogs(query: string, currentUserId?: string): Promise<BlogWithAuthor[]>;

  // Comments
  getCommentsByBlogId(blogId: string): Promise<CommentWithUser[]>;
  createComment(userId: string, data: InsertComment): Promise<Comment>;
  updateComment(id: string, userId: string, content: string): Promise<Comment | undefined>;
  deleteComment(id: string, userId: string): Promise<boolean>;

  // Ratings
  rateBlog(userId: string, blogId: string, ratingValue: number): Promise<BlogRating>;
  getUserRating(userId: string, blogId: string): Promise<BlogRating | undefined>;

  // Likes
  likeBlog(userId: string, blogId: string): Promise<Like>;
  unlikeBlog(userId: string, blogId: string): Promise<boolean>;
  hasUserLiked(userId: string, blogId: string): Promise<boolean>;

  // Follows
  followUser(followerId: string, followingId: string): Promise<Follow>;
  unfollowUser(followerId: string, followingId: string): Promise<boolean>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>;
  getFollowers(userId: string, currentUserId?: string): Promise<UserWithStats[]>;
  getFollowing(userId: string, currentUserId?: string): Promise<UserWithStats[]>;

  // Tags
  getTrendingTags(): Promise<{ tag: string; count: number }[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async getUserWithStats(username: string, currentUserId?: string): Promise<UserWithStats | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    if (!user) return undefined;

    const [followersCount] = await db
      .select({ count: count() })
      .from(follows)
      .where(eq(follows.followingId, user.id));

    const [followingCount] = await db
      .select({ count: count() })
      .from(follows)
      .where(eq(follows.followerId, user.id));

    const [blogsCount] = await db
      .select({ count: count() })
      .from(blogs)
      .where(eq(blogs.userId, user.id));

    let isFollowing = false;
    if (currentUserId) {
      isFollowing = await this.isFollowing(currentUserId, user.id);
    }

    return {
      ...user,
      _count: {
        followers: followersCount?.count || 0,
        following: followingCount?.count || 0,
        blogs: blogsCount?.count || 0,
      },
      isFollowing,
    };
  }

  async searchUsers(query: string, currentUserId?: string): Promise<UserWithStats[]> {
    const searchPattern = `%${query}%`;
    const foundUsers = await db
      .select()
      .from(users)
      .where(
        or(
          ilike(users.username, searchPattern),
          ilike(users.name, searchPattern)
        )
      )
      .limit(20);

    const results: UserWithStats[] = [];
    for (const user of foundUsers) {
      const [followersCount] = await db
        .select({ count: count() })
        .from(follows)
        .where(eq(follows.followingId, user.id));

      const [blogsCount] = await db
        .select({ count: count() })
        .from(blogs)
        .where(eq(blogs.userId, user.id));

      let isFollowing = false;
      if (currentUserId) {
        isFollowing = await this.isFollowing(currentUserId, user.id);
      }

      results.push({
        ...user,
        _count: {
          followers: followersCount?.count || 0,
          following: 0,
          blogs: blogsCount?.count || 0,
        },
        isFollowing,
      });
    }

    return results;
  }

  // Blogs
  async getAllBlogs(currentUserId?: string): Promise<BlogWithAuthor[]> {
    const allBlogs = await db
      .select()
      .from(blogs)
      .where(eq(blogs.published, true))
      .orderBy(desc(blogs.createdAt));

    return this.enrichBlogs(allBlogs, currentUserId);
  }

  async getBlogById(id: string, currentUserId?: string): Promise<BlogWithAuthor | undefined> {
    const [blog] = await db.select().from(blogs).where(eq(blogs.id, id));
    if (!blog) return undefined;

    const [enriched] = await this.enrichBlogs([blog], currentUserId);
    return enriched;
  }

  async getBlogsByUserId(userId: string, currentUserId?: string): Promise<BlogWithAuthor[]> {
    const userBlogs = await db
      .select()
      .from(blogs)
      .where(eq(blogs.userId, userId))
      .orderBy(desc(blogs.createdAt));

    return this.enrichBlogs(userBlogs, currentUserId);
  }

  private async enrichBlogs(blogList: Blog[], currentUserId?: string): Promise<BlogWithAuthor[]> {
    const results: BlogWithAuthor[] = [];

    for (const blog of blogList) {
      const [author] = await db.select().from(users).where(eq(users.id, blog.userId));
      
      const [likesCount] = await db
        .select({ count: count() })
        .from(likes)
        .where(eq(likes.blogId, blog.id));

      const [commentsCount] = await db
        .select({ count: count() })
        .from(comments)
        .where(eq(comments.blogId, blog.id));

      const ratings = await db
        .select({ ratingValue: blogRatings.ratingValue })
        .from(blogRatings)
        .where(eq(blogRatings.blogId, blog.id));

      const averageRating = ratings.length > 0
        ? ratings.reduce((sum, r) => sum + r.ratingValue, 0) / ratings.length
        : 0;

      let userHasLiked = false;
      let userRating: number | undefined;

      if (currentUserId) {
        userHasLiked = await this.hasUserLiked(currentUserId, blog.id);
        const rating = await this.getUserRating(currentUserId, blog.id);
        userRating = rating?.ratingValue;
      }

      results.push({
        ...blog,
        author: author!,
        _count: {
          likes: likesCount?.count || 0,
          comments: commentsCount?.count || 0,
        },
        averageRating,
        userHasLiked,
        userRating,
      });
    }

    return results;
  }

  async createBlog(userId: string, data: InsertBlog): Promise<Blog> {
    const [blog] = await db
      .insert(blogs)
      .values({ ...data, userId })
      .returning();
    return blog;
  }

  async updateBlog(id: string, userId: string, data: UpdateBlog): Promise<Blog | undefined> {
    const [blog] = await db
      .update(blogs)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(blogs.id, id), eq(blogs.userId, userId)))
      .returning();
    return blog || undefined;
  }

  async deleteBlog(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(blogs)
      .where(and(eq(blogs.id, id), eq(blogs.userId, userId)))
      .returning();
    return result.length > 0;
  }

  async searchBlogs(query: string, currentUserId?: string): Promise<BlogWithAuthor[]> {
    const searchPattern = `%${query}%`;
    const foundBlogs = await db
      .select()
      .from(blogs)
      .where(
        and(
          eq(blogs.published, true),
          or(
            ilike(blogs.title, searchPattern),
            ilike(blogs.content, searchPattern)
          )
        )
      )
      .orderBy(desc(blogs.createdAt))
      .limit(50);

    return this.enrichBlogs(foundBlogs, currentUserId);
  }

  // Comments
  async getCommentsByBlogId(blogId: string): Promise<CommentWithUser[]> {
    const allComments = await db
      .select()
      .from(comments)
      .where(eq(comments.blogId, blogId))
      .orderBy(desc(comments.createdAt));

    const results: CommentWithUser[] = [];
    const commentMap = new Map<string, CommentWithUser>();

    for (const comment of allComments) {
      const [user] = await db.select().from(users).where(eq(users.id, comment.userId));
      const enrichedComment: CommentWithUser = {
        ...comment,
        user: user!,
        replies: [],
      };
      commentMap.set(comment.id, enrichedComment);
    }

    for (const comment of commentMap.values()) {
      if (comment.parentId) {
        const parent = commentMap.get(comment.parentId);
        if (parent) {
          parent.replies = parent.replies || [];
          parent.replies.push(comment);
        }
      } else {
        results.push(comment);
      }
    }

    return results;
  }

  async createComment(userId: string, data: InsertComment): Promise<Comment> {
    const [comment] = await db
      .insert(comments)
      .values({ ...data, userId })
      .returning();
    return comment;
  }

  async updateComment(id: string, userId: string, content: string): Promise<Comment | undefined> {
    const [comment] = await db
      .update(comments)
      .set({ content, updatedAt: new Date() })
      .where(and(eq(comments.id, id), eq(comments.userId, userId)))
      .returning();
    return comment || undefined;
  }

  async deleteComment(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(comments)
      .where(and(eq(comments.id, id), eq(comments.userId, userId)))
      .returning();
    return result.length > 0;
  }

  // Ratings
  async rateBlog(userId: string, blogId: string, ratingValue: number): Promise<BlogRating> {
    const existing = await this.getUserRating(userId, blogId);
    
    if (existing) {
      const [updated] = await db
        .update(blogRatings)
        .set({ ratingValue })
        .where(and(eq(blogRatings.userId, userId), eq(blogRatings.blogId, blogId)))
        .returning();
      return updated;
    }

    const [rating] = await db
      .insert(blogRatings)
      .values({ userId, blogId, ratingValue })
      .returning();
    return rating;
  }

  async getUserRating(userId: string, blogId: string): Promise<BlogRating | undefined> {
    const [rating] = await db
      .select()
      .from(blogRatings)
      .where(and(eq(blogRatings.userId, userId), eq(blogRatings.blogId, blogId)));
    return rating || undefined;
  }

  // Likes
  async likeBlog(userId: string, blogId: string): Promise<Like> {
    const existing = await this.hasUserLiked(userId, blogId);
    if (existing) {
      const [like] = await db
        .select()
        .from(likes)
        .where(and(eq(likes.userId, userId), eq(likes.blogId, blogId)));
      return like;
    }

    const [like] = await db
      .insert(likes)
      .values({ userId, blogId })
      .returning();
    return like;
  }

  async unlikeBlog(userId: string, blogId: string): Promise<boolean> {
    const result = await db
      .delete(likes)
      .where(and(eq(likes.userId, userId), eq(likes.blogId, blogId)))
      .returning();
    return result.length > 0;
  }

  async hasUserLiked(userId: string, blogId: string): Promise<boolean> {
    const [like] = await db
      .select()
      .from(likes)
      .where(and(eq(likes.userId, userId), eq(likes.blogId, blogId)));
    return !!like;
  }

  // Follows
  async followUser(followerId: string, followingId: string): Promise<Follow> {
    const existing = await this.isFollowing(followerId, followingId);
    if (existing) {
      const [follow] = await db
        .select()
        .from(follows)
        .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
      return follow;
    }

    const [follow] = await db
      .insert(follows)
      .values({ followerId, followingId })
      .returning();
    return follow;
  }

  async unfollowUser(followerId: string, followingId: string): Promise<boolean> {
    const result = await db
      .delete(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
      .returning();
    return result.length > 0;
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const [follow] = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
    return !!follow;
  }

  async getFollowers(userId: string, currentUserId?: string): Promise<UserWithStats[]> {
    const followerRelations = await db
      .select()
      .from(follows)
      .where(eq(follows.followingId, userId));

    const results: UserWithStats[] = [];
    for (const rel of followerRelations) {
      const [user] = await db.select().from(users).where(eq(users.id, rel.followerId));
      if (user) {
        const [followersCount] = await db
          .select({ count: count() })
          .from(follows)
          .where(eq(follows.followingId, user.id));

        const [blogsCount] = await db
          .select({ count: count() })
          .from(blogs)
          .where(eq(blogs.userId, user.id));

        let isFollowing = false;
        if (currentUserId) {
          isFollowing = await this.isFollowing(currentUserId, user.id);
        }

        results.push({
          ...user,
          _count: {
            followers: followersCount?.count || 0,
            following: 0,
            blogs: blogsCount?.count || 0,
          },
          isFollowing,
        });
      }
    }
    return results;
  }

  async getFollowing(userId: string, currentUserId?: string): Promise<UserWithStats[]> {
    const followingRelations = await db
      .select()
      .from(follows)
      .where(eq(follows.followerId, userId));

    const results: UserWithStats[] = [];
    for (const rel of followingRelations) {
      const [user] = await db.select().from(users).where(eq(users.id, rel.followingId));
      if (user) {
        const [followersCount] = await db
          .select({ count: count() })
          .from(follows)
          .where(eq(follows.followingId, user.id));

        const [blogsCount] = await db
          .select({ count: count() })
          .from(blogs)
          .where(eq(blogs.userId, user.id));

        let isFollowing = false;
        if (currentUserId) {
          isFollowing = await this.isFollowing(currentUserId, user.id);
        }

        results.push({
          ...user,
          _count: {
            followers: followersCount?.count || 0,
            following: 0,
            blogs: blogsCount?.count || 0,
          },
          isFollowing,
        });
      }
    }
    return results;
  }

  // Tags
  async getTrendingTags(): Promise<{ tag: string; count: number }[]> {
    const allBlogs = await db
      .select({ tags: blogs.tags })
      .from(blogs)
      .where(eq(blogs.published, true));

    const tagCounts = new Map<string, number>();
    for (const blog of allBlogs) {
      if (blog.tags) {
        for (const tag of blog.tags) {
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        }
      }
    }

    return Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }
}

export const storage = new DatabaseStorage();
