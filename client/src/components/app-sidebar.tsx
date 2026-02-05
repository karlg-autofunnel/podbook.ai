import { useLocation, Link } from "wouter";
import {
  BookOpen,
  Mic,
  HelpCircle,
  Settings,
  LogOut,
  Sparkles,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const mainNavItems = [
  { title: "My Books", url: "/bookle", icon: BookOpen },
  { title: "Podcaster", url: "/podcaster", icon: Mic },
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
  const { setOpenMobile } = useSidebar();
  const isMobile = useIsMobile();

  const isActive = (url: string) => {
    if (url === "/bookle") return location === "/bookle" || location === "/" || location.startsWith("/bookle");
    return location.startsWith(url);
  };

  const handleNavClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const planLimits: Record<string, number> = { free: 20, plus: 150, pro: 9999 };
  const maxCredits = planLimits[user?.planType || 'free'] || 20;
  const creditsPercent = user ? Math.min(100, ((user.creditsRemaining) / maxCredits) * 100) : 0;

  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarHeader className="p-5 pb-6">
        <Link href="/bookle" data-testid="link-logo">
          <div className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight">Podbook.ai</span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3">
        <SidebarGroup className="py-2">
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className="h-10 text-sm font-medium rounded-lg"
                  >
                    <Link href={item.url} onClick={handleNavClick} data-testid={`link-${item.title.toLowerCase()}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="flex-1" />

        <SidebarGroup className="py-2">
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {bottomNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className="h-10 text-sm font-medium rounded-lg text-muted-foreground"
                  >
                    <Link href={item.url} onClick={handleNavClick} data-testid={`link-${item.title.toLowerCase().replace(' ', '-')}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => { handleNavClick(); onLogout?.(); }}
                  className="h-10 text-sm font-medium rounded-lg text-muted-foreground hover:text-destructive"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator className="opacity-40" />

      <SidebarFooter className="p-4">
        {user && (
          <div className="space-y-4">
            {/* Credits indicator */}
            <div className="space-y-2 px-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Credits</span>
                <span className="font-medium" data-testid="badge-credits">{user.creditsRemaining}</span>
              </div>
              <Progress value={creditsPercent} className="h-1.5" />
            </div>

            {/* User profile */}
            <div className="flex items-center gap-3 p-2 rounded-lg hover-elevate cursor-pointer">
              <Avatar className="w-9 h-9">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                  {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" data-testid="text-user-name">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
              {user.planType !== 'free' && (
                <Badge variant="secondary" className="text-[10px] px-1.5 shrink-0">
                  {user.planType.toUpperCase()}
                </Badge>
              )}
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
