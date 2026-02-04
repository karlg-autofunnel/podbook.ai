import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Mic, Plus, Sparkles, ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { Book, Podcast, User } from "@shared/schema";

interface DashboardData {
  user: User;
  books: Book[];
  podcasts: Podcast[];
}

function BookCard({ book }: { book: Book }) {
  const statusColors = {
    draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    generating: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    complete: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  };

  return (
    <Link href={`/bookle/${book.id}`}>
      <Card className="group cursor-pointer hover-elevate transition-all-smooth h-full" data-testid={`card-book-${book.id}`}>
        <div className="aspect-[3/4] relative overflow-hidden rounded-t-md bg-gradient-to-br from-violet-500/20 to-purple-600/20">
          {book.coverImageUrl ? (
            <img 
              src={book.coverImageUrl} 
              alt={book.title} 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-primary/40" />
            </div>
          )}
          <Badge 
            className={`absolute top-2 right-2 ${statusColors[book.status as keyof typeof statusColors] || statusColors.draft}`}
          >
            {book.status}
          </Badge>
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold truncate group-hover:text-primary transition-colors" data-testid="text-book-title">
            {book.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {new Date(book.updatedAt).toLocaleDateString()}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}

function PodcastCard({ podcast }: { podcast: Podcast }) {
  return (
    <Link href={`/podcaster/${podcast.id}`}>
      <Card className="group cursor-pointer hover-elevate transition-all-smooth h-full" data-testid={`card-podcast-${podcast.id}`}>
        <div className="aspect-square relative overflow-hidden rounded-t-md bg-gradient-to-br from-purple-600/20 to-violet-500/20">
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
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center max-w-2xl mx-auto px-4">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mx-auto mb-6">
          <Sparkles className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold mb-3">Welcome to Podbook.ai!</h1>
        <p className="text-muted-foreground text-lg mb-8">
          Let's create something amazing together.
        </p>
        
        <div className="grid md:grid-cols-2 gap-4">
          <Link href="/bookle/new">
            <Card className="group cursor-pointer hover-elevate transition-all-smooth border-2 border-transparent hover:border-primary/20" data-testid="card-create-book">
              <CardContent className="p-6 text-center">
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Create Your First Book</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Generate AI-powered books in minutes
                </p>
                <Button className="w-full" data-testid="button-create-book">
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/podcaster/new">
            <Card className="group cursor-pointer hover-elevate transition-all-smooth border-2 border-transparent hover:border-secondary/20" data-testid="card-create-podcast">
              <CardContent className="p-6 text-center">
                <div className="w-14 h-14 rounded-xl bg-secondary/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Mic className="w-7 h-7 text-secondary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Create Your First Podcast</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Launch your AI-powered podcast today
                </p>
                <Button variant="secondary" className="w-full bg-secondary text-secondary-foreground" data-testid="button-create-podcast">
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-40" />
      </div>
      <div>
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-5 w-16" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[3/4] rounded-md" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const hasContent = (data?.books?.length || 0) > 0 || (data?.podcasts?.length || 0) > 0;

  if (!hasContent) {
    return <EmptyState />;
  }

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-welcome">
          Welcome back, {data?.user?.name?.split(' ')[0] || 'Creator'}!
        </h1>
        <p className="text-muted-foreground mt-1">
          You have <span className="font-medium text-primary">{data?.user?.creditsRemaining || 0} credits</span> remaining this month.
        </p>
      </div>

      {(data?.books?.length || 0) > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your Latest Books</h2>
            <Link href="/bookle">
              <span className="text-sm text-primary hover:underline flex items-center gap-1 cursor-pointer" data-testid="link-view-all-books">
                View All <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {data?.books?.slice(0, 4).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {(data?.podcasts?.length || 0) > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your Latest Podcasts</h2>
            <Link href="/podcaster">
              <span className="text-sm text-primary hover:underline flex items-center gap-1 cursor-pointer" data-testid="link-view-all-podcasts">
                View All <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {data?.podcasts?.slice(0, 4).map((podcast) => (
              <PodcastCard key={podcast.id} podcast={podcast} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
