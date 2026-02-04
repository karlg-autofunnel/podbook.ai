import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  BookOpen, 
  Mic, 
  Plus, 
  Sparkles, 
  ArrowRight, 
  TrendingUp,
  Target,
  Rocket,
  Crown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { Book, Podcast, User } from "@shared/schema";

interface DashboardData {
  user: User;
  books: Book[];
  podcasts: Podcast[];
}

function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  color 
}: { 
  icon: React.ElementType; 
  label: string; 
  value: string | number; 
  color: string;
}) {
  return (
    <Card className="border-0 bg-muted/30">
      <CardContent className="text-center py-8">
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mx-auto mb-4`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <p className="text-4xl font-semibold tracking-tight" data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}>{value}</p>
        <p className="text-sm text-muted-foreground mt-1.5">{label}</p>
      </CardContent>
    </Card>
  );
}

function QuickActionCard({
  icon: Icon,
  title,
  description,
  href,
  gradient,
  testId
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  href: string;
  gradient: string;
  testId: string;
}) {
  return (
    <Link href={href}>
      <Card className="group cursor-pointer hover-elevate h-full border-border/40" data-testid={testId}>
        <CardContent className="p-6">
          <div className={`w-11 h-11 rounded-xl ${gradient} flex items-center justify-center mb-5`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          <h3 className="font-medium text-base mb-1.5">{title}</h3>
          <p className="text-sm text-muted-foreground mb-5 leading-relaxed">{description}</p>
          <div className="flex items-center text-sm font-medium text-primary group-hover:text-primary/80 transition-colors">
            Get Started <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function RecentItem({
  type,
  title,
  imageUrl,
  href,
  meta
}: {
  type: "book" | "podcast";
  title: string;
  imageUrl?: string | null;
  href: string;
  meta: string;
}) {
  const Icon = type === "book" ? BookOpen : Mic;
  
  return (
    <Link href={href}>
      <div className="flex items-center gap-3 py-3 px-2 rounded-lg hover-elevate cursor-pointer group" data-testid={`recent-${type}-item`}>
        <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted/60 flex items-center justify-center shrink-0">
          {imageUrl ? (
            <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
          ) : (
            <Icon className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{title}</p>
          <p className="text-xs text-muted-foreground">{meta}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="p-8 max-w-4xl mx-auto space-y-12">
      <div className="text-center py-10">
        <div className="flex items-center justify-center gap-2 mb-5">
          <Badge variant="outline" className="text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            Welcome
          </Badge>
        </div>
        <h1 className="text-2xl md:text-3xl font-semibold mb-3 tracking-tight">
          Ready to create something amazing?
        </h1>
        <p className="text-muted-foreground mb-8 max-w-lg mx-auto leading-relaxed">
          Turn your ideas into AI-powered books and podcasts in minutes. No experience needed.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/bookle/new">
            <Button data-testid="button-create-book-hero">
              <BookOpen className="w-4 h-4 mr-2" />
              Create a Book
            </Button>
          </Link>
          <Link href="/podcaster/new">
            <Button variant="outline" data-testid="button-create-podcast-hero">
              <Mic className="w-4 h-4 mr-2" />
              Start a Podcast
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <Card className="p-6 text-center border-border/40">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Target className="w-5 h-5 text-primary" />
          </div>
          <h3 className="font-medium mb-2">Define Your Vision</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">Tell us about your topic, audience, and tone. Our AI handles the rest.</p>
        </Card>
        <Card className="p-6 text-center border-border/40">
          <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-5 h-5 text-secondary" />
          </div>
          <h3 className="font-medium mb-2">AI Creates Content</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">Watch as our AI generates professional content tailored to your needs.</p>
        </Card>
        <Card className="p-6 text-center border-border/40">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
            <Rocket className="w-5 h-5 text-accent" />
          </div>
          <h3 className="font-medium mb-2">Share & Grow</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">Download, publish, and share your creations with the world.</p>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10">
      <Skeleton className="h-16 w-80 rounded-lg" />
      <div className="grid grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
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

  const user = data?.user;
  const books = data?.books || [];
  const podcasts = data?.podcasts || [];
  const totalContent = books.length + podcasts.length;
  const completedBooks = books.filter(b => b.status === "complete").length;
  const totalEpisodes = podcasts.reduce((sum, p) => sum + (p.episodeCount || 0), 0);
  
  const planLimits = { free: 20, plus: 150, pro: 9999 };
  const maxCredits = planLimits[user?.planType as keyof typeof planLimits] || 20;
  const creditsUsed = maxCredits - (user?.creditsRemaining || 0);
  const creditsPercent = Math.min(100, (creditsUsed / maxCredits) * 100);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-welcome">
              Welcome back, {user?.name?.split(' ')[0] || 'Creator'}
            </h1>
            {user?.planType !== "free" && (
              <Badge variant="secondary" className="text-xs">
                <Crown className="w-3 h-3 mr-1" />
                {user?.planType?.toUpperCase()}
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">
            You've created {totalContent} piece{totalContent !== 1 ? 's' : ''} of content. Keep going!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <StatCard 
          icon={BookOpen} 
          label="Books Created" 
          value={books.length}
          color="bg-primary"
        />
        <StatCard 
          icon={Mic} 
          label="Podcasts" 
          value={podcasts.length}
          color="bg-secondary"
        />
        <StatCard 
          icon={TrendingUp} 
          label="Total Episodes" 
          value={totalEpisodes}
          color="bg-accent"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <QuickActionCard
          icon={BookOpen}
          title="Create a New Book"
          description="Generate AI-powered books on any topic. Perfect for guides, stories, and educational content."
          href="/bookle/new"
          gradient="bg-primary"
          testId="card-create-book"
        />
        <QuickActionCard
          icon={Mic}
          title="Start a New Podcast"
          description="Launch your AI-powered podcast with professional voices and engaging scripts."
          href="/podcaster/new"
          gradient="bg-secondary"
          testId="card-create-podcast"
        />
      </div>

      {(books.length > 0 || podcasts.length > 0) && (
        <Card className="border-border/40">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-muted-foreground">Recent Projects</h2>
              <div className="flex gap-2">
                {books.length > 0 && (
                  <Link href="/bookle">
                    <Badge variant="outline" className="text-xs cursor-pointer">
                      {books.length} Book{books.length !== 1 ? 's' : ''}
                    </Badge>
                  </Link>
                )}
                {podcasts.length > 0 && (
                  <Link href="/podcaster">
                    <Badge variant="outline" className="text-xs cursor-pointer">
                      {podcasts.length} Podcast{podcasts.length !== 1 ? 's' : ''}
                    </Badge>
                  </Link>
                )}
              </div>
            </div>
            <div className="space-y-0.5">
              {books.slice(0, 2).map((book) => (
                <RecentItem
                  key={book.id}
                  type="book"
                  title={book.title}
                  imageUrl={book.coverImageUrl}
                  href="/bookle/new"
                  meta={`Book • ${book.status === 'complete' ? 'Complete' : 'In Progress'}`}
                />
              ))}
              {podcasts.slice(0, 2).map((podcast) => (
                <RecentItem
                  key={podcast.id}
                  type="podcast"
                  title={podcast.name}
                  imageUrl={podcast.coverImageUrl}
                  href="/podcaster/new"
                  meta={`Podcast • ${podcast.episodeCount} episode${podcast.episodeCount !== 1 ? 's' : ''}`}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
