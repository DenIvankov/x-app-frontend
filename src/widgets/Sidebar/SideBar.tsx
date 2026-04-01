import {
  IconBell,
  IconBellFilled,
  IconBookmarks,
  IconBookmarksFilled,
  IconBrandX,
  IconHome,
  IconHomeFilled,
  IconLogout,
  IconMail,
  IconMailFilled,
  IconSearch,
  IconSearchFilled,
  IconSettings,
  IconSparkles,
  IconUser,
  IconUserFilled,
} from "@tabler/icons-react";
import { cloneElement, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { authStore } from "../../app/store/authStore";
import { ThemeToggle } from "../../shared/theme/ThemeToggle";
import { PostBox } from "@/widgets/Feed";
import {
  getNotificationsUnreadCount,
  NOTIFICATIONS_UNREAD_QUERY_KEY,
} from "@/shared/api/notificationsApi";
import {
  getSimulationStatus,
  SIMULATION_STATUS_QUERY_KEY,
} from "@/shared/api/simulationApi";
import { SimulationSettingsPanel } from "./components/SimulationSettingsPanel";

type SidebarProps = Record<string, never>;

export default function Sidebar({}: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const logout = authStore((s) => s.logout);
  const iconSize = 28;
  const [isMobileBarTransparent, setIsMobileBarTransparent] = useState(false);
  const [simulationOpen, setSimulationOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const { data: unreadData } = useQuery({
    queryKey: NOTIFICATIONS_UNREAD_QUERY_KEY,
    queryFn: getNotificationsUnreadCount,
    staleTime: 10000,
  });
  const unreadCount =
    typeof unreadData?.unreadCount === "number" ? unreadData.unreadCount : 0;
  const { data: simulationData } = useQuery({
    queryKey: SIMULATION_STATUS_QUERY_KEY,
    queryFn: getSimulationStatus,
    staleTime: 5000,
    refetchInterval: 10000,
  });
  const simulationEnabled = Boolean(
    simulationData?.running || simulationData?.config?.enabled,
  );

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const onScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;

      if (Math.abs(delta) < 2) return;

      if (delta > 0 && currentScrollY > 8) {
        setIsMobileBarTransparent(true);
      } else if (delta < 0 || currentScrollY <= 8) {
        setIsMobileBarTransparent(false);
      }

      lastScrollY = currentScrollY;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const navBar = [
    {
      id: 1,
      name: "Home",
      path: "/Home",
      icon: <IconHome stroke={1.5} />,
      icon_active: <IconHomeFilled />,
    },
    {
      id: 2,
      name: "Explore",
      path: "/Explore",
      icon: <IconSearch stroke={1.5} />,
      icon_active: <IconSearchFilled />,
    },
    {
      id: 3,
      name: "Notifications",
      path: "/Notifications",
      icon: <IconBell stroke={1.5} />,
      icon_active: <IconBellFilled />,
    },
    {
      id: 4,
      name: "Messages",
      path: "/Messages",
      icon: <IconMail stroke={1.5} />,
      icon_active: <IconMailFilled />,
      disabled: true,
    },
    {
      id: 5,
      name: "Bookmarks",
      path: "/Bookmarks",
      icon: <IconBookmarks stroke={1.5} />,
      icon_active: <IconBookmarksFilled />,
    },
    {
      id: 6,
      name: "Profile",
      path: "/Profile",
      icon: <IconUser stroke={1.5} />,
      icon_active: <IconUserFilled />,
    },
  ];

  const isNavItemActive = (path: string) => {
    if (path === "/Profile") {
      return location.pathname.startsWith("/Profile");
    }

    return location.pathname === path;
  };

  return (
    <>
      <div
        className="
          hidden lg:flex
          flex-col
          w-[68px] xl:w-[275px]
          px-2 xl:px-4
          sticky top-0 h-screen
        "
      >
        <div className="mt-1 flex w-full items-center justify-between">
          <button
            type="button"
            className="flex h-14 w-14 items-center justify-center rounded-full p-3 hover:bg-neutral-100"
            onClick={() => navigate("/Home")}
            aria-label="Go home"
          >
            <IconBrandX stroke={1.2} className="text-current" size={34} />
          </button>
          <button
            type="button"
            onClick={() => setSimulationOpen(true)}
            className={`hidden xl:inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              simulationEnabled
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-500/30"
                : "border-neutral-300 text-neutral-700 hover:bg-neutral-100 hover:text-black dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
            }`}
            aria-label="Open simulation settings"
            title="Simulation settings"
          >
            <IconSparkles size={14} />
            {simulationEnabled ? "AI Flow On" : "AI Flow Off"}
          </button>
          <button
            type="button"
            onClick={() => setSimulationOpen(true)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border p-2 transition-colors xl:hidden ${
              simulationEnabled
                ? "border-green-500 bg-green-500 text-white hover:bg-green-600"
                : "border-neutral-300 text-neutral-700 hover:bg-neutral-100 hover:text-black dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
            }`}
            aria-label="Open simulation settings"
            title="Simulation settings"
          >
            <IconSettings size={16} />
          </button>
        </div>

        <nav className="mt-2 flex flex-col gap-2 text-xl">
          {navBar.map((item) => (
            <div
              key={item.id}
              className={`
                flex items-center gap-4
                x-hover-row
                rounded-full
                px-3 py-3
                ${item.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}
              `}
              onClick={() => {
                if (item.disabled) return;
                navigate(item.path);
              }}
              aria-disabled={item.disabled}
            >
              <span className="relative">
                {cloneElement(
                  isNavItemActive(item.path) ? item.icon_active : item.icon,
                  {
                    size: iconSize,
                  },
                )}
                {item.name === "Notifications" && unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </span>
              <span
                className={`hidden xl:inline text-xl leading-6 ${isNavItemActive(item.path) ? "font-bold" : "font-normal"}`}
              >
                {item.name}
              </span>
            </div>
          ))}

          <div
            className="
              flex items-center gap-4
              x-hover-row
              rounded-full
              px-3 py-3
              cursor-pointer
              text-red-500
            "
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            <span>
              <IconLogout stroke={1.5} size={iconSize} />
            </span>
            <span className="hidden xl:inline text-xl leading-6 font-normal">
              Logout
            </span>
          </div>
        </nav>

        <button
          type="button"
          className="x-button-post"
          onClick={() => setPostModalOpen(true)}
        >
          <span className="hidden rounded-full xl:inline">Post</span>
          <span className="xl:hidden">+</span>
        </button>
        <ThemeToggle />
      </div>

      <nav
        className={`fixed bottom-0 left-0 right-0 z-40 border-t x-divider  transition-colors duration-300 lg:hidden ${
          isMobileBarTransparent
            ? "bg-white/15 dark:bg-neutral-900/55"
            : "bg-white/95 dark:bg-neutral-900/95"
        }`}
      >
        <div className="flex items-center justify-around px-2 py-2">
          {navBar.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.name}
              onClick={() => {
                if (item.disabled) return;
                navigate(item.path);
              }}
              disabled={Boolean(item.disabled)}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-[background-color,opacity] duration-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                isMobileBarTransparent ? "opacity-25" : "opacity-100"
              }`}
            >
              <span className="relative">
                {cloneElement(
                  isNavItemActive(item.path) ? item.icon_active : item.icon,
                  {
                    size: 24,
                  },
                )}
                {item.name === "Notifications" && unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      </nav>

      <button
        type="button"
        onClick={() => setSimulationOpen(true)}
        className={`fixed bottom-16 right-3 z-50 rounded-full border p-2 shadow lg:hidden ${
          simulationEnabled
            ? "border-green-500 bg-green-500 text-white"
            : "border-neutral-300 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
        }`}
        aria-label="Open simulation settings"
      >
        <IconSettings size={18} />
      </button>

      <SimulationSettingsPanel
        open={simulationOpen}
        onClose={() => setSimulationOpen(false)}
      />
      <PostBox
        mode="modal"
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
      />
    </>
  );
}
