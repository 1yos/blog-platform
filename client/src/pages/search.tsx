import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, X, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { BlogCard } from "@/components/blog-card";
import { UserCard } from "@/components/user-card";
import { BlogCardSkeleton, UserCardSkeleton } from "@/components/loading-skeleton";
import type { BlogWithAuthor, UserWithStats } from "@shared/schema";

interface SearchResults {
  blogs: BlogWithAuthor[];
  users: UserWithStats[];
}

export default function SearchPage() {
  const searchParams = useSearch();
  const [, navigate] = useLocation();
  const queryParam = new URLSearchParams(searchParams).get("q") || "";
  const [query, setQuery] = useState(queryParam);
  const [activeTab, setActiveTab] = useState<"all" | "posts" | "users">("all");

  useEffect(() => {
    setQuery(queryParam);
  }, [queryParam]);

  const { data, isLoading } = useQuery<SearchResults>({
    queryKey: ["/api/search", queryParam],
    enabled: queryParam.length > 0,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const clearSearch = () => {
    setQuery("");
    navigate("/search");
  };

  const blogs = data?.blogs || [];
  const users = data?.users || [];
  const totalResults = blogs.length + users.length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-6">Search</h1>
          <form onSubmit={handleSearch}>
            <div className="relative">
              <SearchIcon className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for posts or users..."
                className="pl-12 pr-12 py-6 text-lg"
                data-testid="input-search-page"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  data-testid="button-clear-search"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </form>
        </div>

        {queryParam && (
          <div className="mb-6">
            <p className="text-muted-foreground">
              {isLoading ? (
                "Searching..."
              ) : (
                <>
                  Found <span className="font-medium text-foreground">{totalResults}</span>{" "}
                  results for{" "}
                  <span className="font-medium text-foreground">"{queryParam}"</span>
                </>
              )}
            </p>
          </div>
        )}

        {queryParam ? (
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as typeof activeTab)}
          >
            <TabsList className="mb-6">
              <TabsTrigger value="all" data-testid="tab-all">
                All
                {!isLoading && (
                  <Badge variant="secondary" className="ml-2">
                    {totalResults}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="posts" data-testid="tab-posts">
                Posts
                {!isLoading && (
                  <Badge variant="secondary" className="ml-2">
                    {blogs.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="users" data-testid="tab-users">
                Users
                {!isLoading && (
                  <Badge variant="secondary" className="ml-2">
                    {users.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              {isLoading ? (
                <div className="space-y-8">
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Posts</h3>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {[...Array(3)].map((_, i) => (
                        <BlogCardSkeleton key={i} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Users</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[...Array(2)].map((_, i) => (
                        <UserCardSkeleton key={i} />
                      ))}
                    </div>
                  </div>
                </div>
              ) : totalResults === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-2">
                    No results found for "{queryParam}"
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Try searching with different keywords
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {blogs.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Posts</h3>
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {blogs.slice(0, 6).map((blog) => (
                          <BlogCard key={blog.id} blog={blog} />
                        ))}
                      </div>
                      {blogs.length > 6 && (
                        <Button
                          variant="outline"
                          className="mt-4"
                          onClick={() => setActiveTab("posts")}
                          data-testid="button-view-all-posts"
                        >
                          View all {blogs.length} posts
                        </Button>
                      )}
                    </div>
                  )}

                  {users.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Users</h3>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {users.slice(0, 4).map((user) => (
                          <UserCard key={user.id} userProfile={user} />
                        ))}
                      </div>
                      {users.length > 4 && (
                        <Button
                          variant="outline"
                          className="mt-4"
                          onClick={() => setActiveTab("users")}
                          data-testid="button-view-all-users"
                        >
                          View all {users.length} users
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="posts">
              {isLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[...Array(6)].map((_, i) => (
                    <BlogCardSkeleton key={i} />
                  ))}
                </div>
              ) : blogs.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No posts found</p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {blogs.map((blog) => (
                    <BlogCard key={blog.id} blog={blog} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="users">
              {isLoading ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {[...Array(4)].map((_, i) => (
                    <UserCardSkeleton key={i} />
                  ))}
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No users found</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {users.map((user) => (
                    <UserCard key={user.id} userProfile={user} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center py-12">
            <SearchIcon className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <h2 className="text-lg font-medium mb-2">Search BlogSpace</h2>
            <p className="text-muted-foreground">
              Find posts by title, content, or tags. Discover users by name or username.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
