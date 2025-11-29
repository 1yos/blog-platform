import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Pencil, Calendar, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BlogCard } from "@/components/blog-card";
import { UserCard } from "@/components/user-card";
import {
  ProfileHeaderSkeleton,
  BlogCardSkeleton,
  UserCardSkeleton,
} from "@/components/loading-skeleton";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { UserWithStats, BlogWithAuthor } from "@shared/schema";
import { format } from "date-fns";

export default function Profile() {
  const [, params] = useRoute("/profile/:username");
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editProfilePicture, setEditProfilePicture] = useState("");

  const username = params?.username;

  const { data: profile, isLoading: profileLoading } = useQuery<UserWithStats>({
    queryKey: ["/api/users", username],
    enabled: !!username,
  });

  const { data: userBlogs = [], isLoading: blogsLoading } = useQuery<
    BlogWithAuthor[]
  >({
    queryKey: ["/api/users", username, "blogs"],
    enabled: !!username,
  });

  const { data: followers = [], isLoading: followersLoading } = useQuery<
    UserWithStats[]
  >({
    queryKey: ["/api/users", username, "followers"],
    enabled: !!username,
  });

  const { data: following = [], isLoading: followingLoading } = useQuery<
    UserWithStats[]
  >({
    queryKey: ["/api/users", username, "following"],
    enabled: !!username,
  });

  const followMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/users/${profile?.id}/follow`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", username] });
      queryClient.invalidateQueries({
        queryKey: ["/api/users", username, "followers"],
      });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/users/${profile?.id}/follow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", username] });
      queryClient.invalidateQueries({
        queryKey: ["/api/users", username, "followers"],
      });
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: {
      name?: string;
      bio?: string;
      profilePicture?: string;
    }) => {
      const res = await apiRequest("PATCH", "/api/auth/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", username] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      setEditDialogOpen(false);
      toast({ title: "Profile updated!" });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFollowToggle = () => {
    if (profile?.isFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  const handleEditProfile = () => {
    if (profile) {
      setEditName(profile.name);
      setEditBio(profile.bio || "");
      setEditProfilePicture(profile.profilePicture || "");
      setEditDialogOpen(true);
    }
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({
      name: editName,
      bio: editBio,
      profilePicture: editProfilePicture,
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const isOwnProfile = user?.id === profile?.id;
  const isFollowLoading = followMutation.isPending || unfollowMutation.isPending;

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background">
        <ProfileHeaderSkeleton />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2">User not found</h2>
          <p className="text-muted-foreground mb-4">
            The user you're looking for doesn't exist.
          </p>
          <Link href="/">
            <Button>Go back home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="relative">
        <div className="h-48 md:h-64 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/20" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative -mt-16 sm:-mt-20 flex flex-col sm:flex-row items-start gap-6 pb-6">
            <Avatar className="h-32 w-32 border-4 border-background shadow-lg">
              <AvatarImage
                src={profile.profilePicture || undefined}
                alt={profile.name}
              />
              <AvatarFallback className="text-3xl">
                {getInitials(profile.name)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 pt-4 sm:pt-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <div>
                  <h1 className="text-2xl font-bold">{profile.name}</h1>
                  <p className="text-muted-foreground">@{profile.username}</p>
                </div>

                {isOwnProfile ? (
                  <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        onClick={handleEditProfile}
                        data-testid="button-edit-profile"
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit Profile
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit Profile</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Name</Label>
                          <Input
                            id="name"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            data-testid="input-edit-name"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="bio">Bio</Label>
                          <Textarea
                            id="bio"
                            value={editBio}
                            onChange={(e) => setEditBio(e.target.value)}
                            placeholder="Tell us about yourself..."
                            data-testid="input-edit-bio"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="profilePicture">Profile Picture URL</Label>
                          <Input
                            id="profilePicture"
                            value={editProfilePicture}
                            onChange={(e) => setEditProfilePicture(e.target.value)}
                            placeholder="https://example.com/photo.jpg"
                            data-testid="input-edit-picture"
                          />
                        </div>
                        <Button
                          onClick={handleSaveProfile}
                          disabled={updateProfileMutation.isPending}
                          className="w-full"
                          data-testid="button-save-profile"
                        >
                          {updateProfileMutation.isPending && (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          )}
                          Save Changes
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                ) : (
                  isAuthenticated && (
                    <Button
                      variant={profile.isFollowing ? "outline" : "default"}
                      onClick={handleFollowToggle}
                      disabled={isFollowLoading}
                      data-testid="button-follow-profile"
                    >
                      {isFollowLoading && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      {profile.isFollowing ? "Following" : "Follow"}
                    </Button>
                  )
                )}
              </div>

              {profile.bio && (
                <p className="mt-4 text-muted-foreground max-w-2xl">
                  {profile.bio}
                </p>
              )}

              <div className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Joined {format(new Date(profile.createdAt), "MMMM yyyy")}
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {profile._count?.blogs ?? 0}
                  </span>{" "}
                  posts
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {profile._count?.followers ?? 0}
                  </span>{" "}
                  followers
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {profile._count?.following ?? 0}
                  </span>{" "}
                  following
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="posts" data-testid="tab-posts">
              Posts
            </TabsTrigger>
            <TabsTrigger value="followers" data-testid="tab-followers">
              Followers
            </TabsTrigger>
            <TabsTrigger value="following" data-testid="tab-following">
              Following
            </TabsTrigger>
          </TabsList>

          <TabsContent value="posts">
            {blogsLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <BlogCardSkeleton key={i} />
                ))}
              </div>
            ) : userBlogs.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  {isOwnProfile
                    ? "You haven't written any posts yet."
                    : "This user hasn't written any posts yet."}
                </p>
                {isOwnProfile && (
                  <Link href="/write">
                    <Button data-testid="button-write-first">
                      Write your first post
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {userBlogs.map((blog) => (
                  <BlogCard key={blog.id} blog={blog} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="followers">
            {followersLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <UserCardSkeleton key={i} />
                ))}
              </div>
            ) : followers.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No followers yet.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {followers.map((follower) => (
                  <UserCard key={follower.id} userProfile={follower} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="following">
            {followingLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <UserCardSkeleton key={i} />
                ))}
              </div>
            ) : following.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Not following anyone yet.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {following.map((followedUser) => (
                  <UserCard key={followedUser.id} userProfile={followedUser} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
