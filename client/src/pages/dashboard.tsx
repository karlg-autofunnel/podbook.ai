import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  BookOpen, 
  Mic, 
  Plus, 
  Sparkles, 
  ArrowRight, 
  Zap, 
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
  subtext,
  gradient 
}: { 
  icon: React.ElementType; 
  label: string; 
  value: string | number; 
  subtext?: string;
  gradient: string;
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className={`h-1 ${gradient}`} />
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${gradient} flex items-center justify-center`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid={`stat-${label.toLowerCase().replace(/\s/g, '-')}`}>{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
          {subtext && (
            <p className="text-xs text-muted-foreground mt-2 pl-13">{subtext}</p>
          )}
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
      <Card className="group cursor-pointer hover-elevate transition-all-smooth h-full border-2 border-transparent hover:border-violet-500/30" data-testid={testId}>
        <CardContent className="p-6">
          <div className={`w-14 h-14 rounded-2xl ${gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg`}>
            <Icon className="w-7 h-7 text-white" />
          </div>
          <h3 className="font-semibold text-lg mb-1">{title}</h3>
          <p className="text-sm text-muted-foreground mb-4">{description}</p>
          <div className="flex items-center text-sm font-medium text-violet-500 group-hover:text-violet-400 transition-colors">
            Get Started <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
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
      <div className="flex items-center gap-3 p-3 rounded-lg hover-elevate transition-all-smooth cursor-pointer group" data-testid={`recent-${type}-item`}>
        <div className="w-12 h-12 rounded-lg overflow-hidden bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center shrink-0">
          {imageUrl ? (
            <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
          ) : (
            <Icon className="w-5 h-5 text-violet-500/60" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate group-hover:text-violet-500 transition-colors">{title}</p>
          <p className="text-xs text-muted-foreground">{meta}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="p-6 space-y-8">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 p-8 md:p-12">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yIDItNCAyLTRzMiAyIDIgNC0yIDQtMiA0LTItMi0yLTR6bTAtMTZjMC0yIDItNCAyLTRzMiAyIDIgNC0yIDQtMiA0LTItMi0yLTR6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30" />
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-6 h-6 text-white/80" />
            <Badge className="bg-white/20 text-white border-white/30">Welcome</Badge>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Ready to create something amazing?
          </h1>
          <p className="text-white/80 text-lg mb-6">
            Turn your ideas into AI-powered books and podcasts in minutes. No experience needed.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/bookle/new">
              <Button size="lg" className="bg-white text-violet-600 hover:bg-white/90" data-testid="button-create-book-hero">
                <BookOpen className="w-5 h-5 mr-2" />
                Create a Book
              </Button>
            </Link>
            <Link href="/podcaster/new">
              <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10" data-testid="button-create-podcast-hero">
                <Mic className="w-5 h-5 mr-2" />
                Start a Podcast
              </Button>
            </Link>
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -right-20 top-0 w-40 h-40 bg-fuchsia-400/20 rounded-full blur-2xl" />
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-violet-500/10 flex items-center justify-center mx-auto mb-4">
            <Target className="w-6 h-6 text-violet-500" />
          </div>
          <h3 className="font-semibold mb-2">Define Your Vision</h3>
          <p className="text-sm text-muted-foreground">Tell us about your topic, audience, and tone. Our AI handles the rest.</p>
        </Card>
        <Card className="p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6 text-purple-500" />
          </div>
          <h3 className="font-semibold mb-2">AI Creates Content</h3>
          <p className="text-sm text-muted-foreground">Watch as our AI generates professional content tailored to your needs.</p>
        </Card>
        <Card className="p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-fuchsia-500/10 flex items-center justify-center mx-auto mb-4">
            <Rocket className="w-6 h-6 text-fuchsia-500" />
          </div>
          <h3 className="font-semibold mb-2">Share & Grow</h3>
          <p className="text-sm text-muted-foreground">Download, publish, and share your creations with the world.</p>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-8">
      <Skeleton className="h-48 rounded-2xl" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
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
    <div className="p-6 space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 p-6 md:p-8">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yIDItNCAyLTRzMiAyIDIgNC0yIDQtMiA0LTItMi0yLTR6bTAtMTZjMC0yIDItNCAyLTRzMiAyIDIgNC0yIDQtMiA0LTItMi0yLTR6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-30" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-2xl md:text-3xl font-bold text-white" data-testid="text-welcome">
                Welcome back, {user?.name?.split(' ')[0] || 'Creator'}!
              </h1>
              {user?.planType !== "free" && (
                <Badge className="bg-white/20 text-white border-white/30">
                  <Crown className="w-3 h-3 mr-1" />
                  {user?.planType?.toUpperCase()}
                </Badge>
              )}
            </div>
            <p className="text-white/80">
              You've created {totalContent} piece{totalContent !== 1 ? 's' : ''} of content. Keep going!
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/bookle/new">
              <Button className="bg-white/20 text-white border-white/30 hover:bg-white/30" variant="outline" data-testid="button-new-book">
                <Plus className="w-4 h-4 mr-1" /> New Book
              </Button>
            </Link>
            <Link href="/podcaster/new">
              <Button className="bg-white text-violet-600 hover:bg-white/90" data-testid="button-new-podcast">
                <Plus className="w-4 h-4 mr-1" /> New Podcast
              </Button>
            </Link>
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          icon={Zap} 
          label="Credits Left" 
          value={user?.creditsRemaining || 0}
          gradient="bg-gradient-to-r from-amber-500 to-orange-500"
        />
        <StatCard 
          icon={BookOpen} 
          label="Books Created" 
          value={books.length}
          gradient="bg-gradient-to-r from-violet-500 to-purple-500"
        />
        <StatCard 
          icon={Mic} 
          label="Podcasts" 
          value={podcasts.length}
          gradient="bg-gradient-to-r from-purple-500 to-fuchsia-500"
        />
        <StatCard 
          icon={TrendingUp} 
          label="Total Episodes" 
          value={totalEpisodes}
          gradient="bg-gradient-to-r from-fuchsia-500 to-pink-500"
        />
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Monthly Credit Usage</span>
            <span className="text-sm text-muted-foreground">{creditsUsed} / {maxCredits === 9999 ? '∞' : maxCredits}</span>
          </div>
          <Progress value={user?.planType === "pro" ? 0 : creditsPercent} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2">
            {user?.planType === "pro" 
              ? "Unlimited credits with Pro plan" 
              : `${user?.creditsRemaining || 0} credits remaining this month`}
          </p>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <QuickActionCard
          icon={BookOpen}
          title="Create a New Book"
          description="Generate AI-powered books on any topic. Perfect for guides, stories, and educational content."
          href="/bookle/new"
          gradient="bg-gradient-to-br from-violet-500 to-purple-600"
          testId="card-create-book"
        />
        <QuickActionCard
          icon={Mic}
          title="Start a New Podcast"
          description="Launch your AI-powered podcast with professional voices and engaging scripts."
          href="/podcaster/new"
          gradient="bg-gradient-to-br from-purple-500 to-fuchsia-600"
          testId="card-create-podcast"
        />
      </div>

      {(books.length > 0 || podcasts.length > 0) && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold">Recent Projects</h2>
              <div className="flex gap-2">
                {books.length > 0 && (
                  <Link href="/bookle">
                    <Badge variant="secondary" className="cursor-pointer hover:bg-secondary/80">
                      {books.length} Book{books.length !== 1 ? 's' : ''}
                    </Badge>
                  </Link>
                )}
                {podcasts.length > 0 && (
                  <Link href="/podcaster">
                    <Badge variant="secondary" className="cursor-pointer hover:bg-secondary/80">
                      {podcasts.length} Podcast{podcasts.length !== 1 ? 's' : ''}
                    </Badge>
                  </Link>
                )}
              </div>
            </div>
            <div className="space-y-1">
              {books.slice(0, 2).map((book) => (
                <RecentItem
                  key={book.id}
                  type="book"
                  title={book.title}
                  imageUrl={book.coverImageUrl}
                  href={`/bookle/${book.id}`}
                  meta={`Book • ${book.status === 'complete' ? 'Complete' : 'In Progress'}`}
                />
              ))}
              {podcasts.slice(0, 2).map((podcast) => (
                <RecentItem
                  key={podcast.id}
                  type="podcast"
                  title={podcast.name}
                  imageUrl={podcast.coverImageUrl}
                  href={`/podcaster/${podcast.id}`}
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
