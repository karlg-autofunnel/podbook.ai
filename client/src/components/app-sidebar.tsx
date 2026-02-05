import { useLocation, Link } from "wouter";
import {
  BookOpen,
  Mic,
  HelpCircle,
  Settings,
  LogOut,
  Sparkles,
  PanelLeftClose,
  PanelLeft,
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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
  const { setOpenMobile, toggleSidebar, state } = useSidebar();
  const isMobile = useIsMobile();
  const isCollapsed = state === "collapsed";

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
    <Sidebar collapsible="icon" className="border-r border-sidebar-border transition-all duration-300 ease-in-out">
      <SidebarHeader className="p-3 pb-4 group-data-[collapsible=icon]:p-2 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={toggleSidebar}
              className="flex items-center gap-2.5 cursor-pointer w-full rounded-lg p-2 group-data-[collapsible=icon]:w-auto group-data-[collapsible=icon]:p-0"
              data-testid="button-toggle-sidebar"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center shrink-0">
                {isCollapsed ? (
                  <PanelLeft className="w-4 h-4 text-white" />
                ) : (
                  <Sparkles className="w-4 h-4 text-white" />
                )}
              </div>
              <span className="text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
                Podbook.ai
              </span>
              <PanelLeftClose className="w-4 h-4 ml-auto text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" hidden={!isCollapsed}>
            Expand sidebar
          </TooltipContent>
        </Tooltip>
      </SidebarHeader>

      <SidebarContent className="px-3 group-data-[collapsible=icon]:px-2">
        <SidebarGroup className="py-2">
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className="h-10 text-sm font-medium rounded-lg group-data-[collapsible=icon]:justify-center"
                  >
                    <Link href={item.url} onClick={handleNavClick} data-testid={`link-${item.title.toLowerCase()}`}>
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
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
                    tooltip={item.title}
                    className="h-10 text-sm font-medium rounded-lg text-muted-foreground group-data-[collapsible=icon]:justify-center"
                  >
                    <Link href={item.url} onClick={handleNavClick} data-testid={`link-${item.title.toLowerCase().replace(' ', '-')}`}>
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => { handleNavClick(); onLogout?.(); }}
                  tooltip="Log Out"
                  className="h-10 text-sm font-medium rounded-lg text-muted-foreground hover:text-destructive group-data-[collapsible=icon]:justify-center"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span className="group-data-[collapsible=icon]:hidden">Log Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator className="opacity-40 group-data-[collapsible=icon]:hidden" />

      <SidebarFooter className="p-4 group-data-[collapsible=icon]:p-2">
        {user && (
          <div className="space-y-4 group-data-[collapsible=icon]:space-y-0">
            {/* Credits indicator - hidden when collapsed */}
            <div className="space-y-2 px-1 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Credits</span>
                <span className="font-medium" data-testid="badge-credits">{user.creditsRemaining}</span>
              </div>
              <Progress value={creditsPercent} className="h-1.5" />
            </div>

            {/* User profile - shows avatar only when collapsed */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-3 p-2 rounded-lg hover-elevate cursor-pointer group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:justify-center">
                  <Avatar className="w-9 h-9 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:h-8">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                      {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate" data-testid="text-user-name">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  {user.planType !== 'free' && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 shrink-0 group-data-[collapsible=icon]:hidden">
                      {user.planType.toUpperCase()}
                    </Badge>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent side="right" hidden={!isCollapsed}>
                <div>
                  <p className="font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.creditsRemaining} credits</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
