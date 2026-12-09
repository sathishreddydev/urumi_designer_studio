"use client";

import { createContext, useEffect, useRef, useState } from "react";

export const MobileHeaderVisibilityContext = createContext(true);

export function useMobileHeaderVisibility(enabled = true) {
  const scrollContainerRef = useRef<HTMLElement>(null);
  const [mobileHeaderVisible, setMobileHeaderVisible] = useState(true);

  useEffect(() => {
    if (!enabled) {
      setMobileHeaderVisible(true);
      return;
    }

    const scrollContainer = scrollContainerRef.current;
    if (!scrollContainer) return;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    let wasDesktop = desktopQuery.matches;
    let previousScrollTop = scrollContainer.scrollTop;
    let accumulatedScroll = 0;
    const handleScroll = () => {
      const currentScrollTop = scrollContainer.scrollTop;
      if (desktopQuery.matches) {
        wasDesktop = true;
        previousScrollTop = currentScrollTop;
        accumulatedScroll = 0;
        setMobileHeaderVisible(true);
        return;
      }
      if (wasDesktop) {
        wasDesktop = false;
        previousScrollTop = currentScrollTop;
        accumulatedScroll = 0;
        setMobileHeaderVisible(true);
        return;
      }

      if (currentScrollTop <= 8) {
        setMobileHeaderVisible(true);
        accumulatedScroll = 0;
      } else {
        accumulatedScroll += currentScrollTop - previousScrollTop;
        if (accumulatedScroll > 12) {
          setMobileHeaderVisible(false);
          accumulatedScroll = 0;
        } else if (accumulatedScroll < -12) {
          setMobileHeaderVisible(true);
          accumulatedScroll = 0;
        }
      }

      previousScrollTop = currentScrollTop;
    };
    const handleResize = () => {
      const isDesktop = desktopQuery.matches;
      if (isDesktop === wasDesktop) return;

      wasDesktop = isDesktop;
      previousScrollTop = scrollContainer.scrollTop;
      accumulatedScroll = 0;
      setMobileHeaderVisible(true);
    };

    scrollContainer.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    return () => {
      scrollContainer.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [enabled]);

  return { mobileHeaderVisible, scrollContainerRef };
}
