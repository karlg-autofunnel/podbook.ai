import { useQuery } from "@tanstack/react-query";
import { User, Mail, Lock, CreditCard, Zap, Calendar, BookOpen, Mic, Headphones, Check, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  planType: string;
  creditsRemaining: number;
  creditsResetDate: string;
  booksCreated?: number;
  podcastsCreated?: number;
  episodesCreated?: number;
}

const plans = [
  {
    name: "Free",
    price: "$0",
    priceNote: "/month",
    credits: "20 credits",
    features: [
      "Approximately 1 book OR 1 podcast per month",
      "Basic features only",
    ],
    popular: false,
  },
  {
    name: "Plus",
    price: "$49",
    priceNote: "/month",
    credits: "150 credits",
    features: [
      "Approximately 10 books OR 4 podcasts per month",
      "Custom voice access",
      "Custom music upload",
      "Priority support",
    ],
    popular: true,
  },
  {
    name: "Pro",
    price: "$300",
    priceNote: "/month",
    credits: "Unlimited",
    features: [
      "Unlimited books and podcasts",
      "Everything in Plus",
      "Dedicated account manager",
    ],
    popular: false,
  },
];

function SettingsSkeleton() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Skeleton className="h-8 w-32" />
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function PlanCard({ plan, currentPlan }: { plan: typeof plans[0]; currentPlan: string }) {
  const isCurrent = plan.name.toLowerCase() === currentPlan.toLowerCase();
  
  return (
    <div 
      className={`relative border rounded-lg p-6 ${
        plan.popular 
          ? "border-primary ring-2 ring-primary/20" 
          : ""
      } ${isCurrent ? "bg-primary/5" : ""}`}
    >
      {plan.popular && (
        <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-primary">
          POPULAR
        </Badge>
      )}
      <div className="text-center mb-4">
        <h3 className="font-semibold text-lg">{plan.name}</h3>
        <div className="mt-2">
          <span className="text-3xl font-bold">{plan.price}</span>
          <span className="text-muted-foreground">{plan.priceNote}</span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">{plan.credits}</p>
      </div>
      <ul className="space-y-2 mb-6">
        {plan.features.map((feature, idx) => (
          <li key={idx} className="flex items-start gap-2 text-sm">
            <Check className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Button 
        className="w-full" 
        variant={isCurrent ? "outline" : plan.popular ? "default" : "outline"}
        disabled={isCurrent}
        data-testid={`button-plan-${plan.name.toLowerCase()}`}
      >
        {isCurrent ? "Current Plan" : "Upgrade"}
      </Button>
    </div>
  );
}

export default function SettingsPage() {
  const { data: user, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/user/profile"],
  });

  if (isLoading) {
    return <SettingsSkeleton />;
  }

  const totalCredits = user?.planType === "pro" ? Infinity : user?.planType === "plus" ? 150 : 20;
  const usedCredits = totalCredits === Infinity ? 0 : (totalCredits - (user?.creditsRemaining || 0));
  const creditsPercentage = totalCredits === Infinity ? 100 : ((user?.creditsRemaining || 0) / totalCredits) * 100;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Account
          </CardTitle>
          <CardDescription>Manage your account details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Account Name</p>
                <p className="font-medium" data-testid="text-user-name">{user?.name || "User"}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" data-testid="button-edit-name">Edit</Button>
          </div>

          <div className="flex items-center justify-between py-3 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Mail className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email Address</p>
                <p className="font-medium" data-testid="text-user-email">{user?.email || "email@example.com"}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" data-testid="button-change-email">Change</Button>
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Lock className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Password</p>
                <p className="font-medium">••••••••</p>
              </div>
            </div>
            <Button variant="outline" size="sm" data-testid="button-reset-password">Reset Password</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            AI Credits and Usage
          </CardTitle>
          <CardDescription>Monitor your credit usage and subscription</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500/20 to-purple-600/20 flex items-center justify-center">
                <Crown className="w-5 h-5 text-violet-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Current Plan</p>
                <div className="flex items-center gap-2">
                  <p className="font-semibold capitalize" data-testid="text-plan">{user?.planType || "Free"}</p>
                  <Badge variant="secondary" className="text-xs">
                    {user?.planType === "pro" ? "$300/mo" : user?.planType === "plus" ? "$49/mo" : "Free"}
                  </Badge>
                </div>
              </div>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-change-plan">Change Plan</Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Choose Your Plan</DialogTitle>
                  <DialogDescription>Select the plan that works best for you</DialogDescription>
                </DialogHeader>
                <div className="grid md:grid-cols-3 gap-4 mt-4">
                  {plans.map((plan) => (
                    <PlanCard key={plan.name} plan={plan} currentPlan={user?.planType || "free"} />
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Separator />

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium">Credits This Month</p>
              <p className="text-sm">
                <span className="font-semibold text-primary" data-testid="text-credits-remaining">
                  {user?.creditsRemaining || 0}
                </span>
                {" / "}
                <span className="text-muted-foreground">
                  {totalCredits === Infinity ? "Unlimited" : totalCredits}
                </span>
                {" credits remaining"}
              </p>
            </div>
            <Progress value={creditsPercentage} className="h-2" />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <BookOpen className="w-5 h-5 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold" data-testid="text-books-created">{user?.booksCreated || 0}</p>
              <p className="text-xs text-muted-foreground">Books created</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <Mic className="w-5 h-5 mx-auto mb-2 text-secondary" />
              <p className="text-2xl font-bold" data-testid="text-podcasts-created">{user?.podcastsCreated || 0}</p>
              <p className="text-xs text-muted-foreground">Podcasts created</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50 text-center">
              <Headphones className="w-5 h-5 mx-auto mb-2 text-amber-500" />
              <p className="text-2xl font-bold" data-testid="text-episodes-created">{user?.episodesCreated || 0}</p>
              <p className="text-xs text-muted-foreground">Episodes created</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>
              Credits reset on: {user?.creditsResetDate 
                ? new Date(user.creditsResetDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                : "N/A"
              }
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Billing
          </CardTitle>
          <CardDescription>Manage your payment and billing</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Payment Method</p>
                <p className="font-medium">•••• •••• •••• 4242</p>
              </div>
            </div>
            <Button variant="outline" size="sm" data-testid="button-update-payment">Update</Button>
          </div>

          <div className="flex items-center justify-between py-3 border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Calendar className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Next Billing Date</p>
                <p className="font-medium">
                  {user?.creditsResetDate 
                    ? new Date(user.creditsResetDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                    : "N/A"
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            <Button variant="link" className="px-0 h-auto text-primary" data-testid="link-billing-history">
              View Billing History
            </Button>
            <Button variant="link" className="px-0 h-auto text-destructive" data-testid="link-cancel-subscription">
              Cancel Subscription
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
