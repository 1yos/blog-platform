import { Link } from "wouter";
import { Heart, MessageCircle, Star, Clock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { BlogWithAuthor } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

interface BlogCardProps {
  blog: BlogWithAuthor;
  featured?: boolean;
}

export function BlogCard({ blog, featured = false }: BlogCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const estimateReadTime = (content: string) => {
    const wordsPerMinute = 200;
    const words = content.split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return `${minutes} min read`;
  };

  if (featured) {
    return (
      <Link href={`/blog/${blog.id}`} data-testid={`link-blog-featured-${blog.id}`}>
        <Card className="group overflow-hidden hover-elevate cursor-pointer">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
            {blog.featuredImage ? (
              <img
                src={blog.featuredImage}
                alt={blog.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
                <span className="text-4xl font-bold text-primary/20">
                  {blog.title[0]}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <div className="flex flex-wrap gap-2 mb-3">
                {blog.tags?.slice(0, 3).map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="bg-white/20 backdrop-blur text-white border-0"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
              <h2 className="text-2xl font-bold mb-2 line-clamp-2">
                {blog.title}
              </h2>
              <p className="text-white/80 line-clamp-2 mb-4">
                {blog.excerpt || blog.content.slice(0, 150)}
              </p>
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8 border-2 border-white/50">
                  <AvatarImage
                    src={blog.author?.profilePicture || undefined}
                    alt={blog.author?.name}
                  />
                  <AvatarFallback className="text-xs">
                    {blog.author?.name ? getInitials(blog.author.name) : "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{blog.author?.name}</span>
                  <span className="text-xs text-white/60">
                    {formatDistanceToNow(new Date(blog.createdAt), { addSuffix: true })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </Link>
    );
  }

  return (
    <Link href={`/blog/${blog.id}`} data-testid={`link-blog-${blog.id}`}>
      <Card className="group h-full hover-elevate cursor-pointer flex flex-col">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-t-md bg-muted">
          {blog.featuredImage ? (
            <img
              src={blog.featuredImage}
              alt={blog.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
              <span className="text-4xl font-bold text-primary/20">
                {blog.title[0]}
              </span>
            </div>
          )}
        </div>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap gap-2 mb-2">
            {blog.tags?.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
          <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-primary transition-colors">
            {blog.title}
          </h3>
        </CardHeader>
        <CardContent className="pb-3 flex-1">
          <p className="text-sm text-muted-foreground line-clamp-2">
            {blog.excerpt || blog.content.slice(0, 120)}
          </p>
        </CardContent>
        <CardFooter className="pt-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage
                src={blog.author?.profilePicture || undefined}
                alt={blog.author?.name}
              />
              <AvatarFallback className="text-xs">
                {blog.author?.name ? getInitials(blog.author.name) : "U"}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground">
              {blog.author?.name}
            </span>
          </div>
          <div className="flex items-center gap-3 text-muted-foreground">
            <div className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              <span className="text-xs">{blog._count?.likes ?? 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="text-xs">{blog._count?.comments ?? 0}</span>
            </div>
            {blog.averageRating && blog.averageRating > 0 && (
              <div className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                <span className="text-xs">{blog.averageRating.toFixed(1)}</span>
              </div>
            )}
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
