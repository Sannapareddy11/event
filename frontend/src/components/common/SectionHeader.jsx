import React from "react";

const SectionHeader = ({ 
  title, 
  subtitle, 
  description, 
  eyebrow,
  className = "", 
  centered = false,
  children 
}) => {
  return (
    <div className={`space-y-4 ${className}`}>
      <div className={centered ? "text-center" : ""}>
        {eyebrow && (
          <div className="text-sm font-medium text-primary-600 uppercase tracking-wider mb-2">
            {eyebrow}
          </div>
        )}
        {title && (
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            {title}
          </h2>
        )}
        {subtitle && (
          <h3 className="text-xl md:text-2xl font-semibold text-muted-foreground mt-2">
            {subtitle}
          </h3>
        )}
        {description && (
          <p className="text-muted-foreground mt-4 max-w-3xl">
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className={centered ? "flex justify-center" : ""}>
          {children}
        </div>
      )}
    </div>
  );
};

export default SectionHeader;
