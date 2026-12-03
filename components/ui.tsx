import {clsx,type ClassValue} from "clsx";
import {twMerge} from "tailwind-merge";
import {cva} from "class-variance-authority";
import type {ComponentProps} from "react";

export function cn(...values:ClassValue[]){return twMerge(clsx(values));}
const buttonStyle=cva("button",{variants:{variant:{default:"",outline:"outline-button"}},defaultVariants:{variant:"default"}});
export function Button({className,variant,...props}:ComponentProps<"button">&{variant?:"default"|"outline"}){
  return <button className={cn(buttonStyle({variant}),className)} {...props}/>;
}
export function Empty({children="目前尚無已發布的報導"}:{children?:React.ReactNode}){
  return <div className="empty">{children}</div>;
}
