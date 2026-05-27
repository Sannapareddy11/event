import { NavLink as RouterNavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { forwardRef } from "react";

export const NavLink = forwardRef(function NavLink({ className, ...props }, ref) {
  return (
    <RouterNavLink
      ref={ref}
      className={({ isActive }) =>
        cn(
          // Base styles
          "relative flex items-center gap-2 rounded-lg px-3 py-2 text-base font-medium",
          "text-muted-foreground transition-all duration-300 ease-in-out",
          "hover:text-emerald-200 hover:bg-emerald-900/20",
          "before:absolute before:inset-0 before:rounded-lg before:opacity-0",
          "before:transition-all before:duration-300 before:ease-in-out",
          "after:absolute after:left-0 after:top-1/2 after:-translate-y-1/2",
          "after:w-1 after:h-0 after:bg-primary after:rounded-r-full",
          "after:transition-all after:duration-300 after:ease-in-out",
          
          // Active state - premium emerald/teal design with animations
          isActive && [
            // Text and background - Emerald theme
            "text-white bg-gradient-to-r from-emerald-900/80 via-teal-800/60 to-cyan-900/40",
            "shadow-lg shadow-emerald-800/30 border border-emerald-600/50",
            
            // Animated border effect - Emerald glow
            "before:border before:border-emerald-500/60 before:opacity-100",
            "before:shadow-[0_0_25px_rgba(16,185,129,0.4)]",
            
            // Left accent bar animation - Emerald gradient
            "after:h-8 after:bg-gradient-to-b after:from-emerald-600 after:via-teal-600 after:to-cyan-600",
            "after:shadow-[0_0_16px_rgba(16,185,129,0.6)]",
            
            // Enhanced emerald glow effect
            "shadow-[0_0_20px_rgba(16,185,129,0.3)]",
            "backdrop-blur-sm",
            
            // Pulse animation for active state
            "animate-pulse"
          ],
          
          className
        )
      }
      style={({ isActive }) => ({
        ...(isActive && {
          animation: "slideInFromLeft 0.4s ease-out",
        })
      })}
      {...props}
    />
  );
});
