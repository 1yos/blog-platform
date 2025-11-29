import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { formatDistanceToNow, format } from "date-fns";
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  Pencil,
  Trash2,
  Clock,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { RatingStars } from "@/components/rating-stars";
import { CommentSection } from "@/components/comment-section";
import { BlogPostSkeleton } from "@/components/loading-skeleton";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { BlogWithAuthor } from "@shared/schema";

export default function BlogPost() {
  const [, params] = useRoute("/blog/:id");
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const blogId = params?.id;

  const { data: blog, isLoading } = useQuery<BlogWithAuthor>({
    queryKey: ["/api/blogs", blogId],
    enabled: !!blogId,
  });

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (blog?.userHasLiked) {
        await apiRequest("DELETE", `/api/blogs/${blogId}/like`);
      } else {
        await apiRequest("POST", `/api/blogs/${blogId}/like`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blogs", blogId] });
      queryClient.invalidateQueries({ queryKey: ["/api/blogs"] });
    },
  });

  const rateMutation = useMutation({
    mutationFn: async (ratingValue: number) => {
      const res = await apiRequest("POST", `/api/blogs/${blogId}/rate`, {
        ratingValue,
        blogId,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blogs", blogId] });
      toast({ title: "Rating submitted!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/blogs/${blogId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blogs"] });
      toast({ title: "Post deleted!" });
      navigate("/");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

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

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: blog?.title,
          text: blog?.excerpt || blog?.content.slice(0, 150),
          url: window.location.href,
        });
      } catch (error) {
        // User cancelled sharing
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied to clipboard!" });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background py-8 px-4">
        <BlogPostSkeleton />
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2">Post not found</h2>
          <p className="text-muted-foreground mb-4">
            The post you're looking for doesn't exist or has been removed.
          </p>
          <Link href="/">
            <Button data-testid="button-back-home">Go back home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isAuthor = user?.id === blog.userId;

  return (
    <div className="min-h-screen bg-background">
      <article className="max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          size="sm"
          className="mb-6"
          onClick={() => navigate("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to feed
        </Button>

        <header className="mb-8">
          <div className="flex flex-wrap gap-2 mb-4">
            {blog.tags?.map((tag) => (
              <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`}>
                <Badge variant="secondary" className="cursor-pointer">
                  {tag}
                </Badge>
              </Link>
            ))}
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mb-6 leading-tight">
            {blog.title}
          </h1>

          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Link href={`/profile/${blog.author?.username}`}>
                <Avatar className="h-12 w-12 cursor-pointer">
                  <AvatarImage
                    src={blog.author?.profilePicture || undefined}
                    alt={blog.author?.name}
                  />
                  <AvatarFallback>
                    {blog.author?.name ? getInitials(blog.author.name) : "U"}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <div>
                <Link href={`/profile/${blog.author?.username}`}>
                  <h3 className="font-medium hover:text-primary cursor-pointer">
                    {blog.author?.name}
                  </h3>
                </Link>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{format(new Date(blog.createdAt), "MMM d, yyyy")}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {estimateReadTime(blog.content)}
                  </span>
                </div>
              </div>
            </div>

            {isAuthor && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" data-testid="button-blog-menu">
                    <MoreHorizontal className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => navigate(`/edit/${blogId}`)}
                    data-testid="menu-edit-blog"
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit post
                  </DropdownMenuItem>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem
                        onSelect={(e) => e.preventDefault()}
                        className="text-destructive focus:text-destructive"
                        data-testid="menu-delete-blog"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete post
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete post?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete
                          your post and all its comments.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate()}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          data-testid="button-confirm-delete"
                        >
                          {deleteMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {blog.featuredImage && (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg mb-8 bg-muted">
            <img
              src={blog.featuredImage}
              alt={blog.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="prose prose-lg dark:prose-invert max-w-none mb-8">
          {blog.content.split("\n").map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="flex items-center justify-between py-6 border-y mb-8 flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant={blog.userHasLiked ? "default" : "outline"}
              size="sm"
              onClick={() => isAuthenticated && likeMutation.mutate()}
              disabled={!isAuthenticated || likeMutation.isPending}
              data-testid="button-like"
            >
              <Heart
                className={`mr-2 h-4 w-4 ${
                  blog.userHasLiked ? "fill-current" : ""
                }`}
              />
              {blog._count?.likes ?? 0}
            </Button>
            <Button variant="outline" size="sm" data-testid="button-comments">
              <MessageCircle className="mr-2 h-4 w-4" />
              {blog._count?.comments ?? 0}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              data-testid="button-share"
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
          </div>

          {isAuthenticated && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Rate this post:</span>
              <RatingStars
                rating={blog.userRating || 0}
                onRate={(rating) => rateMutation.mutate(rating)}
                size="md"
              />
              {blog.averageRating && blog.averageRating > 0 && (
                <span className="text-sm text-muted-foreground">
                  Avg: {blog.averageRating.toFixed(1)}
                </span>
              )}
            </div>
          )}
        </div>

        <Card className="mb-8">
          <CardContent className="flex items-start gap-4 p-6">
            <Link href={`/profile/${blog.author?.username}`}>
              <Avatar className="h-16 w-16 cursor-pointer">
                <AvatarImage
                  src={blog.author?.profilePicture || undefined}
                  alt={blog.author?.name}
                />
                <AvatarFallback className="text-lg">
                  {blog.author?.name ? getInitials(blog.author.name) : "U"}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex-1">
              <Link href={`/profile/${blog.author?.username}`}>
                <h3 className="font-semibold text-lg hover:text-primary cursor-pointer">
                  {blog.author?.name}
                </h3>
              </Link>
              <p className="text-sm text-muted-foreground mb-2">
                @{blog.author?.username}
              </p>
              {blog.author?.bio && (
                <p className="text-sm text-muted-foreground">{blog.author.bio}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <CommentSection blogId={blogId!} />
      </article>
    </div>
  );
}
