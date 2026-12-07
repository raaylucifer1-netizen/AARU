"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface GoldPasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  inputClassName?: string;
}

/** Black-and-gold password field with an accessible show/hide toggle button. */
export default function GoldPasswordInput({
  inputClassName = "",
  className = "",
  ...props
}: GoldPasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`w-full pr-10 ${inputClassName}`}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide passcode" : "Show passcode"}
        title={visible ? "Hide passcode" : "Show passcode"}
        className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-[#a89b6d] transition hover:text-[#f3d97d]"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
