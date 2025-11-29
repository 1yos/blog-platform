import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { UserWithStats } from "@shared/schema";
import { Loader2 } from "lucide-react";

interface UserCardProps {
  userProfile: UserWithStats;
}

export function UserCard({ userProfile }: UserCardProps) {
  const { user, isAuthenticated } = useAuth();

  const followMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/users/${userProfile.id}/follow`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userProfile.username] });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/users/${userProfile.id}/follow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userProfile.username] });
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

  const handleFollowToggle = () => {
    if (userProfile.isFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  const isCurrentUser = user?.id === userProfile.id;
  const isLoading = followMutation.isPending || unfollowMutation.isPending;

  return (
    <Card className="hover-elevate" data-testid={`card-user-${userProfile.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <Link href={`/profile/${userProfile.username}`}>
            <Avatar className="h-12 w-12 cursor-pointer">
              <AvatarImage
                src={userProfile.profilePicture || undefined}
                alt={userProfile.name}
              />
              <AvatarFallback>
                {getInitials(userProfile.name)}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1 min-w-0">
            <Link href={`/profile/${userProfile.username}`}>
              <h4 className="font-medium truncate hover:text-primary cursor-pointer">
                {userProfile.name}
              </h4>
            </Link>
            <p className="text-sm text-muted-foreground truncate">
              @{userProfile.username}
            </p>
            {userProfile.bio && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {userProfile.bio}
              </p>
            )}
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              <span>{userProfile._count?.followers ?? 0} followers</span>
              <span>{userProfile._count?.blogs ?? 0} posts</span>
            </div>
          </div>
          {isAuthenticated && !isCurrentUser && (
            <Button
              variant={userProfile.isFollowing ? "outline" : "default"}
              size="sm"
              onClick={handleFollowToggle}
              disabled={isLoading}
              data-testid={`button-follow-${userProfile.id}`}
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {userProfile.isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
