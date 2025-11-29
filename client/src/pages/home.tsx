import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Clock, Users } from "lucide-react";
import { BlogCard } from "@/components/blog-card";
import { BlogCardSkeleton, FeaturedBlogSkeleton } from "@/components/loading-skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BlogWithAuthor } from "@shared/schema";
import { Link } from "wouter";

export default function Home() {
  const { data: blogs = [], isLoading } = useQuery<BlogWithAuthor[]>({
    queryKey: ["/api/blogs"],
  });

  const { data: trendingTags = [] } = useQuery<{ tag: string; count: number }[]>({
    queryKey: ["/api/tags/trending"],
  });

  const featuredBlogs = blogs.slice(0, 3);
  const recentBlogs = blogs.slice(3);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <>
            <section className="mb-12">
              <div className="grid gap-6 lg:grid-cols-2">
                <FeaturedBlogSkeleton />
                <div className="grid gap-6">
                  <FeaturedBlogSkeleton />
                  <FeaturedBlogSkeleton />
                </div>
              </div>
            </section>
            <section>
              <div className="flex items-center gap-2 mb-6">
                <Clock className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold">Latest Articles</h2>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <BlogCardSkeleton key={i} />
                ))}
              </div>
            </section>
          </>
        ) : blogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="rounded-full bg-muted p-6 mb-6">
              <TrendingUp className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">No posts yet</h2>
            <p className="text-muted-foreground text-center max-w-md mb-6">
              Be the first to share your thoughts with the world. Start writing
              your first blog post today!
            </p>
            <Link href="/write">
              <Badge
                className="px-6 py-2 text-base cursor-pointer"
                data-testid="button-write-first-post"
              >
                Write your first post
              </Badge>
            </Link>
          </div>
        ) : (
          <div className="flex gap-8">
            <div className="flex-1 min-w-0">
              {featuredBlogs.length > 0 && (
                <section className="mb-12">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Featured</h2>
                  </div>
                  <div className="grid gap-6 lg:grid-cols-2">
                    {featuredBlogs[0] && (
                      <BlogCard blog={featuredBlogs[0]} featured />
                    )}
                    <div className="grid gap-6">
                      {featuredBlogs.slice(1, 3).map((blog) => (
                        <BlogCard key={blog.id} blog={blog} featured />
                      ))}
                    </div>
                  </div>
                </section>
              )}

              <section>
                <div className="flex items-center gap-2 mb-6">
                  <Clock className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Latest Articles</h2>
                </div>
                {recentBlogs.length > 0 ? (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {recentBlogs.map((blog) => (
                      <BlogCard key={blog.id} blog={blog} />
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    More articles coming soon...
                  </p>
                )}
              </section>
            </div>

            <aside className="hidden xl:block w-80 flex-shrink-0">
              <div className="sticky top-24 space-y-6">
                {trendingTags.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Trending Tags
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {trendingTags.map(({ tag, count }) => (
                          <Link
                            key={tag}
                            href={`/search?q=${encodeURIComponent(tag)}`}
                          >
                            <Badge
                              variant="secondary"
                              className="cursor-pointer"
                              data-testid={`tag-${tag}`}
                            >
                              #{tag}
                              <span className="ml-1 text-xs text-muted-foreground">
                                ({count})
                              </span>
                            </Badge>
                          </Link>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Join BlogSpace
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    <p>
                      Share your ideas, connect with writers, and discover
                      inspiring content from our community.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
