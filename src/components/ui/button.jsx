import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva("btn", {
    variants: {
        variant: { default: "btn-primary", outline: "btn-outline", ghost: "btn-ghost", destructive: "btn-danger" },
        size: { default: "btn-md", sm: "btn-sm" }
    },
    defaultVariants: { variant: "default", size: "default" }
});

export function Button({ className, variant, size, type = "button", ...props }) {
    return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
