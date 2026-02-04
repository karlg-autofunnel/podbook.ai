import { useLocation, Link } from "wouter";
import {
  Home,
  BookOpen,
  Mic,
  HelpCircle,
  Settings,
  LogOut,
  Sparkles,
  CreditCard,
  ChevronRight,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const mainNavItems = [
  { title: "Dashboard", url: "/dashboard", icon: Home, description: "Overview & stats" },
  { title: "Bookle", url: "/bookle", icon: BookOpen, description: "Create AI books" },
  { title: "Podcaster", url: "/podcaster", icon: Mic, description: "Generate podcasts" },
];

const bottomNavItems = [
  { title: "Help Center", url: "/help", icon: HelpCircle },
  { title: "Settings", url: "/settings", icon: Settings },
];

interface AppSidebarProps {
  user?: {
    name: string;
    email: string;
    creditsRemaining: number;
    planType: string;
  } | null;
  onLogout?: () => void;
}

export function AppSidebar({ user, onLogout }: AppSidebarProps) {
  const [location] = useLocation();

  const isActive = (url: string) => {
    if (url === "/dashboard") return location === "/dashboard" || location === "/";
    return location.startsWith(url);
  };

  const getPlanBadgeColor = (plan: string) => {
    switch (plan?.toLowerCase()) {
      case "pro": return "from-amber-500 to-orange-500";
      case "plus": return "from-violet-500 to-purple-500";
      default: return "from-slate-500 to-slate-600";
    }
  };

  return (
    <Sidebar className="border-r-0 bg-sidebar">
      {/* Logo Section */}
      <SidebarHeader className="px-5 py-6">
        <Link href="/dashboard" data-testid="link-logo">
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/25 group-hover:shadow-violet-500/40 transition-shadow">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block">Podbook</span>
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">.ai</span>
            </div>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3">
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider px-2 mb-2">
            Create
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className={cn(
                      "h-12 rounded-xl px-3 transition-all duration-200",
                      isActive(item.url) 
                        ? "bg-gradient-to-r from-violet-500/15 to-purple-500/10 border border-violet-500/20" 
                        : "hover:bg-muted/50"
                    )}
                  >
                    <Link href={item.url} data-testid={`link-${item.title.toLowerCase()}`}>
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                        isActive(item.url) 
                          ? "bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-500/30"
                          : "bg-muted text-muted-foreground"
                      )}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 ml-1">
                        <span className={cn(
                          "font-medium text-sm",
                          isActive(item.url) ? "text-foreground" : "text-foreground/80"
                        )}>{item.title}</span>
                        <p className="text-[10px] text-muted-foreground">{item.description}</p>
                      </div>
                      {isActive(item.url) && (
                        <ChevronRight className="w-4 h-4 text-violet-500" />
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="flex-1" />

        {/* Credits Card */}
        {user && (
          <SidebarGroup className="mb-2">
            <div className="mx-2 p-4 rounded-xl bg-gradient-to-br from-violet-500/10 to-purple-600/5 border border-violet-500/10">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="w-4 h-4 text-violet-500" />
                <span className="text-xs font-semibold text-muted-foreground">Credits Remaining</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-foreground" data-testid="text-credits-large">{user.creditsRemaining}</span>
                <span className="text-xs text-muted-foreground">/ month</span>
              </div>
              <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
                <div 
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 transition-all"
                  style={{ width: `${Math.min((user.creditsRemaining / 100) * 100, 100)}%` }}
                />
              </div>
            </div>
          </SidebarGroup>
        )}

        {/* Bottom Navigation */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {bottomNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className="h-10 rounded-lg px-3"
                  >
                    <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(' ', '-')}`}>
                      <item.icon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={onLogout}
                  className="h-10 rounded-lg px-3 text-muted-foreground hover:text-destructive"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm">Log Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* User Profile Footer */}
      <SidebarFooter className="p-4 border-t border-border/50">
        {user && (
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10 ring-2 ring-violet-500/20">
              <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white font-semibold text-sm">
                {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" data-testid="text-user-name">{user.name}</p>
              <div className="flex items-center gap-2">
                <span className={cn(
                  "text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-gradient-to-r text-white",
                  getPlanBadgeColor(user.planType)
                )} data-testid="badge-plan">
                  {user.planType}
                </span>
              </div>
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
