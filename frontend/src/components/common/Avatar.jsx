import React from "react";
import { Avatar as UIAvatar } from "@/components/ui/avatar";

const Avatar = ({ 
  src, 
  alt, 
  fallback, 
  className = "", 
  size = "default",
  ...props 
}) => {
  return (
    <UIAvatar className={className} {...props}>
      {src && <img src={src} alt={alt} />}
      {fallback && <UIAvatar.Fallback>{fallback}</UIAvatar.Fallback>}
    </UIAvatar>
  );
};

export default Avatar;
