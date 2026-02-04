import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Plus, Mic, Search, Clock, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Podcast } from "@shared/schema";

const sortOptions = [
  { value: "updated", label: "Latest Update" },
  { value: "name-asc", label: "Podcast Name (A-Z)" },
  { value: "name-desc", label: "Podcast Name (Z-A)" },
  { value: "created-desc", label: "Date Created (Newest)" },
  { value: "created-asc", label: "Date Created (Oldest)" },
  { value: "episodes", label: "Episode Count" },
];

function PodcastCard({ podcast }: { podcast: Podcast }) {
  return (
    <Link href={`/podcaster/${podcast.id}`}>
      <Card className="group cursor-pointer hover-elevate transition-all-smooth h-full" data-testid={`card-podcast-${podcast.id}`}>
        <div className="aspect-square relative overflow-hidden rounded-t-md bg-gradient-to-br from-secondary/20 to-primary/20">
          {podcast.coverImageUrl ? (
            <img 
              src={podcast.coverImageUrl} 
              alt={podcast.name} 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Mic className="w-12 h-12 text-secondary/40" />
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold truncate group-hover:text-primary transition-colors" data-testid="text-podcast-name">
            {podcast.name}
          </h3>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-muted-foreground">
              {podcast.episodeCount} episode{podcast.episodeCount !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(podcast.updatedAt).toLocaleDateString()}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[400px]">
      <div className="text-center max-w-md mx-auto px-4">
        <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center mx-auto mb-4">
          <Mic className="w-8 h-8 text-secondary" />
        </div>
        <h2 className="text-xl font-semibold mb-2">You haven't created any podcasts yet</h2>
        <p className="text-muted-foreground mb-6">
          Launch your first AI-powered podcast today!
        </p>
        <Link href="/podcaster/new">
          <Button variant="secondary" className="bg-secondary text-secondary-foreground" data-testid="button-create-first-podcast">
            <Plus className="w-4 h-4 mr-2" />
            Create Your First Podcast
          </Button>
        </Link>
      </div>
    </div>
  );
}

function PodcastsPageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="flex gap-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-10 flex-1 max-w-md" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="aspect-square rounded-md" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PodcasterLibraryPage() {
  const [sortBy, setSortBy] = useState("updated");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: podcasts, isLoading } = useQuery<Podcast[]>({
    queryKey: ["/api/podcasts"],
  });

  if (isLoading) {
    return <PodcastsPageSkeleton />;
  }

  const filteredPodcasts = (podcasts || [])
    .filter((podcast) =>
      podcast.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "created-desc":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "created-asc":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "episodes":
          return b.episodeCount - a.episodeCount;
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

  if (!podcasts || podcasts.length === 0) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Your Podcasts</h1>
          <Link href="/podcaster/new">
            <Button variant="secondary" className="bg-secondary text-secondary-foreground" data-testid="button-new-podcast">
              <Plus className="w-4 h-4 mr-2" />
              New Podcast
            </Button>
          </Link>
        </div>
        <EmptyState />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Your Podcasts</h1>
        <Link href="/podcaster/new">
          <Button variant="secondary" className="bg-secondary text-secondary-foreground" data-testid="button-new-podcast">
            <Plus className="w-4 h-4 mr-2" />
            New Podcast
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-4">
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-48" data-testid="select-sort">
            <ArrowUpDown className="w-4 h-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search podcasts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
      </div>

      {filteredPodcasts.length === 0 ? (
        <div className="text-center py-12">
          <Search className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
          <h3 className="font-medium mb-1">No results found for "{searchQuery}"</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Try adjusting your search or browse all items
          </p>
          <Button variant="outline" onClick={() => setSearchQuery("")} data-testid="button-clear-search">
            Clear Search
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredPodcasts.map((podcast) => (
            <PodcastCard key={podcast.id} podcast={podcast} />
          ))}
        </div>
      )}
    </div>
  );
}
