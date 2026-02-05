import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  BookOpen, 
  Mic, 
  Plus, 
  Sparkles, 
  ArrowRight, 
  TrendingUp,
  Zap,
  Target,
  Crown,
  BarChart3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  trend,
  gradient
}: { 
  icon: React.ElementType; 
  label: string; 
  value: string | number; 
  trend?: string;
  gradient: string;
}) {
  return (
    <Card className="border-border/50 overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className="text-3xl font-semibold tracking-tight" data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}>
              {value}
            </p>
            {trend && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-success" />
                {trend}
              </p>
            )}
          </div>
          <div className={`w-11 h-11 rounded-xl ${gradient} flex items-center justify-center shrink-0`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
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
      <Card className="group cursor-pointer card-hover h-full border-border/50" data-testid={testId}>
        <CardContent className="p-6">
          <div className={`w-12 h-12 rounded-xl ${gradient} flex items-center justify-center mb-5 group-hover:scale-105 transition-transform`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <h3 className="font-semibold text-lg mb-2">{title}</h3>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{description}</p>
          <div className="flex items-center text-sm font-medium text-primary">
            Get Started 
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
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
  status
}: {
  type: "book" | "podcast";
  title: string;
  imageUrl?: string | null;
  href: string;
  status: string;
}) {
  const Icon = type === "book" ? BookOpen : Mic;
  
  return (
    <Link href={href}>
      <div className="flex items-center gap-4 p-3 rounded-xl hover-elevate cursor-pointer group transition-all" data-testid={`recent-${type}-item`}>
        <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex items-center justify-center shrink-0">
          {imageUrl ? (
            <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
          ) : (
            <Icon className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate">{title}</p>
          <p className="text-sm text-muted-foreground capitalize">{status}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto">
      <div className="text-center py-16">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4" />
          Welcome to Podbook.ai
        </div>
        
        <h1 className="text-3xl md:text-4xl font-semibold mb-4 tracking-tight">
          Ready to create something amazing?
        </h1>
        <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed">
          Transform your ideas into AI-powered books and podcasts in minutes. No experience needed.
        </p>
        
        <div className="flex flex-wrap justify-center gap-4 mb-16">
          <Link href="/bookle/new">
            <Button size="lg" className="h-12 px-6" data-testid="button-create-book-hero">
              <BookOpen className="w-5 h-5 mr-2" />
              Create a Book
            </Button>
          </Link>
          <Link href="/podcaster/new">
            <Button variant="outline" size="lg" className="h-12 px-6" data-testid="button-create-podcast-hero">
              <Mic className="w-5 h-5 mr-2" />
              Start a Podcast
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-6 text-center border-border/50">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Target className="w-6 h-6 text-primary" />
          </div>
          <h3 className="font-semibold mb-2">Define Your Vision</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Tell us about your topic, audience, and tone. Our AI handles the rest.
          </p>
        </Card>
        <Card className="p-6 text-center border-border/50">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center mx-auto mb-4">
            <Zap className="w-6 h-6 text-violet-500" />
          </div>
          <h3 className="font-semibold mb-2">AI Creates Content</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Watch as our AI generates professional content tailored to your needs.
          </p>
        </Card>
        <Card className="p-6 text-center border-border/50">
          <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6 text-accent" />
          </div>
          <h3 className="font-semibold mb-2">Publish & Share</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Download in multiple formats and share your creations with the world.
          </p>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-48" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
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
  const completedBooks = books.filter(b => b.status === "complete").length;
  const totalEpisodes = podcasts.reduce((sum, p) => sum + (p.episodeCount || 0), 0);
  
  const planLimits = { free: 20, plus: 150, pro: 9999 };
  const maxCredits = planLimits[user?.planType as keyof typeof planLimits] || 20;
  const creditsUsed = maxCredits - (user?.creditsRemaining || 0);

  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-welcome">
              Welcome back, {user?.name?.split(' ')[0] || 'Creator'}
            </h1>
            {user?.planType !== "free" && (
              <Badge className="text-xs font-medium">
                <Crown className="w-3 h-3 mr-1" />
                {user?.planType?.toUpperCase()}
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">
            Here's what's happening with your content
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/bookle/new">
            <Button data-testid="button-new-book-header">
              <Plus className="w-4 h-4 mr-2" />
              New Book
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={BookOpen} 
          label="Total Books" 
          value={books.length}
          gradient="bg-gradient-to-br from-primary to-violet-600"
        />
        <StatCard 
          icon={BarChart3} 
          label="Completed" 
          value={completedBooks}
          gradient="bg-gradient-to-br from-success to-emerald-600"
        />
        <StatCard 
          icon={Mic} 
          label="Podcasts" 
          value={podcasts.length}
          gradient="bg-gradient-to-br from-violet-500 to-purple-600"
        />
        <StatCard 
          icon={TrendingUp} 
          label="Episodes" 
          value={totalEpisodes}
          gradient="bg-gradient-to-br from-accent to-orange-600"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 gap-4">
        <QuickActionCard
          icon={BookOpen}
          title="Create a New Book"
          description="Generate AI-powered books on any topic. Perfect for guides, stories, and educational content."
          href="/bookle/new"
          gradient="bg-gradient-to-br from-primary to-violet-600"
          testId="card-create-book"
        />
        <QuickActionCard
          icon={Mic}
          title="Start a New Podcast"
          description="Launch your AI-powered podcast with professional voices and engaging scripts."
          href="/podcaster/new"
          gradient="bg-gradient-to-br from-violet-500 to-purple-600"
          testId="card-create-podcast"
        />
      </div>

      {/* Recent Projects */}
      {(books.length > 0 || podcasts.length > 0) && (
        <Card className="border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Recent Projects</h2>
              <div className="flex gap-2">
                {books.length > 0 && (
                  <Link href="/bookle">
                    <Badge variant="secondary" className="cursor-pointer">
                      {books.length} Book{books.length !== 1 ? 's' : ''}
                    </Badge>
                  </Link>
                )}
                {podcasts.length > 0 && (
                  <Link href="/podcaster">
                    <Badge variant="secondary" className="cursor-pointer">
                      {podcasts.length} Podcast{podcasts.length !== 1 ? 's' : ''}
                    </Badge>
                  </Link>
                )}
              </div>
            </div>
            <div className="space-y-1">
              {books.slice(0, 3).map((book) => (
                <RecentItem
                  key={book.id}
                  type="book"
                  title={book.title}
                  imageUrl={book.coverImageUrl}
                  href={book.status === 'creating' ? '/bookle/new' : `/bookle/edit/${book.id}`}
                  status={book.status}
                />
              ))}
              {podcasts.slice(0, 2).map((podcast) => (
                <RecentItem
                  key={podcast.id}
                  type="podcast"
                  title={podcast.name}
                  imageUrl={podcast.coverImageUrl}
                  href="/podcaster"
                  status={`${podcast.episodeCount} episode${podcast.episodeCount !== 1 ? 's' : ''}`}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
