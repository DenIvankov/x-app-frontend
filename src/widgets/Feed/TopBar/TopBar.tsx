import { useState } from "react";

import { useScrollDirection } from "@/shared/hooks/useScrollDirection";
import { Tab } from "../Tab/Tab";

interface TopBarProps {
  tabs?: string[];
  stretchTabs?: boolean;
  scrollOnOverflow?: boolean;
  hideOnScroll?: boolean;
  sticky?: boolean;
  activeTabIndex?: number;
  onTabChange?: (index: number) => void;
}

export function TopBar({
  tabs = ["For you", "Following"],
  stretchTabs = false,
  scrollOnOverflow = false,
  hideOnScroll = true,
  sticky = true,
  activeTabIndex,
  onTabChange,
}: TopBarProps) {
  const [internalActiveTab, setInternalActiveTab] = useState(0);
  const activeTab = typeof activeTabIndex === "number" ? activeTabIndex : internalActiveTab;
  const direction = useScrollDirection({ enabled: hideOnScroll, threshold: 12 });

  return (
    <div
      className={`
        x-topbar
        ${sticky ? "sticky top-0 z-50" : "relative z-10"}
        bg-white/70 dark:bg-black/70
        backdrop-blur-md
        border-b x-divider
        transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
        ${hideOnScroll && direction === "down" ? "-translate-y-full sm:translate-y-0" : "translate-y-0"}
      `}
    >
      <div className="w-full overflow-x-auto no-scrollbar">
        <div
          className={`flex ${scrollOnOverflow ? "min-w-max sm:min-w-0 sm:w-full" : "w-full"}`}
        >
        {tabs.map((label, index) => (
          <Tab
            key={label}
            label={label}
            isActive={activeTab === index}
            stretch={stretchTabs}
            mobileScroll={scrollOnOverflow}
            isEdge={
              stretchTabs &&
              tabs.length > 2 &&
              (index === 0 || index === tabs.length - 1)
            }
            onClick={() => {
              if (typeof onTabChange === "function") {
                onTabChange(index);
                return;
              }
              setInternalActiveTab(index);
            }}
          />
        ))}
        </div>
      </div>
    </div>
  );
}
